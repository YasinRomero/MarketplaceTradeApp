# APF3 — INTIDO Mobile (rama `deploy/mobile`)

Este avance complementa el despliegue web existente sin modificar `deploy/docker`. La rúbrica APF3 evalúa cámara/sensores (25%), permisos (15%), notificaciones (15%), errores y rendimiento (20%) e integración/UX/documentación (25%).

## Implementación y alcance

| Criterio | Evidencia en código | Cómo demostrarlo |
|---|---|---|
| Cámara nativa | `frontend/src/components/common/ProductInformationCard.tsx`, `frontend/src/lib/image-upload.ts` | En Android/iOS: Publicar → Tomar fotografía → confirmar → comprobar vista previa/guardado |
| Permisos | `ImagePicker.getCameraPermissionsAsync`, `requestCameraPermissionsAsync`; `app.json` | Probar primera autorización, rechazo y bloqueo permanente con acceso a Ajustes |
| Notificaciones locales | `MarketplaceNotificationBridge.tsx`, `marketplace-notifications.ts`, eventos Socket.IO autenticados | Mantener abierta la app del receptor; con otro usuario crear propuesta, aceptar o enviar mensaje; observar notificación del SO |
| Errores y logging | `frontend/src/lib/logger.ts`, `frontend/src/lib/api.ts`, `backend/src/middlewares/error.middleware.js`; timeout del chat | Desconectar API, rechazar permiso, enviar datos inválidos y verificar mensajes/logs |
| Integración/documentación | Esta guía, código de frontend/backend y pruebas en dispositivo | Mostrar flujo de publicación e intercambio completo |

## Preparación móvil (necesaria antes de evaluar)

1. `git switch deploy/mobile`
2. En `frontend/`: `npm install`. **Regenerar y confirmar `package-lock.json` tras instalar** los módulos Expo. Si Expo indica incompatibilidades, ejecutar `npx expo install --fix`; `npx expo install expo-image-picker expo-notifications` selecciona las versiones para el SDK instalado.
3. Configurar `frontend/.env`: `EXPO_PUBLIC_API_URL=http://IP_LAN_DEL_BACKEND:3001`. En Android físico **NO usar localhost** (sería el teléfono). Ajustar CORS en backend al origen web si corresponde.
4. Encender backend/PostgreSQL según `backend/README.md`. Comprobar desde el móvil `http://IP_LAN_DEL_BACKEND:3001/api/health`.
5. `npx expo start --clear` y abrir con Expo Go en Android para probar cámara y **notificaciones locales**. Para un binario propio generar development build con Expo/EAS. El despliegue Docker/Nginx solo sirve web, NO instala una app nativa.
6. Consultar el workflow `.github/workflows/mobile-apf3.yml` para ver las comprobaciones de TypeScript, ESLint y sintaxis; este workflow no sustituye las pruebas físicas.
7. Usar dos usuarios válidos de prueba. El receptor debe estar autenticado con la app abierta y tener permisos de notificaciones concedidos.

## Límites importantes de la entrega

- **No hay push remoto**: las notificaciones locales se crean a partir de Socket.IO mientras la app está abierta/conectada. Si la app está terminada, desconectada o sin señal, no hay garantía de aviso; para notificar en esos casos se requieren tokens push, persistencia y envío remoto.
- La rama no incluye APK firmado ni vídeos de una ejecución real. Deben obtenerse en Android/iOS para acreditar funcionamiento y estabilidad ante el docente.
- El permiso de cámara solo se solicita al utilizarla. Si se deniega, hay mensaje y opción de abrir Ajustes cuando no puede solicitarse de nuevo.
- `expo-image-picker` abre la cámara del sistema; no requiere construir una interfaz `CameraView` personalizada.
- Los eventos Socket.IO usan habitaciones `user:<id>` asignadas por el servidor **después de validar JWT**, no suscripciones arbitrarias elegidas por el cliente.
- Para probar notificaciones en primer plano, la app receptora debe seguir en ejecución; abrir un segundo dispositivo o emulador con otra cuenta.

## Matriz de pruebas manuales por capturar

| ID | Escenario | Resultado esperado |
|---|---|---|
| APF3-01 | Cámara concedida; fotografía y publicación | Archivo guardado y producto visible |
| APF3-02 | Cámara denegada; reintento | Sin cierre inesperado; mensaje claro |
| APF3-03 | Cámara bloqueada permanentemente | Acción de abrir Ajustes |
| APF3-04 | Cámara cancelada sin foto | El formulario permanece intacto |
| APF3-05 | Foto de más de 5 MB / error de servidor | Mensaje de error; no se guarda URL inválida |
| APF3-06 | Notificaciones concedidas; propuesta desde otra cuenta | Notificación local para el dueño conectado |
| APF3-07 | Notificaciones denegadas | App sigue operativa, aviso no aparece, evento se registra |
| APF3-08 | Propuesta aceptada o rechazada | Notificación para el solicitante conectado |
| APF3-09 | Nuevo mensaje en chat | Aviso a la otra persona conectada |
| APF3-10 | Backend apagado al enviar chat | Mensaje de conexión o timeout sin envío duplicado automático |
| APF3-11 | Formularios incompletos / token inválido | Validación, HTTP 4xx y logging sin exponer secretos |
| APF3-12 | Navegación web (regresión) | Mantiene el flujo original sin exigir permisos móviles |

### Evidencias de la sustentación

Adjuntar capturas o vídeo **reales** de los casos anteriores, versión de Android, permisos del sistema, estado de la app, logs cliente/servidor, y resultado de `npx tsc --noEmit` y `npm run lint`. Conservar las incidencias detectadas, no reemplazarlas por resultados inventados.
