# INTIDO Marketplace

INTIDO es un marketplace institucional para intercambio no monetario de productos entre miembros de la comunidad UTP. El proyecto está desarrollado con Expo/React Native en el frontend y Express.js + PostgreSQL en el backend.

## Funcionalidades principales

- Registro e inicio de sesión con correo institucional `@utp.edu.pe`.
- Autenticación JWT y autorización por rol.
- Marketplace con filtros por sede, categoría y texto.
- Publicación, edición y ocultamiento de productos.
- Solicitudes de intercambio entre dos productos.
- Aceptación, rechazo y retiro de solicitudes.
- Cancelación y doble confirmación de intercambios.
- Chat privado en tiempo real mediante WebSockets con Socket.IO.
- Administración de categorías, sedes y usuarios.
- Monitoreo del backend y dos métricas mensuales de series de tiempo.
- Variables preparadas para Cloudflare R2 sin integración activa en esta entrega.

## Arquitectura

```text
Expo / React Native
        |
        | HTTP + JWT / WebSocket
        v
Express.js API
        |
        v
Prisma ORM
        |
        v
PostgreSQL
```

El frontend y el backend se ejecutan como aplicaciones independientes. El backend está organizado con arquitectura MVC: rutas, controladores y modelos separados por responsabilidad. La vista corresponde al cliente Expo.

## Estructura

```text
backend/
  prisma/
    schema.prisma
    seed.js
  src/
    config/
    controllers/
    middlewares/
    models/
    routes/
    sockets/
    utils/
    app.js
    server.js

src/
  app/
  components/
  hooks/
  lib/
  schemas/
  stores/
  theme/
```

## Configuración del backend

Copia las variables de entorno y completa la conexión PostgreSQL:

```bash
cd backend
cp .env.example .env
npm install
npm run prisma:generate
npm run prisma:migrate -- --name init
npm run prisma:seed
npm run dev
```

Variables principales:

```env
NODE_ENV=development
PORT=3001
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/intido
JWT_SECRET=replace-with-a-long-random-secret
JWT_EXPIRES_IN=8h
CORS_ORIGINS=http://localhost:8081,http://localhost:19006,http://localhost:3000

R2_ACCOUNT_ID=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_BUCKET_NAME=
R2_PUBLIC_BASE_URL=
```

Las variables de R2 están declaradas para la integración posterior. El backend de esta entrega no crea ningún cliente ni conexión con Cloudflare R2.

## Configuración del frontend

Desde la raíz:

```bash
npm install
npm start
```

El cliente obtiene el host local de Expo para apuntar al backend en el puerto `3001`. En Android Emulator usa `10.0.2.2:3001` como respaldo.

Comandos útiles:

```bash
npm run server
npm run android
npm run ios
npm run web
npm run lint
```

`npm run server` inicia el backend de Express. El antiguo JSON Server queda disponible únicamente como `npm run server:mock` para referencia del prototipo anterior.

## Cuentas de demostración

Después de ejecutar el seed, todas usan la contraseña `Demo1234`:

```text
ana@utp.edu.pe
luis@utp.edu.pe
admin@utp.edu.pe
```

`admin@utp.edu.pe` tiene rol `ADMINISTRADOR`.

## Endpoints principales

```text
POST   /api/auth/register
POST   /api/auth/login
GET    /api/auth/me
PATCH  /api/auth/me

GET    /api/productos
GET    /api/productos/:id
POST   /api/productos
PUT    /api/productos/:id
PATCH  /api/productos/:id/ocultar

GET    /api/solicitudes
GET    /api/solicitudes/:id
POST   /api/solicitudes
PATCH  /api/solicitudes/:id/estado

PATCH  /api/intercambios/:id/cancelar
PATCH  /api/intercambios/:id/confirmar

GET    /api/conversaciones/:id
GET    /api/health
GET    /api/metricas/publicaciones
GET    /api/metricas/intercambios-finalizados
```

## Chat en tiempo real

El socket usa el mismo JWT de la API mediante `auth.token`.

```text
chat:join
chat:send
chat:message
```

La conversación se crea automáticamente cuando una solicitud de intercambio es aceptada.

## Monitoreo y métricas

`GET /api/health` expone estado de la API, conexión a PostgreSQL, uptime y memoria utilizada.

Las métricas de series de tiempo son:

- Publicaciones creadas por mes.
- Intercambios finalizados por mes.

La interfaz administrativa está disponible en `/admin/metrics`.

## Nota sobre el prototipo anterior

`db.json` permanece en el repositorio únicamente como referencia histórica del frontend inicial. El flujo nuevo utiliza PostgreSQL a través de la API de Express y ya no debe depender de JSON Server.
