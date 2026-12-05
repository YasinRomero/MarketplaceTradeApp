# INTIDO Frontend

Cliente multiplataforma desarrollado con Expo SDK 58, React Native 0.88, React 19 y TypeScript. Comparte pantallas y lógica entre web y dispositivos móviles, con navegación mediante Expo Router.

## Instalación y configuración

Desde la raíz del repositorio:

```bash
cd frontend
npm install
```

Crear un archivo `.env` en esta carpeta:

```dotenv
EXPO_PUBLIC_API_URL=https://intido-mobile-api.onrender.com
```

| Variable | Uso |
| --- | --- |
| `EXPO_PUBLIC_API_URL` | Origen HTTP(S) del backend, sin necesidad de añadir `/api`. |

Para un servidor local, utilizar `http://localhost:3001` en web, `http://10.0.2.2:3001` en el emulador Android estándar o la IP LAN del equipo servidor en un teléfono físico. Las variables EXPO_PUBLIC se incorporan al bundle y no deben contener secretos.

## Ejecución

```bash
npm start
npm run web
npm run android
npm run ios
```

Ejecutar el comando correspondiente a la plataforma deseada. Android requiere un emulador o dispositivo compatible; iOS Simulator requiere macOS y Xcode. Expo Go sirve para desarrollo cuando su SDK y módulos son compatibles; el APK propio es la referencia para probar la configuración nativa.

## Arquitectura del cliente

| Ruta | Responsabilidad |
| --- | --- |
| `src/app/` | Rutas, navegación, autenticación, marketplace, publicaciones, solicitudes, chat y administración. |
| `src/components/` | Componentes reutilizables, iconos y secciones de pantalla. |
| `src/stores/` | Sesión, catálogos y filtros mediante Zustand. |
| `src/hooks/` | Lógica de búsqueda y marketplace. |
| `src/lib/` | Cliente REST, URL de API, carga de imágenes, JWT, logging y notificaciones. |
| `src/schemas/` | Esquemas de validación y tipos de dominio. |
| `src/theme/` | Colores, tipografía, espaciado y diseño adaptable. |

El cliente REST incorpora el token Bearer cuando existe una sesión y gestiona respuestas no autorizadas. El layout restaura la sesión, carga catálogos y fuentes e inicializa el puente de notificaciones. Socket.IO se utiliza para el chat y los eventos dirigidos al usuario autenticado.

## Funciones nativas

- Cámara y galería: Expo Image Picker solicita permisos al utilizar la función y envía imágenes a la API.
- Notificaciones: Expo Notifications presenta avisos locales generados a partir de eventos Socket.IO. El receptor debe mantener una sesión conectada; no hay push remoto con la aplicación terminada.
- Persistencia de sesión: AsyncStorage y Zustand.
- Permisos Android declarados: cámara y notificaciones.

## Icono e identidad visual

El recurso compartido es `assets/images/intido-logo.png`. En `app.json` se utiliza como icono general, icono Android e iOS, favicon web e imagen de inicio. El icono Android se configura como icono convencional, sin las capas adaptativas de Expo.

El PNG actual mide 512 × 512 píxeles. Para futuras versiones se recomienda un original cuadrado de 1024 × 1024, sin esquinas redondeadas incorporadas y con fondo opaco para el icono iOS. Si se requieren iconos adaptativos o temáticos Android, preparar capas específicas con márgenes seguros y transparencia donde corresponda.

Los cambios de icono y splash requieren generar un nuevo binario para comprobarlos en el launcher.

## Compilación con EAS

El proyecto ya está vinculado a EAS mediante `extra.eas.projectId` en `app.json`. Conservar el proyecto y las credenciales existentes.

| Configuración | Valor |
| --- | --- |
| Nombre | INTIDO - Marketplace |
| Versión | 1.0.0 |
| Identificador Android | com.yasinromero.intido |
| Perfil | preview |
| Distribución | internal |
| Formato Android | APK |
| API | https://intido-mobile-api.onrender.com |

Antes de compilar:

```bash
npx expo-doctor
npx expo install --check
npx tsc --noEmit
npm run lint
npx eas whoami
```

Revisar los diagnósticos antes de distribuir. El perfil conserva `EAS_NO_FROZEN_LOCKFILE=1` de la configuración utilizada anteriormente; no sustituye la revisión del lockfile. Los errores de TypeScript y lint pueden no impedir que Metro genere un bundle, pero deben revisarse.

```bash
npx eas login
npx eas build --platform android --profile preview
```

Al terminar, descargar e instalar el APK desde el enlace de EAS. Verificar inicio de sesión, catálogo, cámara, publicación, solicitudes, chat y notificaciones con dos cuentas conectadas. Comprobar también el icono en el launcher y el splash en un arranque en frío.

## Despliegue web

```bash
npx expo export --platform web
```

El resultado se genera en `dist/`. Para servirlo con Nginx mediante Docker, configurar `.env` con la URL pública del backend y ejecutar:

```bash
docker compose up --build -d
docker compose logs -f frontend
```

El servicio web escucha en el puerto 8081 del host. La URL de API se incorpora durante el build; reconstruir si cambia. El backend debe permitir el origen web exacto mediante CORS. Docker no genera un APK.

[Documentación del backend](../backend/README.md).
