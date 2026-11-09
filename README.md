# INTIDO — Docker y dos máquinas virtuales

Rama `deploy/docker`, derivada de `feat/final-business-rules-observability-20261104`.

El criterio Full Stack de la rúbrica exige **frontend y backend en dos servidores distintos**.
La solución despliega **VM A = API Express/Socket.IO + PostgreSQL** y
**VM B = frontend Expo Web servido por Nginx**. PostgreSQL **no** necesita una VM independiente.

## Archivos

```text
./
├── frontend/
│   ├── Dockerfile
│   ├── nginx.conf
│   └── src/ ...
├── backend/
│   ├── Dockerfile
│   ├── prisma/
│   └── src/ ...
├── compose.vm-a.yml       # API + PostgreSQL
├── compose.vm-b.yml       # Expo Web únicamente
├── docker-compose.yml     # todo en UNA máquina: solo desarrollo local
├── .env.vm-a.example
├── .env.vm-b.example
└── README.md
```

## Despliegue distribuido para la exposición

Se deben utilizar dos máquinas virtuales con Docker y Docker Compose, ambas accesibles
por la red. Copia la rama `deploy/docker` en las dos. **No uses**
`docker-compose.yml` para la evaluación de dos servidores: es el modo local.

### VM A: backend + PostgreSQL

```bash
git switch deploy/docker
cp .env.vm-a.example .env
# Edita .env: POSTGRES_PASSWORD, JWT_SECRET y CORS_ORIGINS
docker compose --env-file .env -f compose.vm-a.yml up --build -d
docker compose --env-file .env -f compose.vm-a.yml ps
docker compose --env-file .env -f compose.vm-a.yml logs -f backend
```

Configura `CORS_ORIGINS=http://IP_VM_B:8081` usando la IP/dominio que verá el
navegador. Los logs de Express/Socket.IO/Pino saldrán en la VM A. Prisma conecta a
PostgreSQL mediante el nombre interno `db:5432` (red privada Docker), sin publicar 5432.

**Primera inicialización:** el servicio `db-init` ejecuta `prisma db push`
después del healthcheck de PostgreSQL y antes del backend. Se diseñó para
una **base nueva de demostración**; no sustituye migraciones versionadas de producción.

Opcional, si quieres cuentas y registros de demostración en una BD nueva:
```bash
docker compose --env-file .env -f compose.vm-a.yml run --rm backend node prisma/seed.js
```
Este seed crea cuentas de ejemplo con contraseña conocida: **no usar en producción real**.

### VM B: solo frontend web

```bash
git switch deploy/docker
cp .env.vm-b.example .env
# Edita EXPO_PUBLIC_API_URL=http://IP_VM_A:3001
docker compose --env-file .env -f compose.vm-b.yml up --build -d
docker compose --env-file .env -f compose.vm-b.yml ps
```

Abre `http://IP_VM_B:8081`. El navegador hace peticiones directamente a
`http://IP_VM_A:3001/api` y abre el Socket.IO de la VM A, no a localhost.
**EXPO_PUBLIC_API_URL se incorpora en la compilación de Expo**, así que si cambia la IP
de VM A hay que reconstruir: `docker compose --env-file .env -f compose.vm-b.yml up --build -d`.

### Puertos y conectividad

| Origen | Destino | Puerto | Qué muestra |
| --- | --- | --- | --- |
| Navegador | VM B | 8081 TCP | Expo Web / Nginx |
| Navegador | VM A | 3001 TCP | REST y Socket.IO/WebSocket |
| Backend (Docker, VM A) | PostgreSQL (VM A) | 5432 interno | Consultas Prisma |
| VM B | PostgreSQL | ninguno | No se necesita |

**Importante:** el backend recibe peticiones **directamente del navegador**;
no basta con abrir el puerto 3001 solamente para la IP de VM B. Configura los firewalls
de ambas VMs para que el navegador de la exposición alcance ambos puertos.
No publiques el 5432. Si la página de VM B usa HTTPS, la API de VM A
también debe usar HTTPS/WSS (evitar contenido mixto). Para una demo con HTTP, ambos
orígenes deben utilizar HTTP y tener conectividad.

### Evidencias que exige la rúbrica

1. En cada VM: `hostname` y `ip -br a` para identificar máquinas distintas.
2. En VM A: `docker compose --env-file .env -f compose.vm-a.yml ps`,
   `docker compose --env-file .env -f compose.vm-a.yml logs -f backend`.
3. En VM B: `docker compose --env-file .env -f compose.vm-b.yml ps`.
4. En el navegador: pestaña Network con peticiones a
   `http://IP_VM_A:3001/api/productos`, login JWT y mensajes por Socket.IO.
5. Comparar `X-Request-ID` de la respuesta HTTP con `requestId` del log Pino.
6. Abrir métricas de negocio y contrastar los totales mensuales con PostgreSQL.

### Conservación de datos

PostgreSQL utiliza el volumen persistente `pgdata` en **VM A**.
No uses `docker compose down -v` si quieres conservar la BD.
Para detener servicios sin borrar volúmenes:
`docker compose --env-file .env -f compose.vm-a.yml down`.

## Desarrollo en una sola máquina (opcional)

```bash
cp .env.example .env
# configurar secretos locales
docker compose up --build -d
```
Esto inicia frontend, backend y PostgreSQL en un mismo host:
**no demuestra el requisito de dos servidores**.

## Limitaciones existentes

- El frontend usa `npm install` durante Docker build porque su
  `package-lock.json` heredado no incluye todas las dependencias actuales.
- El backend aún no tiene migraciones Prisma versionadas:
  usa `prisma db push` sobre una BD nueva de demo; la migración formal debe prepararse
  antes de un despliegue productivo.
- Cloudflare R2 tiene variables declaradas pero no integración activa en la rama.
- La configuración está versionada en GitHub; los contenedores se deben compilar y
  verificar realmente en las VMs antes de afirmar que el despliegue funciona.
