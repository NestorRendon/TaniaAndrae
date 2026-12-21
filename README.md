# Dra. Tania Andrade — sitio web con agenda en línea

Sitio web de **Dra. Tania Andrade – Medicina Estética, Nutrición y Antienvejecimiento**, construido con Next.js 15 (App Router), React 19 y CSS puro. Incluye el catálogo público de tratamientos, la galería de resultados y una agenda en línea con cuenta de paciente, reserva sin pagos en línea y panel privado para la Dra. Tania, quien confirma o cancela cada cita.

## Qué incluye

### Sitio público (`/`)

1. **Hero** — eslogan “Realzamos tu belleza, respetando tu esencia”, credenciales y CTA para agendar.
2. **Valores de marca** — seguridad médica, naturalidad, ética profesional, atención personalizada, confianza, bienestar y respeto por la belleza individual.
3. **Sobre mí** — biografía, formación (UdeA y UDIMA), experiencia, registro profesional y ReTHUS vigente.
4. **Tratamientos** — explorador con 6 categorías y pestañas:
   - Armonización facial y líneas de expresión
   - Bioestimulación y firmeza
   - Calidad y rejuvenecimiento de la piel
   - Manchas, acné y textura
   - Medicina capilar
   - Medicina estética corporal
5. **Resultados** — galería filtrable de imágenes de antes y después, con visor ampliado y navegación con teclado.
6. **Mi enfoque** — filosofía de marca y 4 pilares.
7. **Tu proceso** — valoración médica, plan personalizado, procedimiento y seguimiento.
8. **Ubicación** — Apartadó, Medellín y Frontino, con acceso directo a la agenda de cada ciudad.
9. **Antes de tu cita** — pasos para reservar en línea y preparar la consulta.
10. **Preguntas frecuentes** — acordeón con preguntas sobre agenda, confirmación y cancelaciones.
11. **Contacto y pie de página** — WhatsApp, Instagram, correo, ciudades, aviso médico y datos de registro profesional.

### Agenda y pacientes

- **`/agendar`** — flujo en 3 pasos: servicio y ciudad → fecha y hora disponibles → cuenta de paciente y datos de la cita. Al reservar se crea la cita como pendiente de confirmación y se redirige a «Mi cuenta». La paciente puede completar de forma opcional su **información básica e historia médica** antes de reservar.
- **`/ingresar`** — inicio de sesión y creación de cuenta para pacientes.
- **`/cuenta`** — próximas citas, historial, enlace para agregar a Google Calendar, cancelación de citas pendientes de confirmación y cierre de sesión.

Estados de una cita:

| Estado | Significado |
| --- | --- |
| `pending_confirmation` | El horario queda reservado esperando que la Dra. Tania confirme la cita. |
| `confirmed` | Cita confirmada por la Dra. Tania. |
| `completed` | Cita atendida. |
| `cancelled` | Cita cancelada; el horario se libera. |

### Panel de administración

- **`/admin/login`** — acceso privado para la administradora o el superadmin.
- **`/admin`** — panel con cinco secciones:
  - **Citas**: filtros (activas, por confirmar, confirmadas, hoy, historial, todas), búsqueda, datos de la paciente, enlace de WhatsApp/teléfono/correo, confirmar cita, marcar como atendida, cancelar y notas internas.
  - **Historias clínicas**: consulta y completa la historia clínica completa de cada paciente (identificación, motivo de consulta y enfermedad actual, antecedentes personales/familiares/estéticos, revisión por sistemas, signos vitales y examen físico, análisis y diagnósticos CIE-10, plan de manejo y datos del profesional). La información básica la puede completar voluntariamente la paciente al reservar su cita; la Dra. Tania puede revisarla, corregirla o llenarla desde el panel. Cada paciente tiene una ficha que se actualiza en cada consulta. La Dra. Tania también puede agregar pacientes directamente desde **Nueva paciente** (solo nombre y teléfono, sin correo ni cuenta de acceso) para llenarles la historia desde el panel.
  - **Disponibilidad**: horarios semanales recurrentes por ciudad (día, rango de horas, intervalo entre turnos) y fechas bloqueadas por ciudad o para todas.
  - **Servicios**: crear y editar motivos de cita agendables (nombre, categoría, descripción, duración, precio, orden, activo).
  - **Administradores** (solo `superadmin`): lista de cuentas, búsqueda, filtros y botones para dar o quitar acceso admin.

## Arquitectura

- **Next.js 15 App Router** con API Routes del lado del servidor.
- **Supabase**:
  - Auth para pacientes y administradora.
  - Postgres con RLS para perfiles, servicios, disponibilidad, fechas bloqueadas, citas e historias médicas.
