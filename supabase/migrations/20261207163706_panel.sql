-- Estilo Perrón: panel de la dueña (envíos, ajustes de la tienda, popup y WhatsApp)

-- Envíos de cada pedido
alter table public.orders
  add column fulfillment text not null default 'unfulfilled' check (fulfillment in ('unfulfilled', 'shipped', 'delivered')),
  add column carrier text,
  add column tracking text,
  add column shipped_at timestamptz,
  add column delivered_at timestamptz,
  add column is_demo boolean not null default false;

-- Ajustes públicos de la tienda: una sola fila (id = 1) con WhatsApp, envío y popup.
create table public.store_settings (
  id integer primary key default 1 check (id = 1),
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
insert into public.store_settings (id) values (1) on conflict do nothing;
create trigger store_settings_touch before update on public.store_settings
  for each row execute function public.touch_updated_at();

alter table public.store_settings enable row level security;
create policy "ajustes publicos" on public.store_settings
  for select using (true);
create policy "equipo edita ajustes" on public.store_settings
  for update using (public.is_staff()) with check (public.is_staff());

-- La dueña guarda el avance de su guía de bienvenida
-- (solo nombre y guía: el rol no se puede cambiar desde el navegador)
create policy "perfil propio se edita" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());
revoke update on public.profiles from anon, authenticated;
grant update (full_name, onboarding) on public.profiles to authenticated;

-- El equipo puede borrar pedidos de ejemplo (nunca los reales)
create policy "equipo borra ejemplos" on public.orders
  for delete using (public.is_staff() and is_demo);
create policy "equipo borra partidas de ejemplo" on public.order_items
  for delete using (public.is_staff() and exists (select 1 from public.orders o where o.id = order_id and o.is_demo));
create policy "equipo crea ejemplos" on public.orders
  for insert with check (public.is_staff() and is_demo);
create policy "equipo crea partidas de ejemplo" on public.order_items
  for insert with check (public.is_staff() and exists (select 1 from public.orders o where o.id = order_id and o.is_demo));

-- Las tablas nuevas no se exponen a visitantes más allá de lo que permiten las políticas.
revoke all on public.store_settings from anon;
grant select on public.store_settings to anon;
