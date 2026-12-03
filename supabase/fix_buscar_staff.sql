-- Crea o reemplaza solo la RPC de búsqueda de staff.
-- DROP es necesario para cambiar la función antigua que devolvía UUID escalar
-- a una tabla con las columnas id y full_name.
begin;

drop function if exists public.buscar_staff_por_correo(text);

create or replace function public.buscar_staff_por_correo(p_email text)
returns table (
  id uuid,
  full_name text
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null
    or (auth.jwt() -> 'app_metadata' ->> 'role') is distinct from 'organizer'
  then
    raise exception 'Solo un organizador autenticado puede buscar cuentas staff.'
      using errcode = '42501';
  end if;

  if nullif(btrim(p_email), '') is null then
    return;
  end if;

  return query
    select users.id,
      coalesce(nullif(btrim(users.raw_user_meta_data ->> 'full_name'), ''), 'Staff')
    from auth.users as users
    where lower(users.email) = lower(btrim(p_email))
      and users.raw_app_meta_data ->> 'role' = 'staff'
    limit 1;
end;
$$;

revoke all on function public.buscar_staff_por_correo(text) from public, anon;
grant execute on function public.buscar_staff_por_correo(text) to authenticated;

commit;
notify pgrst, 'reload schema';
