-- Invitaciones visibles desde el panel: la dueña invita correos y esas
-- personas pueden crear su cuenta. Nadie más puede entrar al panel.
create table public.staff_invites (
  email text primary key check (email = lower(email) and position('@' in email) > 1),
  full_name text,
  role text not null default 'staff' check (role in ('owner', 'staff')),
  invited_by uuid references auth.users (id) on delete set null,
  accepted_at timestamptz,
  created_at timestamptz not null default now()
);
insert into public.staff_invites (email, full_name, role, created_at)
select email, full_name, role, created_at from private.staff_invites;
-- La tabla vieja private.staff_invites se queda sin usar (no se borra nada).

create or replace function private.is_owner()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'owner');
$$;
revoke execute on function private.is_owner() from public;
grant execute on function private.is_owner() to authenticated;

alter table public.staff_invites enable row level security;
create policy "equipo lo ve el staff" on public.staff_invites
  for select to authenticated using (private.is_staff());
create policy "solo la dueña invita" on public.staff_invites
  for insert to authenticated with check (private.is_owner() and role = 'staff');
create policy "solo la dueña quita" on public.staff_invites
  for delete to authenticated using (private.is_owner() and role = 'staff');
revoke all on public.staff_invites from anon;
revoke update on public.staff_invites from authenticated;

create or replace function private.handle_new_staff()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  inv public.staff_invites%rowtype;
begin
  select * into inv from public.staff_invites where email = lower(new.email);
  if found then
    insert into public.profiles (id, full_name, role)
    values (new.id, inv.full_name, inv.role)
    on conflict (id) do nothing;
    update public.staff_invites set accepted_at = now() where email = inv.email;
  end if;
  return new;
end;
$$;

-- Al quitar una invitación, esa persona pierde el acceso al panel.
create or replace function private.handle_removed_invite()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.profiles p
  using auth.users u
  where u.id = p.id and lower(u.email) = old.email and p.id <> auth.uid();
  return old;
end;
$$;
revoke execute on function private.handle_removed_invite() from public, anon, authenticated;

create trigger on_staff_invite_removed
  after delete on public.staff_invites
  for each row execute function private.handle_removed_invite();
