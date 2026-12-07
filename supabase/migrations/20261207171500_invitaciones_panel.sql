-- Correos con permiso de entrar al panel. Cuando se crea un usuario de Auth
-- con uno de estos correos, se le da su perfil de dueña automáticamente.
create table private.staff_invites (
  email text primary key check (email = lower(email)),
  full_name text,
  role text not null default 'owner' check (role in ('owner', 'staff')),
  created_at timestamptz not null default now()
);
revoke all on private.staff_invites from anon, authenticated;

create or replace function private.handle_new_staff()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  inv private.staff_invites%rowtype;
begin
  select * into inv from private.staff_invites where email = lower(new.email);
  if found then
    insert into public.profiles (id, full_name, role)
    values (new.id, inv.full_name, inv.role)
    on conflict (id) do nothing;
  end if;
  return new;
end;
$$;
revoke execute on function private.handle_new_staff() from public, anon, authenticated;

create trigger on_auth_user_created_staff
  after insert on auth.users
  for each row execute function private.handle_new_staff();

-- Los correos se agregan desde el SQL editor de Supabase, nunca en el repo:
-- insert into private.staff_invites (email, full_name) values ('correo@ejemplo.com', 'Nombre');
