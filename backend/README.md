# INTIDO Backend

API de INTIDO para el curso de Desarrollo de Aplicaciones Móviles.

## Stack

- Node.js + Express.js
- PostgreSQL + Prisma ORM
- JWT
- Socket.IO
- Arquitectura MVC
- Variables preparadas para Cloudflare R2, sin integración activa

## Arquitectura

```text
src/
  config/        Configuración de entorno y base de datos
  controllers/   Entrada HTTP y respuestas
  middlewares/   Autenticación, autorización y errores
  models/        Acceso a datos y operaciones persistentes
  routes/        Definición de endpoints
  sockets/       Chat en tiempo real
  utils/         Utilidades compartidas
prisma/
  schema.prisma  Modelo relacional
```

## Puesta en marcha

```bash
cd backend
cp .env.example .env
npm install
npm run prisma:generate
npm run prisma:migrate -- --name init
npm run prisma:seed
npm run dev
```

## API principal

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET/PATCH /api/auth/me`
- `GET /api/productos`
- `POST /api/productos`
- `PUT /api/productos/:id`
- `PATCH /api/productos/:id/ocultar`
- `GET/POST /api/solicitudes`
- `PATCH /api/solicitudes/:id/estado`
- `PATCH /api/intercambios/:id/cancelar`
- `PATCH /api/intercambios/:id/confirmar`
- `GET /api/conversaciones/:id`
- `GET /api/metricas/publicaciones`
- `GET /api/metricas/intercambios-finalizados`
- `GET /api/health`

## WebSocket

Autenticación por `auth.token` con el mismo JWT de la API.

Eventos:

- `chat:join`
- `chat:send`
- `chat:message`

## Cloudflare R2

Las variables de R2 están declaradas en `.env.example`, pero no existe conexión ni cliente S3/R2 en esta versión. Esto permite completar la integración más adelante sin mezclarla con el backend presentado para móviles.

## Datos de demostración

Después de ejecutar el seed, las cuentas de demostración usan la contraseña `Demo1234`:

- `ana@utp.edu.pe`
- `luis@utp.edu.pe`
- `admin@utp.edu.pe`

La cuenta `admin@utp.edu.pe` tiene el rol `ADMINISTRADOR`.
