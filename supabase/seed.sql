-- Datos de demostración. Un administrador debe asignar primero el rol organizer.
-- Los eventos se asignan al primer usuario organizer existente.
-- staff_ids se puede completar con UUID de usuarios cuyo app_metadata.role sea staff.

do $$
declare
  v_organizer_id uuid;
begin
  select id
    into v_organizer_id
    from auth.users
    where raw_app_meta_data ->> 'role' = 'organizer'
    order by created_at
    limit 1;

  if v_organizer_id is null then
    raise exception 'Un administrador debe asignar primero el rol organizer y volver a ejecutar seed.sql.';
  end if;

  insert into public.events (
    title,
    description,
    location,
    starts_at,
    capacity,
    organizer_id
  )
  select
    sample.title,
    sample.description,
    sample.location,
    sample.starts_at,
    sample.capacity,
    v_organizer_id
  from (
    values
      (
        'Noche de Jazz en Vivo',
        'Una noche de jazz local con músicos invitados y gastronomía.',
        'Teatro Colón, Bogotá',
        now() - interval '20 days',
        280
      ),
      (
        'Festival Horizonte',
        'Música independiente, arte y propuestas culturales al aire libre.',
        'Parque Norte, Medellín',
        now() + interval '10 days',
        1200
      ),
      (
        'Encuentro de Emprendimiento Creativo',
        'Charlas, talleres y conexiones para proyectos creativos.',
        'Centro de Convenciones, Cali',
        now() + interval '24 days',
        350
      ),
      (
        'Feria Sabores de Colombia',
        'Cocina regional, productores locales y demostraciones en vivo.',
        'Plaza de la Aduana, Cartagena',
        now() + interval '40 days',
        600
      ),
      (
        'Concierto Sinfónico de Verano',
        'Una selección de música clásica y bandas sonoras.',
        'Teatro Metropolitano, Medellín',
        now() + interval '60 days',
        500
      )
  ) as sample(title, description, location, starts_at, capacity)
  where not exists (
    select 1
    from public.events existing
    where existing.organizer_id = v_organizer_id
      and existing.title = sample.title
  );
end;
$$;
