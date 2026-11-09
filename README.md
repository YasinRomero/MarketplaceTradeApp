# INTIDO — despliegue con Docker

Rama `deploy/docker`. Derivada de `feat/final-business-rules-observability-20261104`.

## Estructura
```text
.
├── frontend/          Expo Router, React Native Web, Dockerfile, nginx.conf
├── backend/           Express, Socket.IO, Prisma 6, Dockerfile
├── docker-compose.yml
├── .env.example
└── README.md
```

## Levantar los tres servicios en una máquina

1. `cp .env.example .env`. Cambia la contraseña de PostgreSQL y JWT_SECRET.
2. `docker compose up --build -d`.
3. `docker compose ps` y `docker compose logs -f backend`.
4. Web: http://localhost:8081 ; API: http://localhost:3001/api/health.

`db-init` sincroniza el esquema Prisma con **una BD nueva** antes de iniciar Express; no ejecuta datos de demostración automáticamente. Si deseas datos demo:

```bash
docker compose run --rm backend node prisma/seed.js
```

Las cuentas demo son para entornos de prueba: nunca ejecutar ese seed en producción real.

## Despliegue en DOS servidores (rúbrica)

La demo de un único host Docker no equivale a dos servidores independientes.

**VM A (frontend):** copia el repositorio y ajusta en `.env`:
- `EXPO_PUBLIC_API_URL=http://IP_O_DOMINIO_VM_B:3001` (**visible desde el navegador**).
- `docker compose build frontend && docker compose up -d --no-deps frontend`.

**VM B (backend + DB):** copia el repositorio y ajusta:
- `CORS_ORIGINS=http://IP_O_DOMINIO_VM_A:8081` (origen real del navegador).
- `JWT_SECRET`, `POSTGRES_PASSWORD` seguros.
- `docker compose up --build -d db db-init backend`.

No abras el puerto de PostgreSQL al público; Compose no publica el puerto 5432.
Permite tráfico HTTP al puerto 3001 en la VM B únicamente desde los clientes autorizados o despliega HTTPS/reverse proxy. 
La URL del backend queda integrada durante `docker build`; si cambia, **reconstruye el frontend**.
Socket.IO usa el mismo origen de API y WebSockets en el puerto 3001.

## Desarrollo sin Docker

```bash
cd backend && npm install && npx prisma generate && npm run dev
# segunda terminal
cd frontend && npm install && npm run web
```

Desde `frontend/` el script `npm run server` ejecuta el backend ubicado en `../backend`.

## Persistencia y seguridad

- PostgreSQL persiste en el volumen `intido_pgdata`.
- `docker compose down` mantiene datos. **No uses `down -v`** si quieres conservarlos.
- El backend emplea Prisma 6 y no dispone de `prisma/migrations` versionadas.
  `prisma db push` es adecuado aquí para crear el esquema de una base vacía para la demo;
  en producción real deben crearse migraciones versionadas y usar `prisma migrate deploy`.
- Evita símbolos especiales sin codificar en `POSTGRES_PASSWORD`, ya que se usa en una URL SQL.
- Cambia `LOG_FORMAT=json` si prefieres logs estructurados en producción.
- R2 solo tiene variables preparadas; no se activa automáticamente.
- Los servicios deben probarse con Docker disponible: esta rama configura los contenedores,
  pero no prueba por sí sola el despliegue en dos VMs.
