# INTIDO — Backend y PostgreSQL (VM A)

Esta carpeta es autónoma: contiene API Express/Socket.IO, esquema Prisma,
PostgreSQL por Docker Compose, inicialización de la base de datos y observabilidad con Prometheus y Grafana.
**No inicia ni compila el frontend**.

## Ejecutar en VM A

```bash
cd backend
cp .env.example .env
# Editar POSTGRES_PASSWORD, JWT_SECRET, CORS_ORIGINS y GRAFANA_ADMIN_PASSWORD
docker compose up --build -d --wait
docker compose ps
docker compose logs -f backend
```

La disponibilidad se comprueba con el healthcheck interno de Docker y se visualiza en Grafana. La API pública no contiene rutas de monitoreo. Prometheus obtiene métricas de `backend:9464/metrics` por la red Docker. Grafana está disponible en `http://localhost:3000` desde VM A o mediante un túnel SSH.

Configura `CORS_ORIGINS=http://IP_VM_B:8081` con el origen exacto desde el
que se visita el frontend. Para HTTPS, configura el origen HTTPS.
El navegador necesita conexión al 3001/TCP de VM A para REST y WebSockets.
PostgreSQL permanece en la red interna de Docker: **no exponer 5432**.

## Servicios

- `db`: PostgreSQL 16; datos en el volumen persistente `pgdata`.
- `db-init`: `prisma db push` una vez listo PostgreSQL.
- `backend`: Express + Prisma + Socket.IO, puerto 3001.
- `prometheus`: recolección y evaluación de alertas; puerto 9090 local.
- `grafana`: dashboard provisionado; puerto 3000 local.

El esquema se sincroniza con `prisma db push` porque no hay migraciones
versionadas en la rama. Recomendado solo para una BD nueva de demo;
nunca ejecutar sobre una base de datos de producción con información real
sin copia de seguridad y migraciones revisadas.

## Datos de demostración (opcional)

```bash
docker compose run --rm -e INTIDO_DEMO_SEED=YES backend node prisma/seed.js
```

El seed prepara cuentas `nombre@utp.edu.pe` con contraseña `Demo1234` y casos para activar RN-01 a RN-05 durante la demostración. Reinicia la base de ensayo; no lo ejecutes después de preparar los estados finales. No usar
en producción. El seed **no se ejecuta automáticamente**.

## Comprobación de la rúbrica

```bash
hostname
ip -br a
docker compose ps
docker compose logs -f backend
```

En el navegador del frontend (VM B), abre Network y busca una solicitud a
`http://IP_VM_A:3001/api/productos`. Comprueba su `X-Request-ID` con los
logs de Pino en VM A. Demuestra JWT y autorización por roles, los mensajes
Socket.IO y las consultas PostgreSQL; las dos métricas de negocio usan
datos reales del backend y se visualizan desde el panel de administración.

## Seguridad y persistencia

- Establece secretos reales en `.env` y nunca súbelos a Git.
- No uses `docker compose down -v` si deseas conservar PostgreSQL.
- El puerto 3001 debe ser accesible desde el navegador que usará la demo.
- Cloudflare R2 solo tiene variables preparadas, sin cliente activo.
