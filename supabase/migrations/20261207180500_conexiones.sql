-- Llaves de conexiones externas (por ahora, Google Sheets).
-- Solo se guarda el hash de la llave. No es visible desde la API pública.
create table private.integrations (
  id text primary key check (id in ('sheets')),
  token_hash text not null,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);
revoke all on private.integrations from public, anon, authenticated;
grant select, insert, update, delete on private.integrations to service_role;

-- Funciones para que el servidor (llave de servicio) lea y escriba sin exponer el schema private.
create or replace function public.sheets_token_hash()
returns text language sql stable security definer set search_path = '' as $$
  select token_hash from private.integrations where id = 'sheets';
$$;
create or replace function public.sheets_touch()
returns void language sql security definer set search_path = '' as $$
  update private.integrations set last_used_at = now() where id = 'sheets';
$$;
create or replace function public.sheets_status()
returns table (created_at timestamptz, last_used_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select created_at, last_used_at from private.integrations where id = 'sheets';
$$;
create or replace function public.sheets_set(p_hash text, p_by uuid)
returns void language sql security definer set search_path = '' as $$
  insert into private.integrations (id, token_hash, created_by) values ('sheets', p_hash, p_by)
  on conflict (id) do update set token_hash = excluded.token_hash, created_by = excluded.created_by,
    created_at = now(), last_used_at = null;
$$;
create or replace function public.sheets_clear()
returns void language sql security definer set search_path = '' as $$
  delete from private.integrations where id = 'sheets';
$$;
revoke execute on function public.sheets_token_hash(), public.sheets_touch(), public.sheets_status(),
  public.sheets_set(text, uuid), public.sheets_clear() from public, anon, authenticated;
grant execute on function public.sheets_token_hash(), public.sheets_touch(), public.sheets_status(),
  public.sheets_set(text, uuid), public.sheets_clear() to service_role;
