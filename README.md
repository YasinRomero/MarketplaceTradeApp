# INTIDO Marketplace

INTIDO es una aplicación web y móvil para publicar e intercambiar productos dentro de una comunidad universitaria. Permite encontrar artículos por categoría y sede, proponer intercambios y coordinar su entrega mediante conversaciones privadas.

## Funcionalidades

- Registro, inicio de sesión y gestión del perfil.
- Catálogo de productos, búsqueda, filtros y publicaciones con fotografías.
- Solicitudes de intercambio, aceptación, cancelación y confirmación.
- Chat en tiempo real entre los participantes de un intercambio.
- Cámara y notificaciones locales en dispositivos móviles.
- Administración de usuarios, categorías, sedes y métricas.

## Tecnologías

| Componente | Tecnología |
| --- | --- |
| Cliente | Expo SDK 58, React Native 0.88, React 19, TypeScript |
| Navegación y estado | Expo Router, Zustand, AsyncStorage |
| API | Node.js, Express 5, Zod |
| Persistencia | PostgreSQL, Prisma 6 |
| Autenticación | JWT, bcryptjs |
| Tiempo real | Socket.IO |
| Despliegue | EAS Build, Render, Docker, Nginx |

## Arquitectura

```text
Cliente Expo (Android / iOS / Web)
        | HTTPS REST / Socket.IO
        v
API Express
        | Controladores / modelos / Prisma
        v
PostgreSQL

API Express -> bucket/ (archivos de imágenes)
```

El cliente consume la API REST para autenticación, catálogo y operaciones de intercambio. Socket.IO transporta mensajes y eventos de notificación. El servidor valida la identidad y los permisos; Prisma gestiona las consultas a PostgreSQL.

## Estructura

```text
MarketplaceTradeApp/
  frontend/
    assets/          Recursos gráficos y fuentes
    src/app/         Pantallas y rutas
    src/components/  Componentes de interfaz
    src/lib/         API y utilidades
    src/stores/      Estado compartido
    src/theme/       Sistema visual
    app.json         Configuración Expo
    eas.json         Perfiles de compilación
  backend/
    prisma/          Esquema y datos de prueba
    src/             API, modelos y sockets
    bucket/          Almacenamiento de imágenes
    scripts/         Consultas SQL de métricas
```

## Instalación

Requisitos: Git, Node.js (22 como base de los Dockerfiles; comprobar requisitos del SDK Expo instalado), npm y acceso a PostgreSQL si se ejecuta el backend localmente. Docker es opcional.

```bash
git clone --branch deploy/mobile https://github.com/YasinRomero/MarketplaceTradeApp.git
cd MarketplaceTradeApp
```

Para utilizar el backend remoto, instalar únicamente el cliente:

```bash
cd frontend
npm install
```

Crear `frontend/.env` con:

```dotenv
EXPO_PUBLIC_API_URL=https://intido-mobile-api.onrender.com
```

```bash
npm run web
# O iniciar el servidor de desarrollo móvil:
npm start
```

Para ejecutar el servidor propio, seguir la [guía del backend](backend/README.md) y cambiar la URL del cliente por la dirección alcanzable de ese servidor.

## Compilación Android

Desde `frontend/`, con acceso al proyecto EAS existente:

```bash
npx eas login
npx eas build --platform android --profile preview
```

El perfil genera un APK de distribución interna que puede instalarse desde el enlace de EAS. No requiere Expo Go. La API remota debe estar disponible para las operaciones de negocio.

## Documentación técnica

- [Frontend: instalación, arquitectura, iconos y EAS Build](frontend/README.md).
- [Backend: configuración, endpoints, base de datos y despliegue](backend/README.md).
- [Estado de la API configurada](https://intido-mobile-api.onrender.com/api/health).

Las notificaciones actuales son locales y dependen de una sesión Socket.IO conectada; no constituyen un servicio push remoto cuando la aplicación está terminada.
