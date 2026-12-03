# EventFlow

EventFlow es una PWA para descubrir y organizar eventos, emitir entradas digitales y validar el ingreso mediante QR.

**Aplicación desplegada:** [https://eventflow-wine-tau.vercel.app](https://eventflow-wine-tau.vercel.app)

## Funcionalidades

- Asistentes exploran y buscan eventos, se inscriben y consultan sus entradas con QR.
- Organizadores crean y administran sus eventos, consultan participantes y asignan staff.
- Staff consulta eventos asignados y valida entradas con cámara o ingresando el código manualmente.
- Una entrada usada puede valorarse después de que ocurra el evento.
- La PWA guarda en `localStorage` la última lista consultada de eventos y las entradas del usuario.
- Sin conexión se pueden consultar los datos guardados; las escrituras y validaciones requieren internet y no se guardan para sincronizar luego.

## Tecnología

| Tecnología | Uso |
|---|---|
| React y JavaScript | Interfaz por componentes y pantallas |
| Vite y React Router | Build y navegación SPA |
| CSS estándar | Diseño mobile-first y accesible |
| Supabase Auth y PostgreSQL | Sesiones y datos compartidos, protegidos por RLS |
| `qrcode.react` | Generación del QR de la entrada |
| `html5-qrcode` | Lectura de códigos QR con la cámara |
| `vite-plugin-pwa` | Manifest, service worker e instalación |

## Requisitos

- Node.js LTS 20.19 o superior.
- npm.
- Un proyecto Supabase configurado para utilizar los flujos de autenticación y datos.

## Ejecutar localmente

Desde la carpeta del proyecto:

```bash
npm install
cp .env.example .env.local
```

Completa `.env.local` con los valores de **Supabase → Project Settings → API**:

```dotenv
VITE_SUPABASE_URL=https://tu-proyecto.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

Reinicia Vite si cambias las variables:

```bash
npm run dev
```

La guía de creación de tablas, RLS, roles y funciones está en [`docs/SUPABASE_SETUP.md`](docs/SUPABASE_SETUP.md). Nunca uses la Secret Key o una clave `service_role` en el frontend. Las variables `VITE_*` se publican en el código del navegador; la Publishable Key es pública por diseño y los permisos dependen de RLS.

## Comandos

| Comando | Descripción |
|---|---|
| `npm run dev` | Servidor de desarrollo; no registra el service worker. |
| `npm run build` | Genera `dist/`, manifest y service worker. |
| `npm run preview` | Sirve localmente el build de producción para comprobar la PWA. |

Para probar la versión de producción:

```bash
npm run build
npm run preview
```

Abre la URL que muestra Vite (por defecto `http://localhost:4173`). En DevTools → **Application**, revisa el manifest, los iconos y el service worker. La instalación y la cámara requieren HTTPS en dispositivos reales; `localhost` es válido para desarrollo local.

## Rutas y roles

| Ruta | Perfil | Función |
|---|---|---|
| `/` | Asistente | Explorar y buscar eventos |
| `/eventos/:id` | Asistente | Ver detalle |
| `/eventos/:id/inscripcion` | Asistente | Inscribirse |
| `/mis-entradas` y `/entradas/:id` | Asistente | Consultar entradas y QR |
| `/entradas/:id/valoracion` | Asistente | Valorar una entrada usada después del evento |
| `/admin` | Organizador | Administrar sus eventos |
| `/admin/eventos/:id/participantes` | Organizador | Consultar inscritos y asistencia paginada |
| `/staff` | Staff | Ver eventos asignados |
| `/staff/escaner/:eventId` | Staff | Validar entradas en línea |

El registro público crea asistentes. Los roles de organizador y staff se asignan desde un entorno administrativo y se leen de `app_metadata`; revisa las instrucciones de Supabase antes de probar esos perfiles.

## Despliegue

El proyecto utiliza Vite. El comando de build es `npm run build`, y la carpeta de publicación es `dist`. Las reglas SPA ya están incluidas en [vercel.json](vercel.json) y [public/_redirects](public/_redirects), para que las rutas de React Router abran directamente.

### Vercel

1. Importa el repositorio en [Vercel](https://vercel.com/new).
2. Deja **Root Directory** en la raíz del proyecto. Si tu repositorio contiene el proyecto dentro de una carpeta superior, selecciona esa carpeta (por ejemplo, `starter-repo`).
3. Selecciona Vite o confirma estos valores: **Build Command** `npm run build`, **Output Directory** `dist`, **Install Command** `npm install`.
4. En **Settings → Environment Variables**, agrega `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY`. Habilítalas para los entornos que vayas a desplegar (Production, Preview y/o Development).
5. Pulsa **Deploy**. Si cambias variables después, crea un nuevo deployment para que el build las incorpore.
6. Agrega el dominio de producción a la lista de redirect URLs permitidas en la configuración de Supabase Auth, según el flujo de autenticación que uses.

### Netlify

1. Añade el proyecto desde Git en [Netlify](https://app.netlify.com/start) o despliega la carpeta de salida.
2. Deja **Base directory** vacío si la raíz del repositorio es EventFlow. Si el proyecto está dentro de otra carpeta, indica esa carpeta (por ejemplo, `starter-repo`). Configura **Build command** `npm run build` y **Publish directory** `dist`.
3. En **Site configuration → Environment variables**, agrega `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` para los contextos de despliegue necesarios.
4. Confirma que `public/_redirects` está en el build publicado; Vite lo copia a `dist/_redirects` para que las rutas SPA resuelvan a `index.html`.
5. Ejecuta el despliegue. Si cambias variables, dispara un nuevo build.
6. Agrega el dominio de producción a la lista de redirect URLs permitidas en Supabase Auth.

Configura las variables solo desde el panel del hosting. No las escribas en archivos versionados con valores reales ni agregues secretos de servidor a `VITE_*`.

## Documentación

- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md): estructura y flujos de datos.
- [`docs/SUPABASE_SETUP.md`](docs/SUPABASE_SETUP.md): configuración, RLS, roles y migraciones.
- [`docs/DECISIONES.md`](docs/DECISIONES.md): estado local/compartido, offline y conflictos.
- [`docs/EVIDENCIAS.md`](docs/EVIDENCIAS.md): plantilla vacía para evidencias del proyecto.
