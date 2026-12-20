-- =============================================================
-- Dra. Tania Andrade · Agenda, pagos e historial clínico básico
-- Ejecutar completo en Supabase → SQL Editor → New query → Run.
-- Es idempotente: se puede volver a ejecutar sin borrar datos.
-- =============================================================

create extension if not exists pgcrypto;

do $$ begin
  create type public.appointment_status as enum (
    'pending_payment',
    'pending_confirmation',
    'payment_review',
    'confirmed',
    'completed',
    'cancelled',
    'expired'
  );
exception when duplicate_object then null;
end $$;

-- -------------------------------------------------------------
-- Perfiles (pacientes, administradora y superadmin)
-- -------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  phone text,
  role text not null default 'patient' check (role in ('patient', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Agrega el rol superadmin también a proyectos creados con versiones anteriores.
alter table public.profiles drop constraint if exists profiles_role_check;
alter table public.profiles add constraint profiles_role_check
  check (role in ('patient', 'admin', 'superadmin'));

-- -------------------------------------------------------------
-- Servicios / motivos de cita que se pueden agendar
-- -------------------------------------------------------------
create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  category text,
  description text,
  duration_minutes integer not null default 45
    check (duration_minutes between 10 and 240),
  price_cop integer check (price_cop is null or price_cop >= 0),
  deposit_cop integer check (deposit_cop is null or deposit_cop >= 0),
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- -------------------------------------------------------------
-- Disponibilidad semanal por ciudad
-- weekday: 0 = domingo, 1 = lunes … 6 = sábado
-- -------------------------------------------------------------
create table if not exists public.availability_rules (
  id uuid primary key default gen_random_uuid(),
  city text not null,
  weekday smallint not null check (weekday between 0 and 6),
  start_time time not null,
  end_time time not null,
  slot_minutes integer not null default 60
    check (slot_minutes between 15 and 240),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  check (start_time < end_time)
);

create index if not exists availability_rules_city_weekday_idx
  on public.availability_rules (city, weekday)
  where active = true;

-- -------------------------------------------------------------
-- Fechas bloqueadas (por ciudad o para todas)
-- -------------------------------------------------------------
create table if not exists public.blocked_dates (
  id uuid primary key default gen_random_uuid(),
  blocked_date date not null,
  city text,
  reason text,
  created_at timestamptz not null default now()
);

create index if not exists blocked_dates_date_idx
  on public.blocked_dates (blocked_date);

-- -------------------------------------------------------------
-- Configuración de pagos (fila única)
-- -------------------------------------------------------------
create table if not exists public.clinic_settings (
  id integer primary key default 1 check (id = 1),
  nequi_number text not null default '',
  nequi_holder text not null default '',
  bancolombia_account_type text not null default 'Ahorros',
  bancolombia_account_number text not null default '',
  bancolombia_holder text not null default '',
  bancolombia_key text not null default '',
  default_deposit_cop integer not null default 50000
    check (default_deposit_cop >= 0),
  payment_instructions text not null default '',
  updated_at timestamptz not null default now()
);

insert into public.clinic_settings (id)
values (1)
on conflict (id) do nothing;

-- -------------------------------------------------------------
-- Citas
-- -------------------------------------------------------------
create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.profiles(id) on delete cascade,
  service_id uuid not null references public.services(id),
  service_name text not null,
  service_duration integer not null,
  city text not null,
  appointment_date date not null,
  start_time time not null,
  end_time time not null,
  status public.appointment_status not null default 'pending_payment',
  patient_notes text,
  admin_notes text,
  payment_method text
    check (payment_method is null or payment_method in ('bancolombia', 'nequi')),
  payment_reference text,
  payment_receipt_path text,
  payment_verified_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists appointments_patient_idx
  on public.appointments (patient_id, appointment_date desc);
create index if not exists appointments_date_idx
  on public.appointments (appointment_date);
create index if not exists appointments_status_idx
  on public.appointments (status);

-- -------------------------------------------------------------
-- Funciones auxiliares y triggers
-- -------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists services_set_updated_at on public.services;
create trigger services_set_updated_at
  before update on public.services
  for each row execute function public.set_updated_at();

drop trigger if exists appointments_set_updated_at on public.appointments;
create trigger appointments_set_updated_at
  before update on public.appointments
  for each row execute function public.set_updated_at();

-- Crea el perfil automáticamente cuando alguien se registra en Auth.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, phone)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    coalesce(new.raw_user_meta_data ->> 'phone', '')
  )
  on conflict (id) do update
    set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- -------------------------------------------------------------
