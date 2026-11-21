# INTIDO — Backend y PostgreSQL (VM A)

Esta carpeta es autónoma: contiene API Express/Socket.IO, esquema Prisma,
PostgreSQL por Docker Compose y la inicialización de la base de datos.
**No inicia ni compila el frontend**.

## Ejecutar en VM A

```bash
cd backend
cp .env.example .env
# Editar POSTGRES_PASSWORD, JWT_SECRET, CORS_ORIGINS
docker compose up --build -d
docker compose ps
docker compose logs -f backend
```

La API quedará disponible en `http://IP_VM_A:3001/api/health`.

Configura `CORS_ORIGINS=http://IP_VM_B:8081` con el origen exacto desde el
que se visita el frontend. Para HTTPS, configura el origen HTTPS.
El navegador necesita conexión al 3001/TCP de VM A para REST y WebSockets.
PostgreSQL permanece en la red interna de Docker: **no exponer 5432**.

## Servicios

- `db`: PostgreSQL 16; datos en el volumen persistente `pgdata`.
- `db-init`: `prisma db push` una vez listo PostgreSQL.
- `backend`: Express + Prisma + Socket.IO, puerto 3001.

El esquema se sincroniza con `prisma db push` porque no hay migraciones
versionadas en la rama. Recomendado solo para una BD nueva de demo;
nunca ejecutar sobre una base de datos de producción con información real
sin copia de seguridad y migraciones revisadas.

## Datos académicos APF3 (solo deploy/mobile)

El seed `prisma/seed.js` crea dos cuentas, cuatro productos, una solicitud
aceptada, un intercambio activo y un chat vacío. No borra ni sobrescribe
registros existentes y se puede ejecutar dos veces sin duplicar los suyos.
Solo debe usarse en una base desechable distinta de la base de Azure.

Después de `npx prisma db push`, ejecutar:

```bash
INTIDO_DEMO_SEED=YES INTIDO_DEMO_PASSWORD='ClaveDemoTemporal123!' node prisma/seed.js
```

Cuentas de demostración: `ana.demo@utp.edu.pe` y `luis.demo@utp.edu.pe`.
Ambas usan la clave indicada en `INTIDO_DEMO_PASSWORD`. Debe guardarse
fuera de Git y cambiarse para cada demostración. Si se cambian o eliminan
los escenarios desde la app, volver a ejecutar el seed NO los restaura.

Las imágenes iniciales son URLs de Pexels, no archivos en `/app/bucket`.
Para evidenciar cámara, permisos y notificaciones hace falta operar Expo Go
en Android. Instrucciones y fuentes en `docs/APF3_MOBILE.md`.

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