- La reserva se hace con la función SQL `book_appointment` (`SECURITY DEFINER`), que valida anticipación mínima de 2 horas, bloqueos, horario semanal y traslapes, y serializa reservas por fecha para evitar doble agenda.
- Las rutas de API usan la llave `service_role` solo en el servidor; nunca se expone al navegador.
- La reserva no pide pagos ni comprobantes en la web: la cita queda **pendiente de confirmación** y la Dra. Tania la confirma o cancela desde el panel (y coordina el pago directamente con la paciente si aplica).

> **Nota sobre Cal.com y Google Calendar:** la agenda disponible pertenece a este sitio (Next.js + Supabase). Cal.com no es necesario para que la agenda funcione; si se usa adicionalmente, debe configurarse con cuidado para no duplicar horarios. Los enlaces “Agregar a Google Calendar” son enlaces de conveniencia para la paciente y no sincronizan automáticamente la agenda con Google Calendar.

## Requisitos

- Node.js 20.9 o superior
- Cuenta de Supabase (plan gratuito inicialmente)
- Cuenta de GitHub
- Cuenta de Vercel (u otro hosting para Next.js; ver nota más abajo)

## Configurar Supabase

1. Crea un proyecto en https://supabase.com/dashboard.
2. Entra a **SQL Editor → New query**, pega todo el contenido de [`supabase/schema.sql`](supabase/schema.sql) y ejecuta. El script es idempotente: se puede volver a ejecutar sin borrar datos existentes.
   - Crea las tablas `profiles`, `services`, `availability_rules`, `blocked_dates`, `appointments` y `medical_histories`.
   - Si ya tenías la agenda funcionando, vuelve a ejecutar el script después de actualizar el código para agregar las columnas nuevas de la historia clínica completa (el script usa `alter table ... add column if not exists` y no borra datos).
   - Crea la función `book_appointment`, triggers y políticas RLS.
   - Inserta servicios iniciales de ejemplo y disponibilidad inicial de ejemplo (lunes a viernes, 9:00–12:00 y 14:00–17:00 en las tres ciudades).
   - Si vuelves a ejecutarlo sobre una base creada con el flujo anterior de pagos, elimina las columnas y tablas de pagos que ya no se usan. El bucket `comprobantes`, si existe, debes eliminarlo manualmente desde **Supabase → Storage** (la API de Storage no permite borrar tablas directamente por SQL).
3. En **Authentication → Sign In / Providers → Email**, desactiva **Confirm email** para que las pacientes puedan crear su cuenta e iniciar sesión inmediatamente. Alternativamente, configura un proveedor SMTP propio y mantén la confirmación por correo.
4. En **Project Settings → API** copia:
   - Project URL → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon` public key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` secret key → `SUPABASE_SERVICE_ROLE_KEY` (solo servidor/Vercel; nunca la publiques).

## Ejecutar localmente

```bash
npm install
cp .env.example .env.local
# edita .env.local con tus llaves de Supabase
npm run dev
```

Abre http://localhost:3000.

Para comprobar la versión de producción:

```bash
npm run build
npm run start
```

### Alternativa local con Supabase CLI

Si tienes Docker y Supabase CLI (`npx supabase`):

```bash
npx supabase start
npx supabase db query --file supabase/schema.sql
```

`npx supabase start` imprime las URLs y llaves locales (`API URL`, `anon key`, `service_role key`); cópialas en `.env.local`. La configuración local está en `supabase/config.jsonc`.

## Dar acceso de administración a la Dra. Tania y superadmin para ti

El panel admite **varias cuentas administradoras** y un rol **superadmin** exclusivo para el dueño del proyecto:

| Rol | Acceso |
| --- | --- |
| `patient` | Solo su cuenta de paciente (`/cuenta`). |
| `admin` | Panel `/admin`: citas, disponibilidad y servicios. |
| `superadmin` | Todo lo de `admin` + pestaña **Administradores** para dar o quitar acceso admin. |

Pasos para cada persona:

1. Crea su cuenta en **`/ingresar` → Crear cuenta** usando su correo real.
2. En Supabase → **SQL Editor**, ejecuta el `update` que corresponda:

   ```sql
   -- Dra. Tania y otras administradoras
   update public.profiles
      set role = 'admin'
    where email = 'doctorataniaandrade@gmail.com';

   -- Superadmin (solo el dueño del proyecto)
   update public.profiles
      set role = 'superadmin'
    where email = 'tu-correo@email.com';
   ```

   Cambia el correo si es otra persona. Para varias admin usa `where email in (...)`.