-- Reserva atómica: valida horario, bloqueos y traslapes.
-- Solo se ejecuta desde el servidor con la llave service_role.
-- -------------------------------------------------------------
create or replace function public.book_appointment(
  p_patient_id uuid,
  p_service_id uuid,
  p_city text,
  p_date date,
  p_start time,
  p_notes text default null
)
returns public.appointments
language plpgsql
security definer
set search_path = public
as $$
declare
  v_service public.services%rowtype;
  v_duration interval;
  v_end time;
  v_now_bogota timestamp := (now() at time zone 'America/Bogota');
  v_appointment public.appointments%rowtype;
  v_deposit integer;
  v_status public.appointment_status := 'pending_payment';
  v_expires timestamptz := now() + interval '2 hours';
begin
  if p_patient_id is null then
    raise exception 'Sesión no válida.';
  end if;

  if p_date is null or p_start is null then
    raise exception 'Selecciona fecha y hora.';
  end if;

  select * into v_service
  from public.services
  where id = p_service_id and active = true;

  if not found then
    raise exception 'El servicio seleccionado ya no está disponible.';
  end if;

  if p_city is null or length(trim(p_city)) = 0 then
    raise exception 'Selecciona una ciudad.';
  end if;

  v_duration := (v_service.duration_minutes || ' minutes')::interval;
  v_end := p_start + v_duration;

  select coalesce(
    v_service.deposit_cop,
    (select default_deposit_cop from public.clinic_settings where id = 1),
    0
  ) into v_deposit;

  if v_deposit <= 0 then
    v_status := 'pending_confirmation';
    v_expires := null;
  end if;

  if (p_date + p_start) < (v_now_bogota + interval '2 hours') then
    raise exception 'La fecha y hora seleccionadas ya no están disponibles. Elige otro horario.';
  end if;

  if exists (
    select 1
    from public.blocked_dates b
    where b.blocked_date = p_date
      and (b.city is null or b.city = trim(p_city))
  ) then
    raise exception 'No hay atención disponible en esa fecha. Elige otro día.';
  end if;

  if not exists (
    select 1
    from public.availability_rules r
    where r.active = true
      and r.city = trim(p_city)
      and r.weekday = extract(dow from p_date)::smallint
      and p_start >= r.start_time
      and p_start + v_duration <= r.end_time
      and mod(
        extract(epoch from (p_start - r.start_time)) / 60,
        r.slot_minutes
      ) = 0
  ) then
    raise exception 'El horario seleccionado ya no está disponible para esta ciudad. Elige otro horario.';
  end if;

  -- Serializa las reservas de una misma fecha para evitar dobles citas.
  perform pg_advisory_xact_lock(hashtext('appointments:' || p_date::text));

  update public.appointments
     set status = 'expired'
   where appointment_date = p_date
     and status = 'pending_payment'
     and expires_at is not null
     and expires_at < now();

  if exists (
    select 1
    from public.appointments a
    where a.appointment_date = p_date
      and a.status in ('pending_payment', 'pending_confirmation', 'payment_review', 'confirmed')
      and a.start_time < v_end
      and a.end_time > p_start
  ) then
    raise exception 'Ese horario acaba de ser reservado por otra paciente. Elige otro horario.';
  end if;

  insert into public.appointments (
    patient_id,
    service_id,
    service_name,
    service_duration,
    city,
    appointment_date,
    start_time,
    end_time,
    patient_notes,
    status,
    expires_at
  )
  values (
    p_patient_id,
    v_service.id,
    v_service.name,
    v_service.duration_minutes,
    trim(p_city),
    p_date,
    p_start,
    v_end,
    nullif(trim(coalesce(p_notes, '')), ''),
    v_status,
    v_expires
  )
  returning * into v_appointment;

  return v_appointment;
end;
$$;

revoke all on function public.book_appointment(uuid, uuid, text, date, time, text)
  from public, anon, authenticated;
grant execute on function public.book_appointment(uuid, uuid, text, date, time, text)
  to service_role;

