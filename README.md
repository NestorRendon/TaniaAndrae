# Dra. Tania Andrade — sitio web

Sitio web de una sola página para **Dra. Tania Andrade – Medicina Estética, Nutrición y Antienvejecimiento**, construido con Next.js 15, React 19 y CSS puro, preparado para GitHub y Vercel.

## Estructura del sitio

El flujo de navegación está inspirado en sitios de servicios de una sola página (encabezado fijo, inicio, servicios, resultados, enfoque, proceso, ubicación, antes de tu cita, preguntas frecuentes y contacto), con un diseño, textos y estilos propios de la marca de la Dra. Tania:

1. **Hero** — eslogan “Realzamos tu belleza, respetando tu esencia”, CTA de WhatsApp y credenciales principales.
2. **Valores de marca** — banda con seguridad médica, naturalidad, ética profesional, atención personalizada, confianza, bienestar y respeto por la belleza individual.
3. **Sobre mí** — biografía, formación (UdeA y UDIMA), 5 años de experiencia, registro profesional y ReTHUS vigente, con isologo de marca.
4. **Tratamientos** — explorador con 6 categorías y pestañas:
   - Armonización facial y líneas de expresión
   - Bioestimulación y firmeza
   - Calidad y rejuvenecimiento de la piel
   - Manchas, acné y textura
   - Medicina capilar
   - Medicina estética corporal
5. **Resultados** — galería filtrable de imágenes de antes y después, con visor ampliado (lightbox) y navegación con teclado.
6. **Mi enfoque** — filosofía de marca y 4 pilares (seguridad médica, naturalidad, ética profesional, atención personalizada).
7. **Tu proceso** — valoración médica, plan personalizado, procedimiento y seguimiento.
8. **Ubicación** — Apartadó, Medellín y Frontino, Antioquia, con botones de agendamiento por ciudad.
9. **Antes de tu cita** — pasos para agendar y preparar la cita por WhatsApp Business.
10. **Preguntas frecuentes** — acordeón con 8 preguntas.
11. **Contacto y pie de página** — WhatsApp, Instagram, correo, ciudades, aviso médico y datos de registro profesional.

## Requisitos

- Node.js 20.9 o superior
- Cuenta de GitHub
- Cuenta de Vercel

## Ejecutar localmente

```bash
npm install
npm run dev
```

Abre http://localhost:3000.

Para comprobar la versión de producción:

```bash
npm run build
npm run start
```

## Publicar en GitHub y Vercel

1. Crea un repositorio nuevo en GitHub, por ejemplo `dra-tania-andrade`.
2. Sube todos los archivos y carpetas del proyecto al repositorio (la carpeta `app` debe quedar en la raíz).
3. Entra a https://vercel.com/new.
4. Importa el repositorio de GitHub.
5. Framework Preset: Next.js. Build Command y Output Directory pueden dejarse en sus valores predeterminados.
6. Pulsa Deploy.

Cada proyecto de Vercel tendrá su propia URL y no modificará la web actual.

## Archivos principales

- `app/page.tsx` — contenido y estructura de la página.
- `app/layout.tsx` — metadatos, SEO, icono y vistas.
- `app/globals.css` — estilos, tipografías, paleta y adaptación móvil.
- `app/lib/links.ts` — WhatsApp, Instagram, correo y enlaces de agendamiento.
- `app/components/SiteHeader.tsx` — encabezado fijo y menú móvil.
- `app/components/TreatmentExplorer.tsx` — pestañas de tratamientos.
- `app/components/ResultsGallery.tsx` — filtros, galería y lightbox de resultados.

## Imágenes y logo

- `public/images/isotipo.jpeg` e `public/images/isologo.jpeg`: recortes del logotipo oficial de la Dra. Tania Andrade (tomados de `examples/logo.jpeg`).
- `public/images/resultados/`: imágenes de antes y después tomadas de la carpeta `examples/`. Se muestran en la sección **Resultados** con filtros por categoría.
- Las fotografías del hero y de “Sobre mí” y “Mi enfoque” son imágenes de referencia de Unsplash, no son fotografías de la Dra. Tania ni de su consultorio. Antes de publicar, reemplázalas por fotografías autorizadas de Tania y de sus espacios de atención.

Para reemplazar las fotografías de Unsplash, edita las URLs en `app/page.tsx` (busca `images.unsplash.com`) o descarga las nuevas imágenes en `public/images/` y usa rutas locales, por ejemplo `/images/tania-consultorio.jpg`.

## Datos que puedes editar

En `app/lib/links.ts`:
- WhatsApp: `WHATSAPP_NUMBER` (incluye código de país 57) y `WHATSAPP_DISPLAY`.
- Instagram: `INSTAGRAM_URL`.
- Correo: `EMAIL`.

En `app/page.tsx`:
- Ciudades, formación, credenciales, proceso, preguntas frecuentes y textos.
- Registro profesional (`1088736850`) y ReTHUS vigente en la sección “Sobre mí” y el pie de página.

En `app/components/TreatmentExplorer.tsx`:
- Categorías y listado de tratamientos.

En `app/components/ResultsGallery.tsx`:
- Imágenes, categorías, títulos y descripciones de resultados.

## Personalizar la paleta y tipografías

Todo el sistema visual está en `app/globals.css`, dentro de `:root`:

- Beige, tonos tierra, café, blanco cálido y dorado.
- Tipografías: Cormorant Garamond (títulos) y Jost (texto).

## Revisión antes del lanzamiento

- Confirmar con Tania la redacción exacta de sus credenciales y servicios.
- Verificar las credenciales profesionales y los requisitos de publicidad médica aplicables en Colombia.
- No publicar documentos personales ni números de identificación adicionales.
- Confirmar que las fotografías, las imágenes de resultados y cualquier testimonio tengan autorización de uso de las pacientes.
- Confirmar direcciones exactas de atención en Apartadó, Medellín y Frontino si se desean mostrar públicamente (actualmente se indica que la dirección se comparte al confirmar la cita).
- Revisar el sitio en móvil y escritorio.
- Conectar el dominio cuando se haya comprado.

## Nota médica

El contenido es informativo y no reemplaza una valoración médica. Los tratamientos dependen de indicación y evaluación individual. Los resultados varían según cada paciente.
