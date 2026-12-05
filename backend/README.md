# INTIDO Backend

API REST y servidor Socket.IO para autenticación, catálogo, publicaciones, intercambios, conversaciones y administración. Utiliza Express 5, Prisma 6 y PostgreSQL con una organización por rutas, controladores y modelos.

## Instalación local

Requisitos: Node.js 22 (base del Dockerfile), npm y una instancia PostgreSQL accesible.

```bash
cd backend
npm install
```

Crear `.env` en esta carpeta y sustituir los valores de ejemplo:

```dotenv
NODE_ENV=development
PORT=3001
DATABASE_URL=postgresql://usuario:clave@localhost:5432/intido?schema=public
JWT_SECRET=REEMPLAZAR_POR_SECRETO_ALEATORIO_LARGO
JWT_EXPIRES_IN=8h
CORS_ORIGINS=http://localhost:8081
LOG_FORMAT=pretty
```

| Variable | Descripción |
| --- | --- |
| `DATABASE_URL` | Cadena de conexión PostgreSQL; incluir TLS cuando el proveedor lo requiera. |
| `JWT_SECRET` | Secreto de firma de al menos 24 caracteres; se recomienda uno aleatorio de 32 o más. |
| `JWT_EXPIRES_IN` | Vigencia del token; por defecto 8h. |
| `PORT` | Puerto HTTP, por defecto 3001. |
| `CORS_ORIGINS` | Orígenes web permitidos, separados por comas. |
| `NODE_ENV` | development, test o production. |
| `LOG_FORMAT` | pretty o json. |

Preparar una base nueva:

```bash
npx prisma generate
npx prisma db push
npm run dev
```

Para ejecución sin recarga automática: `npm start`. La rama no incluye migraciones versionadas; no ejecutar `db push` sobre datos reales sin revisar cambios y realizar una copia de seguridad.

```bash
curl http://localhost:3001/api/health
```

El endpoint comprueba la conexión a PostgreSQL y devuelve estado, tiempo de actividad, memoria y fecha.

## Arquitectura

```text
src/
  app.js          Express y middlewares
  server.js       Servidor HTTP y Socket.IO
  config/         Entorno y Prisma
  routes/         Endpoints REST
  controllers/    Validación y coordinación
  models/         Persistencia y lógica de dominio
  middlewares/    Autenticación, roles, auditoría y errores
  sockets/        Chat y eventos de marketplace
  utils/          JWT, logging y utilidades
prisma/
  schema.prisma   Modelo relacional
  seed.js         Datos de prueba
bucket/           Archivos de imágenes
scripts/          Consultas SQL de métricas
```

## API REST

Todos los endpoints tienen el prefijo `/api`. Las operaciones protegidas requieren `Authorization: Bearer <token>`.

| Método | Ruta | Función |
| --- | --- | --- |
| GET | /health | Estado del servicio y base de datos |
| POST | /auth/register, /auth/login | Registro e inicio de sesión |
| GET, PATCH | /auth/me | Consultar y actualizar perfil |
| GET | /sedes, /categorias | Catálogos |
| POST, PATCH | /sedes, /categorias (PATCH con ID) | Administración de catálogos |
| GET | /usuarios | Listado administrativo |
| PATCH | /usuarios/:id, /usuarios/:id/estado | Actualización y estado |
| GET | /productos, /productos/:id | Catálogo y detalle |
| POST, PUT | /productos (POST), /productos/:id (PUT) | Crear y editar publicación |
| PATCH | /productos/:id/ocultar, /productos/:id/mostrar | Visibilidad |
| POST | /imagenes | Carga de fotografía autenticada |
| GET | /imagenes/:filename | Recuperar imagen |
| GET | /solicitudes, /solicitudes/cupo, /solicitudes/:id | Solicitudes y cupo |
| POST | /solicitudes | Proponer intercambio |
| PATCH | /solicitudes/:id/estado | Responder solicitud |
| PATCH | /intercambios/:id/cancelar, /intercambios/:id/confirmar | Gestionar intercambio |
| GET | /conversaciones/:id | Consultar conversación |
| GET | /metricas/publicaciones, /metricas/intercambios-finalizados | Métricas administrativas |