3. Entra a **`/admin/login`** (o inicia sesión en `/ingresar`; el sistema redirige al panel). El superadmin verá además la pestaña **Administradores**, desde la que puede promover o retirar cuentas admin sin volver a SQL. El rol `superadmin` solo se asigna o cambia en Supabase.

## Antes de compartir la agenda

1. Entra a **`/admin` → Disponibilidad** y ajusta los horarios de ejemplo a las jornadas reales de Tania en Apartadó, Medellín y Frontino. Agrega fechas bloqueadas cuando viaje o no atienda.
2. Entra a **`/admin` → Servicios** y revisa los nombres, duraciones y precios de los motivos de cita. Los tratamientos del catálogo público (`app/components/TreatmentExplorer.tsx` y `app/page.tsx`) se editan en el código.
3. Haz una reserva de prueba con una cuenta de paciente, confírmala desde el panel y revisa que la paciente vea la cita confirmada en «Mi cuenta».

## Variables de entorno

Crea `.env.local` a partir de `.env.example`:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=tu_anon_key
SUPABASE_SERVICE_ROLE_KEY=tu_service_role_key
```

En Vercel, agrega las tres variables en **Project Settings → Environment Variables** para Production (y Preview si aplica), y vuelve a desplegar.

## Publicar en GitHub y Vercel

El repositorio ya está en GitHub (`NestorRendon/TaniaAndrae`). Para desplegar:

1. Entra a https://vercel.com/new e importa el repositorio.
2. Framework Preset: **Next.js**. Build Command y Output Directory por defecto.
3. Agrega las variables de entorno del punto anterior.
4. Pulsa **Deploy**.
5. En Supabase → **Authentication → URL Configuration**, agrega la URL de Vercel en **Site URL** y **Redirect URLs** cuando el dominio esté definido.

### Nota sobre costos y uso comercial

- **Vercel Hobby** es gratuito, pero está pensado para proyectos personales/no comerciales; para un sitio comercial de un consultorio probablemente corresponda el plan Pro (aprox. USD 20/mes) o una alternativa como **Cloudflare Pages** (permite uso comercial en su plan gratuito, con límites diferentes). Revisa los términos vigentes antes de lanzar.
- **Supabase Free** sirve para empezar, pero tiene límites de base de datos, almacenamiento y usuarios activos mensuales; además, los proyectos gratuitos pueden pausarse por inactividad. Para producción con pacientes reales conviene planificar el paso a un plan pago.
- El envío de correos transaccionales por el servicio integrado de Supabase es limitado; para producción usa SMTP propio o desactiva la confirmación de correo y gestiona el acceso como se indica arriba.

## Estructura de archivos

### Público

- `app/page.tsx` — página principal, catálogo, resultados, FAQ y contacto.
- `app/layout.tsx` — metadatos, SEO, icono y carga de estilos.
- `app/globals.css` — sistema visual, tipografías, paleta, hero, secciones y responsive.
- `app/booking.css` — estilos de agenda, formularios, cuenta y panel de administración.
- `app/components/SiteHeader.tsx` — encabezado fijo, menú móvil y accesos según sesión.
- `app/components/TreatmentExplorer.tsx` — pestañas de tratamientos.
- `app/components/ResultsGallery.tsx` — filtros, galería y lightbox de resultados.
- `app/components/StatusBadge.tsx` — etiquetas visuales de estado de cita.

### Agenda y cuenta

- `app/agendar/page.tsx` y `app/agendar/BookingClient.tsx` — reserva de cita.
- `app/ingresar/page.tsx` y `app/ingresar/LoginClient.tsx` — inicio de sesión y registro.
- `app/cuenta/page.tsx` y `app/cuenta/AccountClient.tsx` — panel de la paciente.
- `app/api/auth/*` — registro, login, logout y sesión actual.
- `app/api/services/route.ts` — servicios activos.
- `app/api/availability/route.ts` — disponibilidad de los próximos 30 días.
- `app/api/appointments/*` — crear, consultar y cancelar citas.
- `app/api/medical-history/route.ts` — consulta y guardado de la historia médica de la paciente.

### Administración

- `app/admin/login/page.tsx` — login privado.
- `app/admin/page.tsx` — contenedor y navegación del panel.
- `app/admin/AdminAppointments.tsx` — revisión, confirmación y cancelación de citas.
- `app/admin/AdminMedicalHistories.tsx` — consulta y edición de historias médicas por paciente.
- `app/admin/AdminAvailability.tsx` — horarios semanales y bloqueos.
- `app/admin/AdminServices.tsx` — motivos de cita agendables.
- `app/admin/AdminAdmins.tsx` — gestión de cuentas admin (solo superadmin).
- `app/api/admin/*` — endpoints protegidos por rol `admin`.

### Librerías y base de datos

- `app/lib/api.ts` — utilidades de validación y errores de API.
- `app/lib/auth.ts` — sesión, perfil y verificación de administradora.
- `app/lib/supabase/server.ts` y `app/lib/supabase/admin.ts` — clientes Supabase de servidor y servicio.
- `app/lib/availability.ts` — generación de horarios disponibles.
- `app/lib/appointments.ts` — notas internas de citas.
- `app/lib/medical.ts` — validación y normalización de la información básica y la historia clínica completa.
- `app/lib/datetime.ts` — fechas/horas de Colombia, formato COP, enlace a Google Calendar.
- `app/lib/types.ts` — tipos y etiquetas de estados de cita.
- `app/lib/links.ts` — WhatsApp, Instagram, correo, ciudades y enlaces.
- `supabase/schema.sql` — esquema completo e idempotente de Supabase.
- `supabase/config.jsonc` — configuración de Supabase CLI local.

## Imágenes y logo

- `public/images/isotipo.jpeg` e `public/images/isologo.jpeg`: recortes del logotipo oficial de la Dra. Tania Andrade (tomados de `examples/logo.jpeg`).
- `public/images/resultados/`: imágenes de antes y después tomadas de `examples/`.
- Las fotografías del hero, “Sobre mí” y “Mi enfoque” son imágenes de referencia de Unsplash, no son fotografías de la Dra. Tania ni de su consultorio. Antes de publicar, reemplázalas por fotografías autorizadas.

Para reemplazar las fotografías de Unsplash, edita las URLs en `app/page.tsx` (busca `images.unsplash.com`) o descarga las nuevas imágenes en `public/images/` y usa rutas locales, por ejemplo `/images/tania-consultorio.jpg`.

## Datos que puedes editar en código

En `app/lib/links.ts`:

- WhatsApp: `WHATSAPP_NUMBER` (incluye código de país 57) y `WHATSAPP_DISPLAY`.
- Instagram: `INSTAGRAM_URL`.
- Correo: `EMAIL`.

En `app/page.tsx`:

- Ciudades, formación, credenciales, proceso, preguntas frecuentes y textos.
- Registro profesional (`1088736850`) y ReTHUS vigente.

En `app/components/TreatmentExplorer.tsx`:

- Categorías y listado de tratamientos del catálogo.

En `app/components/ResultsGallery.tsx`:

- Imágenes, categorías, títulos y descripciones de resultados.

## Personalizar la paleta y tipografías

Todo el sistema visual está en `app/globals.css`, dentro de `:root`:

- Beige, tonos tierra, café, blanco cálido y dorado.
- Tipografías: Cormorant Garamond (títulos) y Jost (texto).

## Seguridad y privacidad

- Las pacientes solo pueden ver y modificar sus propias citas y su historia médica; las rutas de administración exigen perfil con rol `admin` o `superadmin`. La historia médica solo se lee y guarda desde rutas del servidor con `service_role`.
- La llave `service_role` solo se usa del lado servidor. No la incluyas en el cliente ni en repositorios públicos.
- RLS está activado en todas las tablas de negocio. La creación de citas pasa por la función `book_appointment`, que solo puede ejecutar `service_role`.
- Antes de lanzar, revisa la política de tratamiento de datos personales y de historias clínicas aplicable en Colombia y añade los textos legales que correspondan.

## Revisión antes del lanzamiento

- Confirmar con Tania la redacción exacta de sus credenciales y servicios.
- Verificar las credenciales profesionales y los requisitos de publicidad médica aplicables en Colombia.
- Cargar los horarios reales y los servicios/precios en `/admin`.
- No publicar documentos personales ni números de identificación adicionales.
- Confirmar que las fotografías, las imágenes de resultados y cualquier testimonio tengan autorización de uso de las pacientes.
- Confirmar direcciones exactas de atención en Apartadó, Medellín y Frontino si se desean mostrar públicamente (actualmente se indica que la dirección se comparte al confirmar la cita).
- Revisar el sitio en móvil y escritorio, y probar un ciclo completo de reserva → pendiente de confirmación → confirmación en `/admin` → cuenta de paciente.
- Conectar el dominio cuando se haya comprado y actualizar las URLs en Supabase Auth.

## Nota médica

El contenido es informativo y no reemplaza una valoración médica. Los tratamientos dependen de indicación y evaluación individual. Los resultados varían según cada paciente.
