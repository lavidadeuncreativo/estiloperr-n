-- is_staff() se usa dentro de las políticas, pero no debe poder llamarse desde la API.
create schema if not exists private;
grant usage on schema private to anon, authenticated;
alter function public.is_staff() set schema private;