Las rutas administrativas verifican el rol ADMINISTRADOR cuando corresponde. Los controladores y modelos aplican las reglas de propiedad y participación. La carga de imágenes utiliza multipart/form-data con el campo `image`, un archivo de hasta 5 MiB y formatos JPEG, PNG, WebP o GIF.

## Base de datos

| Modelos | Responsabilidad |
| --- | --- |
| Usuario, Sede, Categoria | Identidad, roles y catálogos |
| Producto, ProductoAtributo, ProductoImagen | Publicaciones y recursos |
| SolicitudIntercambio, Intercambio | Propuestas, estados y confirmaciones |
| Conversacion, Mensaje | Chat persistente |

Para inspeccionar una base de desarrollo: `npm run prisma:studio`.

El seed opcional crea cuentas y escenarios de prueba. Ejecutarlo solo en una base aislada y con una contraseña temporal propia:

```bash
INTIDO_DEMO_SEED=YES INTIDO_DEMO_PASSWORD='CambiarClaveTemporal' node prisma/seed.js
```

En PowerShell, establecer ambas variables mediante `$env:INTIDO_DEMO_SEED` y `$env:INTIDO_DEMO_PASSWORD` antes de ejecutar Node. El seed no restablece los escenarios modificados por los usuarios.

## Socket.IO

La conexión requiere JWT en `handshake.auth.token` o en la cabecera Authorization. El servidor comprueba que el usuario esté activo y lo incorpora a su sala privada.

| Evento | Dirección | Uso |
| --- | --- | --- |
| chat:join | Cliente a servidor | Unirse a una conversación autorizada |
| chat:send | Cliente a servidor | Persistir y enviar mensaje |
| chat:message | Servidor a cliente | Entregar mensaje a la sala |
| marketplace:notification | Servidor a cliente | Avisar al usuario conectado |

Los mensajes se guardan en PostgreSQL. Los avisos de marketplace no son push remoto ni garantizan entrega a clientes desconectados.

## Despliegue en Render

Configurar un servicio Node con directorio raíz `backend`, acceso a PostgreSQL y las variables de entorno anteriores. La URL utilizada por el perfil móvil es `https://intido-mobile-api.onrender.com`.

| Ajuste | Valor recomendado |
| --- | --- |
| Build command | npm install --include=dev && npx prisma generate |
| Start command | npm start |
| Health check path | /api/health |
| NODE_ENV | production |
| LOG_FORMAT | json |

Preparar el esquema de una base nueva por separado antes de iniciar el servicio. Render puede proporcionar PORT automáticamente. Configurar CORS con los orígenes web reales. El almacenamiento de imágenes es local en `bucket/`; utilizar almacenamiento persistente o un servicio de objetos antes de depender de esas imágenes en producción. Un sistema de archivos efímero puede perderlas al redesplegar.

## Docker

Para ejecutar API y PostgreSQL juntos, copiar `.env.example` a `.env` y configurar POSTGRES_PASSWORD, JWT_SECRET y CORS_ORIGINS.

```bash
docker compose up --build -d
docker compose ps
docker compose logs -f backend
```

Compose inicia PostgreSQL 16, sincroniza el esquema mediante db-init y publica la API en el puerto 3001. PostgreSQL permanece en una red privada. El volumen pgdata conserva la base y el montaje bucket conserva las imágenes. No ejecutar `docker compose down -v` si se quieren conservar los datos.

## Seguridad y diagnóstico

- No confirmar secretos, archivos .env ni credenciales en Git.
- Usar HTTPS y restringir CORS a los orígenes web autorizados.
- JWT, bcryptjs, Helmet y validación de entradas forman parte de la implementación.
- Correlacionar solicitudes con los logs de Pino mediante X-Request-ID.
- Revisar permisos, almacenamiento y copias de seguridad antes de distribuir la aplicación.

[Documentación del frontend](../frontend/README.md).