-- -------------------------------------------------------------
-- Seguridad a nivel de fila (RLS)
-- Todo el acceso a la agenda se hace por rutas del servidor con
-- service_role; estas políticas cierran el acceso directo.
-- -------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.services enable row level security;
alter table public.availability_rules enable row level security;
alter table public.blocked_dates enable row level security;
alter table public.clinic_settings enable row level security;
alter table public.appointments enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "services_public_read" on public.services;
create policy "services_public_read"
  on public.services for select
  using (active = true);

drop policy if exists "appointments_select_own" on public.appointments;
create policy "appointments_select_own"
  on public.appointments for select
  using (auth.uid() = patient_id);

-- -------------------------------------------------------------
-- Bucket privado para comprobantes de pago
-- -------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'comprobantes',
  'comprobantes',
  false,
  8388608,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
)
on conflict (id) do update
  set public = false,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- -------------------------------------------------------------
-- Datos iniciales (puedes editarlos desde /admin)
-- -------------------------------------------------------------
insert into public.services (
  name, category, description, duration_minutes, price_cop, deposit_cop, sort_order
)
select seed.name, seed.category, seed.description, seed.duration_minutes,
       seed.price_cop, seed.deposit_cop, seed.sort_order
from (
  values
    (
      'Valoración médica estética',
      'Valoración',
      'Consulta inicial para escuchar tus objetivos, revisar antecedentes y definir el plan de tratamiento más adecuado.',
      40, null::integer, null::integer, 1
    ),
    (
      'Valoración · Armonización facial y líneas de expresión',
      'Armonización facial',
      'Valoración enfocada en expresión facial, proporciones, volumen y líneas de expresión.',
      45, null::integer, null::integer, 2
    ),
    (
      'Valoración · Bioestimulación y firmeza',
      'Bioestimulación y firmeza',
      'Evaluación de firmeza, elasticidad y calidad de la piel para definir un plan progresivo.',
      45, null::integer, null::integer, 3
    ),
    (
      'Valoración · Calidad y rejuvenecimiento de la piel',
      'Calidad de piel',
      'Valoración de textura, hidratación, luminosidad y signos de envejecimiento.',
      45, null::integer, null::integer, 4
    ),
    (
      'Valoración · Manchas, acné y textura',
      'Manchas y acné',
      'Evaluación médica de melasma, manchas, acné, cicatrices y textura cutánea.',
      45, null::integer, null::integer, 5
    ),
    (
      'Valoración · Medicina capilar',
      'Medicina capilar',
      'Evaluación del cuero cabelludo y del cabello para orientar alternativas de manejo.',
      45, null::integer, null::integer, 6
    ),
    (
      'Valoración · Medicina estética corporal',
      'Corporal',
      'Valoración de objetivos de firmeza, calidad de la piel y adiposidad localizada.',
      45, null::integer, null::integer, 7
    ),
    (
      'Seguimiento médico',
      'Seguimiento',
      'Control posterior a un procedimiento o revisión de evolución.',
      20, null::integer, 0, 8
    )
) as seed(name, category, description, duration_minutes, price_cop, deposit_cop, sort_order)
where not exists (select 1 from public.services);

-- Disponibilidad inicial de ejemplo: lunes a viernes, 9:00–12:00 y 14:00–17:00
-- en las tres ciudades. Ajústala o bórrala desde /admin → Disponibilidad.
do $$
begin
  if not exists (select 1 from public.availability_rules) then
    insert into public.availability_rules (city, weekday, start_time, end_time, slot_minutes)
    select c.city, d.weekday, w.start_time, w.end_time, 60
    from (values ('Apartadó'), ('Medellín'), ('Frontino')) as c(city)
    cross join generate_series(1, 5) as d(weekday)
    cross join (
      values (time '09:00', time '12:00'), (time '14:00', time '17:00')
    ) as w(start_time, end_time);
  end if;
end $$;

-- Para dar permisos de administradora a Tania (después de que cree su cuenta):
-- update public.profiles set role = 'admin' where email = 'doctorataniaandrade@gmail.com';
-- Para dar acceso de superadmin (solo el dueño del proyecto):
-- update public.profiles set role = 'superadmin' where email = 'tu-correo@email.com';
