# Dra. Tania Andrade — sitio web

Sitio web de una sola página construido con Next.js y CSS, preparado para GitHub y Vercel.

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
2. Descomprime este proyecto.
3. Sube todos los archivos y carpetas del proyecto al repositorio (la carpeta `app` debe quedar en la raíz).
4. Entra a https://vercel.com/new.
5. Importa el repositorio de GitHub.
6. Framework Preset: Next.js. Build Command y Output Directory pueden dejarse en sus valores predeterminados.
7. Pulsa Deploy.

Cada proyecto de Vercel tendrá su propia URL y no modificará tu web actual.

## Personalizar fotografías y logo

Las fotografías que aparecen ahora son imágenes de referencia de Unsplash, no son fotografías de la Dra. Tania ni de su consultorio. Antes de publicar, reemplázalas por fotografías autorizadas de Tania y del consultorio.

En `app/globals.css`:
- Busca `hero-photo` para reemplazar la fotografía principal.
- Busca `philosophy-image` para reemplazar la fotografía de la sección de filosofía.

Puedes subir las fotografías a `public/images/` y cambiar las URLs por rutas locales, por ejemplo:
`url('/images/tania-andrade-consultorio.jpg')`.

El logo tipográfico provisional "TA" está en `app/page.tsx`, dentro de `brand-mark`. Sustitúyelo por el logotipo oficial cuando lo tengas.

## Datos que puedes editar

En `app/page.tsx`:
- WhatsApp: variable `whatsapp` (incluye código de país 57).
- Instagram: variable `instagram`.
- Correo, ciudades, formación, textos y tratamientos: contenido del componente.

## Revisión antes del lanzamiento

- Confirmar con Tania la redacción exacta de sus credenciales y servicios.
- Verificar las credenciales profesionales y los requisitos de publicidad médica aplicables.
- No publicar documentos personales ni números de identificación.
- Confirmar que las fotografías y testimonios tengan autorización de uso.
- Revisar el sitio en móvil y escritorio.
- Conectar el dominio cuando se haya comprado.

## Nota médica

El contenido es informativo y no reemplaza una valoración médica. Los tratamientos dependen de indicación y evaluación individual.
