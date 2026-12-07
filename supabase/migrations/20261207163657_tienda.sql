-- Estilo Perrón: esquema de la tienda (Fase 1)
-- Productos, variantes, fotos, pedidos y permisos. El panel de la Fase 2 usa estas mismas tablas.

create extension if not exists pgcrypto;

-- Perfiles del equipo (la dueña y, si un día hay, ayudantes)
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  role text not null default 'owner' check (role in ('owner', 'staff')),
  onboarding jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid());
$$;

create table public.products (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]+$'),
  name text not null,
  tagline text not null default '',
  description text not null default '',
  category text not null check (category in ('hoodies', 'chamarras', 'playeras', 'abrigos')),
  price_cents integer not null check (price_cents >= 0),
  compare_at_cents integer check (compare_at_cents is null or compare_at_cents >= 0),
  status text not null default 'draft' check (status in ('active', 'paused', 'draft')),
  is_new boolean not null default false,
  details text[] not null default '{}',
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  url text not null,
  storage_path text,
  alt text not null default '',
  color text,
  position integer not null default 0
);
create index on public.product_images (product_id, position);

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  color text not null,
  color_hex text not null default '#000000',
  size text not null check (size in ('XS', 'S', 'M', 'L', 'XL')),
  sku text not null unique,
  stock integer not null default 0 check (stock >= 0),
  price_cents integer check (price_cents is null or price_cents >= 0),
  position integer not null default 0,
  unique (product_id, color, size)
);
create index on public.product_variants (product_id);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  number bigint generated always as identity (start with 1001),
  status text not null default 'pending' check (status in ('pending', 'paid', 'failed', 'cancelled')),
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  shipping jsonb not null,
  subtotal_cents integer not null,
  shipping_cents integer not null,
  total_cents integer not null,
  mp_preference_id text,
  mp_payment_id text,
  mp_status text,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.orders (created_at desc);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  variant_id uuid references public.product_variants (id) on delete set null,
  product_name text not null,
  color text not null,
  size text not null,
  qty integer not null check (qty > 0),
  unit_cents integer not null
);
create index on public.order_items (order_id);

create or replace function public.touch_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
create trigger products_touch before update on public.products
  for each row execute function public.touch_updated_at();

-- Marca un pedido como pagado y descuenta inventario una sola vez (el webhook puede llegar repetido).
create or replace function public.mark_order_paid(p_order_id uuid, p_payment_id text, p_mp_status text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  updated integer;
begin
  update public.orders
     set status = 'paid', mp_payment_id = p_payment_id, mp_status = p_mp_status, paid_at = now()
   where id = p_order_id and status <> 'paid';
  get diagnostics updated = row_count;
  if updated = 0 then
    return false;
  end if;

  update public.product_variants v
     set stock = greatest(v.stock - i.qty, 0)
    from public.order_items i
   where i.order_id = p_order_id and i.variant_id = v.id;
  return true;
end;
$$;
revoke execute on function public.mark_order_paid(uuid, text, text) from public, anon, authenticated;

-- Permisos (RLS)
alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_variants enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;

create policy "perfil propio" on public.profiles
  for select using (id = auth.uid());
-- La edición del perfil y el alta de la dueña llegan con el panel (Fase 2).


create policy "catalogo publico" on public.products
  for select using (status = 'active' or public.is_staff());
create policy "equipo edita productos" on public.products
  for all using (public.is_staff()) with check (public.is_staff());

create policy "fotos publicas" on public.product_images
  for select using (exists (select 1 from public.products p where p.id = product_id and (p.status = 'active' or public.is_staff())));
create policy "equipo edita fotos" on public.product_images
  for all using (public.is_staff()) with check (public.is_staff());

create policy "variantes publicas" on public.product_variants
  for select using (exists (select 1 from public.products p where p.id = product_id and (p.status = 'active' or public.is_staff())));
create policy "equipo edita variantes" on public.product_variants
  for all using (public.is_staff()) with check (public.is_staff());

-- Los pedidos los crea el servidor con la llave de servicio; el equipo los puede leer y actualizar.
create policy "equipo ve pedidos" on public.orders
  for select using (public.is_staff());
create policy "equipo actualiza pedidos" on public.orders
  for update using (public.is_staff()) with check (public.is_staff());
create policy "equipo ve partidas" on public.order_items
  for select using (public.is_staff());

-- Fotos de producto
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

create policy "equipo sube fotos" on storage.objects
  for insert to authenticated with check (bucket_id = 'product-images' and public.is_staff());
create policy "equipo cambia fotos" on storage.objects
  for update to authenticated using (bucket_id = 'product-images' and public.is_staff());
create policy "equipo borra fotos" on storage.objects
  for delete to authenticated using (bucket_id = 'product-images' and public.is_staff());
