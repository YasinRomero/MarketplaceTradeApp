# INTIDO — Frontend (VM B)

Esta carpeta contiene el frontend **Expo Web y Expo móvil (Android/iOS)**. La imagen Docker publica solamente la versión web; para las funciones nativas APF3 se requiere ejecutar la aplicación en Android/iOS.
No requiere iniciar backend ni PostgreSQL localmente.

## Ejecutar en VM B

```bash
cd frontend
cp .env.example .env
# Editar EXPO_PUBLIC_API_URL=http://IP_VM_A:3001
docker compose up --build -d
docker compose ps
docker compose logs -f frontend
```

Abre `http://IP_VM_B:8081`. Nginx sirve el bundle web compilado por Expo.

**Importante:** `EXPO_PUBLIC_API_URL` se integra en el JS en la etapa Docker build.
Utiliza la IP o dominio de **VM A**, alcanzable desde el navegador.
No uses `localhost:3001` al visitar VM B desde otra computadora.
Si cambia la URL, reconstruye: `docker compose up --build -d`.

En VM A, el backend debe tener `CORS_ORIGINS=http://IP_VM_B:8081`
(o el origen HTTP(S) exacto que abra el navegador).
Para acceder con HTTPS, sirve también la API por HTTPS/WSS.

## Puertos

- 8081/TCP (publicado): sitio web.
- REST y Socket.IO: navegador -> VM A, puerto 3001/TCP.
- Ningún servicio de base de datos ni API corre en VM B.

## Docker

- `Dockerfile`: build Expo y Nginx multi-stage.
- `docker-compose.yml`: **solo frontend**.
- `.env.example`: URL del backend.

Para desarrollo sin Docker: `npm install && npm run web`.
El script frontend no invoca ni depende de `../backend`.

## Versión móvil — APF3 (`deploy/mobile`)

Desde la raíz de `frontend/`, ejecutar `npm install` y `npx expo start --clear`. Configurar `EXPO_PUBLIC_API_URL` con la IP LAN alcanzable desde el teléfono o emulador. En Android físico `localhost` **no** apunta al servidor de desarrollo.

- Cámara: en **Publicar producto**, usar `Tomar fotografía` para solicitar permiso y capturar; la imagen se envía a `POST /api/imagenes`.
- Notificaciones: aceptar el permiso tras iniciar sesión. Desde **Mi perfil → Configurar notificaciones** se puede reintentar o acceder a los ajustes si se bloqueó.
- Demostración: con dos cuentas en dos dispositivos o emuladores, mantener la app receptora abierta y crear una solicitud o mensaje desde la otra cuenta.
- Estas son **notificaciones locales activadas por Socket.IO**, no push remoto con la app terminada.

**Guía APF3, pruebas y límites:** [docs/APF3_MOBILE.md](../docs/APF3_MOBILE.md). Hay que regenerar `package-lock.json` mediante `npm install` antes de usar `npm ci`; el lockfile original de la rama base ya estaba desincronizado. El workflow `mobile-apf3.yml` ejecuta comprobaciones de tipos y lint cuando GitHub Actions está habilitado.
