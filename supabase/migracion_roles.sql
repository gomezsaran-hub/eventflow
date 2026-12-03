-- Migración de roles de user_metadata a app_metadata.
-- Copia automáticamente solo attendee; organizer/staff requieren verificación administrativa.
begin;

update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
  || jsonb_build_object('role', 'attendee')
where raw_user_meta_data ->> 'role' = 'attendee'
  and raw_app_meta_data ->> 'role' is null;

create or replace function public.assign_default_app_role()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role text;
begin
  v_role := new.raw_app_meta_data ->> 'role';
  if v_role is null or v_role not in ('attendee', 'organizer', 'staff') then
    new.raw_app_meta_data := coalesce(new.raw_app_meta_data, '{}'::jsonb)
      || jsonb_build_object('role', 'attendee');
  end if;

  return new;
end;
$$;

drop trigger if exists eventflow_assign_default_app_role on auth.users;
create trigger eventflow_assign_default_app_role
  before insert on auth.users
  for each row execute function public.assign_default_app_role();

drop policy if exists "Organizadores crean sus eventos" on public.events;
create policy "Organizadores crean sus eventos"
  on public.events
  for insert
  to authenticated
  with check (
    organizer_id = (select auth.uid())
    and (select auth.jwt() -> 'app_metadata' ->> 'role') = 'organizer'
  );

drop policy if exists "Organizadores editan sus eventos" on public.events;
create policy "Organizadores editan sus eventos"
  on public.events
  for update
  to authenticated
  using (
    organizer_id = (select auth.uid())
    and (select auth.jwt() -> 'app_metadata' ->> 'role') = 'organizer'
  )
  with check (
    organizer_id = (select auth.uid())
    and (select auth.jwt() -> 'app_metadata' ->> 'role') = 'organizer'
  );

drop policy if exists "Organizadores eliminan sus eventos" on public.events;
create policy "Organizadores eliminan sus eventos"
  on public.events
  for delete
  to authenticated
  using (
    organizer_id = (select auth.uid())
    and (select auth.jwt() -> 'app_metadata' ->> 'role') = 'organizer'
  );

drop policy if exists "Usuarios leen sus entradas y roles autorizados consultan eventos"
  on public.tickets;
create policy "Usuarios leen sus entradas y roles autorizados consultan eventos"
  on public.tickets
  for select
  to authenticated
  using (
    user_id = (select auth.uid())
    or exists (
      select 1
      from public.events
      where events.id = tickets.event_id
        and events.organizer_id = (select auth.uid())
        and (select auth.jwt() -> 'app_metadata' ->> 'role') = 'organizer'
    )
    or exists (
      select 1
      from public.events
      where events.id = tickets.event_id
        and (select auth.uid()) = any(events.staff_ids)
        and (select auth.jwt() -> 'app_metadata' ->> 'role') = 'staff'
    )
  );

drop policy if exists "Asistentes crean sus propias entradas" on public.tickets;
create policy "Asistentes crean sus propias entradas"
  on public.tickets
  for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and (select auth.jwt() -> 'app_metadata' ->> 'role') = 'attendee'
    and status = 'not_used'
    and checked_in_at is null
    and checked_in_by is null
  );

drop policy if exists "Asistentes valoran entradas usadas de eventos ocurridos"
  on public.tickets;
create policy "Asistentes valoran entradas usadas de eventos ocurridos"
  on public.tickets
  for update
  to authenticated
  using (
    user_id = (select auth.uid())
    and (select auth.jwt() -> 'app_metadata' ->> 'role') = 'attendee'
    and status = 'used'
    and exists (
      select 1
      from public.events
      where events.id = tickets.event_id
        and events.starts_at <= now()
    )
  )
  with check (
    user_id = (select auth.uid())
    and (select auth.jwt() -> 'app_metadata' ->> 'role') = 'attendee'
    and status = 'used'
    and exists (
      select 1
      from public.events
      where events.id = tickets.event_id
        and events.starts_at <= now()
    )
  );

create or replace function public.check_in_ticket(
  p_qr_code uuid,
  p_event_id uuid
)
returns table (
  result text,
  attendee_name text,
  checked_in_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role text;
  v_ticket record;
  v_attendee_name text;
  v_checked_in_at timestamptz;
begin
  if auth.uid() is null then
    raise exception 'Debes iniciar sesión para validar entradas.'
      using errcode = '42501';
  end if;

  v_role := coalesce(auth.jwt() -> 'app_metadata' ->> 'role', '');
  if v_role not in ('staff', 'organizer') then
    raise exception 'Solo el staff o el organizador puede validar entradas.'
      using errcode = '42501';
  end if;

  if not exists (
    select 1
    from public.events
    where events.id = p_event_id
      and (
        (v_role = 'organizer' and events.organizer_id = auth.uid())
        or (v_role = 'staff' and auth.uid() = any(events.staff_ids))
      )
  ) then
    raise exception 'No tienes permiso para validar entradas de este evento.'
      using errcode = '42501';
  end if;

  select tickets.id, tickets.event_id, tickets.status,
         tickets.attendee_name, tickets.checked_in_at
    into v_ticket
    from public.tickets
    where tickets.qr_code = p_qr_code;

  if not found then
    return query select 'not_found'::text, null::text, null::timestamptz;
    return;
  end if;

  if v_ticket.event_id <> p_event_id then
    return query select 'wrong_event'::text, null::text, null::timestamptz;
    return;
  end if;

  update public.tickets
    set status = 'used',
        checked_in_at = now(),
        checked_in_by = auth.uid()
    where tickets.id = v_ticket.id
      and tickets.event_id = p_event_id
      and tickets.status = 'not_used'
    returning tickets.attendee_name, tickets.checked_in_at
      into v_attendee_name, v_checked_in_at;

  if found then
    return query select 'ok'::text, v_attendee_name, v_checked_in_at;
    return;
  end if;

  select tickets.status, tickets.attendee_name, tickets.checked_in_at
    into v_ticket
    from public.tickets
    where tickets.qr_code = p_qr_code
      and tickets.event_id = p_event_id;

  if found and v_ticket.status = 'used' then
    return query select 'already_used'::text, v_ticket.attendee_name,
      v_ticket.checked_in_at;
    return;
  end if;

  return query select 'not_found'::text, null::text, null::timestamptz;
end;
$$;

revoke all on function public.check_in_ticket(uuid, uuid) from public, anon;
grant execute on function public.check_in_ticket(uuid, uuid) to authenticated;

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
    raise exception 'Solo un organizador puede buscar cuentas staff.'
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

-- Revisa las cuentas que tenían roles privilegiados autodeclarados.
select id, email, raw_user_meta_data ->> 'role' as legacy_role
from auth.users
where raw_user_meta_data ->> 'role' in ('organizer', 'staff')
  and raw_app_meta_data ->> 'role' is distinct from raw_user_meta_data ->> 'role'
order by created_at;

-- Ejemplo: promociona solo después de verificar la identidad/autorización del usuario.
-- UPDATE auth.users
-- SET raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
--   || jsonb_build_object('role', 'organizer')
-- WHERE lower(email) = lower('organizer@example.com');
--
-- Para asignar staff, cambia el valor por 'staff':
-- UPDATE auth.users
-- SET raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
--   || jsonb_build_object('role', 'staff')
-- WHERE lower(email) = lower('staff@example.com');
