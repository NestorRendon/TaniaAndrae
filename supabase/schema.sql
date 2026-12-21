-- =============================================================
-- Dra. Tania Andrade · Agenda e historia clínica
-- Ejecutar completo en Supabase → SQL Editor → New query → Run.
-- Es idempotente: se puede volver a ejecutar sin borrar datos.
-- =============================================================

create extension if not exists pgcrypto;

do $$ begin
  create type public.appointment_status as enum (
    'pending_confirmation',
    'confirmed',
    'completed',
    'cancelled'
  );
exception when duplicate_object then null;
end $$;

-- -------------------------------------------------------------
-- Perfiles (pacientes, administradora y superadmin)
-- -------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  email text,
  full_name text,
  phone text,
  role text not null default 'patient' check (role in ('patient', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Permite crear pacientes desde el panel (solo con nombre y teléfono, sin
-- cuenta de acceso ni correo). En proyectos anteriores el perfil dependía de
-- auth.users; se elimina esa dependencia sin borrar datos.
alter table public.profiles drop constraint if exists profiles_id_fkey;
alter table public.profiles alter column id set default gen_random_uuid();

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
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Limpieza de columnas y tablas del flujo de pagos en proyectos anteriores.
alter table public.services drop column if exists deposit_cop;
drop table if exists public.clinic_settings;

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
  status public.appointment_status not null default 'pending_confirmation',
  patient_notes text,
  admin_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Limpieza de columnas del flujo de pagos en proyectos anteriores.
alter table public.appointments
  alter column status set default 'pending_confirmation';
alter table public.appointments
  drop column if exists payment_method,
  drop column if exists payment_reference,
  drop column if exists payment_receipt_path,
  drop column if exists payment_verified_at,
  drop column if exists expires_at;

create index if not exists appointments_patient_idx
  on public.appointments (patient_id, appointment_date desc);
create index if not exists appointments_date_idx
  on public.appointments (appointment_date);
create index if not exists appointments_status_idx
  on public.appointments (status);

-- -------------------------------------------------------------
-- Historia clínica por paciente (opcional)
-- Datos básicos desde la reserva y la ficha completa desde el admin.
-- -------------------------------------------------------------
create table if not exists public.medical_histories (
  patient_id uuid primary key references public.profiles(id) on delete cascade,
  birth_date date,
  allergies text,
  conditions text,
  medications text,
  surgeries text,
  aesthetic_history text,
  pregnancy_status text
    check (
      pregnancy_status is null
      or pregnancy_status in ('no_aplica', 'no', 'embarazo', 'lactancia')
    ),
  habits text,
  emergency_contact_name text,
  emergency_contact_phone text,
  additional_notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- -------------------------------------------------------------
-- Historia clínica completa (una ficha por paciente)
-- Estas columnas amplían la ficha básica existente sin borrar datos.
-- -------------------------------------------------------------
alter table public.medical_histories
  add column if not exists record_number text,
  add column if not exists consultation_date date,
  add column if not exists consultation_time time,
  add column if not exists document_type text
    check (
      document_type is null
      or document_type in ('CC', 'CE', 'PA', 'TI', 'OTRO')
    ),
  add column if not exists document_number text,
  add column if not exists sex text
    check (sex is null or sex in ('F', 'M', 'OTRO')),
  add column if not exists marital_status text
    check (
      marital_status is null
      or marital_status in (
        'soltera', 'casada', 'union_libre', 'separada', 'viuda', 'otro'
      )
    ),
  add column if not exists occupation text,
  add column if not exists education_level text,
  add column if not exists address text,
  add column if not exists municipality text,
  add column if not exists traumatic_history text,
  add column if not exists gynecological_history text,
  add column if not exists last_menstrual_period date,
  add column if not exists gravida smallint
    check (gravida is null or gravida between 0 and 30),
  add column if not exists para smallint
    check (para is null or para between 0 and 30),
  add column if not exists abortions smallint
    check (abortions is null or abortions between 0 and 30),
  add column if not exists cesareans smallint
    check (cesareans is null or cesareans between 0 and 30),
  add column if not exists living_children smallint
    check (living_children is null or living_children between 0 and 30),
  add column if not exists family_history text,
  add column if not exists aesthetic_products text,
  add column if not exists aesthetic_dates_complications text,
  add column if not exists emergency_contact_relationship text,
  add column if not exists chief_complaint text,
  add column if not exists current_illness text,
  add column if not exists ros_senses boolean not null default false,
  add column if not exists ros_cardiorespiratory boolean not null default false,
  add column if not exists ros_gastrointestinal boolean not null default false,
  add column if not exists ros_genitourinary boolean not null default false,
  add column if not exists ros_musculoskeletal boolean not null default false,
  add column if not exists ros_neurological boolean not null default false,
  add column if not exists ros_dermatological boolean not null default false,
  add column if not exists ros_observations text,
  add column if not exists vital_bp text,
  add column if not exists vital_hr text,
  add column if not exists vital_rr text,
  add column if not exists vital_temp numeric(4,1)
    check (vital_temp is null or vital_temp between 30 and 45),
  add column if not exists vital_spo2 smallint
    check (vital_spo2 is null or vital_spo2 between 0 and 100),
  add column if not exists weight_kg numeric(5,2)
    check (weight_kg is null or weight_kg between 0.5 and 500),
  add column if not exists height_cm numeric(5,1)
    check (height_cm is null or height_cm between 30 and 250),
  add column if not exists bmi numeric(4,1)
    check (bmi is null or bmi between 5 and 100),
  add column if not exists general_appearance text
    check (
      general_appearance is null
      or general_appearance in ('buen', 'regular', 'mal')
    ),
  add column if not exists consciousness text,
  add column if not exists head_neck text,
  add column if not exists thorax text,
  add column if not exists abdomen text,
  add column if not exists extremities text,
  add column if not exists neurological_exam text,
  add column if not exists clinical_analysis text,
  add column if not exists primary_diagnosis_code text,
  add column if not exists primary_diagnosis_type text
    check (
      primary_diagnosis_type is null
      or primary_diagnosis_type in ('impresion', 'nuevo', 'repetido')
    ),
  add column if not exists related_diagnosis_code text,
  add column if not exists related_diagnosis_type text
    check (
      related_diagnosis_type is null
      or related_diagnosis_type in ('impresion', 'nuevo', 'repetido')
    ),
  add column if not exists treatment_plan text,
  add column if not exists requested_exams text,
  add column if not exists recommendations text,
  add column if not exists warning_signs text,
  add column if not exists professional_name text,
  add column if not exists professional_license text;

create index if not exists medical_histories_document_idx
  on public.medical_histories (document_number);
create index if not exists medical_histories_record_idx
  on public.medical_histories (record_number);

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

drop trigger if exists medical_histories_set_updated_at on public.medical_histories;
create trigger medical_histories_set_updated_at
  before update on public.medical_histories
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

  if exists (
    select 1
    from public.appointments a
    where a.appointment_date = p_date
      and a.status in ('pending_confirmation', 'confirmed')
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
    status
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
    'pending_confirmation'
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
alter table public.appointments enable row level security;
alter table public.medical_histories enable row level security;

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

-- Permisos explícitos: RLS filtra el acceso directo de pacientes y
-- service_role ejecuta las operaciones del servidor.
grant usage on schema public to anon, authenticated, service_role;

grant select on public.services to anon, authenticated;
grant select on public.profiles to authenticated;
grant select on public.appointments to authenticated;

grant select, insert, update, delete on
  public.profiles,
  public.services,
  public.availability_rules,
  public.blocked_dates,
  public.appointments,
  public.medical_histories
to service_role;

-- -------------------------------------------------------------
-- Datos iniciales (puedes editarlos desde /admin)
-- -------------------------------------------------------------
insert into public.services (
  name, category, description, duration_minutes, price_cop, sort_order
)
select seed.name, seed.category, seed.description, seed.duration_minutes,
       seed.price_cop, seed.sort_order
from (
  values
    (
      'Valoración médica estética',
      'Valoración',
      'Consulta inicial para escuchar tus objetivos, revisar antecedentes y definir el plan de tratamiento más adecuado.',
      40, null::integer, 1
    ),
    (
      'Valoración · Armonización facial y líneas de expresión',
      'Armonización facial',
      'Valoración enfocada en expresión facial, proporciones, volumen y líneas de expresión.',
      45, null::integer, 2
    ),
    (
      'Valoración · Bioestimulación y firmeza',
      'Bioestimulación y firmeza',
      'Evaluación de firmeza, elasticidad y calidad de la piel para definir un plan progresivo.',
      45, null::integer, 3
    ),
    (
      'Valoración · Calidad y rejuvenecimiento de la piel',
      'Calidad de piel',
      'Valoración de textura, hidratación, luminosidad y signos de envejecimiento.',
      45, null::integer, 4
    ),
    (
      'Valoración · Manchas, acné y textura',
      'Manchas y acné',
      'Evaluación médica de melasma, manchas, acné, cicatrices y textura cutánea.',
      45, null::integer, 5
    ),
    (
      'Valoración · Medicina capilar',
      'Medicina capilar',
      'Evaluación del cuero cabelludo y del cabello para orientar alternativas de manejo.',
      45, null::integer, 6
    ),
    (
      'Valoración · Medicina estética corporal',
      'Corporal',
      'Valoración de objetivos de firmeza, calidad de la piel y adiposidad localizada.',
      45, null::integer, 7
    ),
    (
      'Seguimiento médico',
      'Seguimiento',
      'Control posterior a un procedimiento o revisión de evolución.',
      20, null::integer, 8
    )
) as seed(name, category, description, duration_minutes, price_cop, sort_order)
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
