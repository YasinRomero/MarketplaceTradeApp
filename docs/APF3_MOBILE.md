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

## Datos mínimos de demostración (APF3)

El seed fue reducido específicamente para la rúbrica APF3:

| Elemento | Estado inicial | Para qué sirve |
|---|---|---|
| Ana (`ana@utp.edu.pe`) | Usuaria de Lima Centro | Recibe solicitudes, acepta propuestas y prueba cámara |
| Luis (`luis@utp.edu.pe`) | Usuario de Lima Norte | Envía solicitudes y mensajes |
| Libro universitario de Ana | Disponible | Luis puede solicitarlo y emitir la primera notificación |
| Mochila universitaria de Luis | Disponible | Producto ofrecido por Luis |
| Libro de chat de Ana | Reservado | Producto de un intercambio ya aceptado |
| Cuaderno de chat de Luis | Reservado | Producto ofrecido en el intercambio ya aceptado |
| Solicitud + intercambio + conversación | Aceptada / activo / chat vacío | Permite iniciar mensajes sin configurar otras solicitudes |

Se crean **2 cuentas, 4 productos, 1 solicitud aceptada, 1 intercambio activo y 1 conversación**,
más dos sedes y tres categorías (Libros, Accesorios, Electrónica). No hay productos
ni usuarios antiguos del seed destinado a las reglas RN-01 a RN-05 del otro curso.

### Preparar Neon/PostgreSQL de evaluación

Después de configurar `DATABASE_URL` para una base nueva y aislada:

```bash
cd backend
npm install
npx prisma generate
npx prisma db push
INTIDO_DEMO_SEED=YES INTIDO_DEMO_PASSWORD='Demo1234' node prisma/seed.js
```

La variable de contraseña es **una clave temporal de ejemplo**. Usa una clave
propia para la demostración; no la guardes en Git ni reutilices contraseñas.
El seed es idempotente: no borra registros ni restablece contraseñas, fotografías,
solicitudes o mensajes. Al volver a ejecutarlo, únicamente corrige textos de
las fichas APF3 y catálogos que quedaron mal codificados por una versión antigua
del archivo. Si quieres reiniciar las solicitudes y conversaciones para otra
sustentación, usa una base de demostración aislada; no ejecutes reset sobre datos reales.

### Demostración alineada con la rúbrica

1. **Hardware nativo (25%):** Ana inicia sesión en Expo Go, publica un nuevo
   libro y toma una fotografía con la cámara real del Android. Las imágenes
   del seed son ilustrativas y por sí solas NO evidencian integración de cámara.
2. **Permisos (15%):** verificar aceptación, rechazo y acceso a Ajustes
   tras bloquear el permiso de cámara. Capturar la evidencia en Android.
3. **Notificaciones (15%):** con dos dispositivos conectados, Luis solicita
   el libro disponible de Ana ofreciendo su mochila. Ana recibe el aviso y
   acepta; Luis recibe el aviso de respuesta. Entrar al intercambio ya
   preparado y enviar mensajes reales entre los dos clientes conectados.
   El seed no genera mensajes ni emite notificaciones artificiales.
4. **Errores y logging (20%):** cancelar cámara, rechazar permiso, intentar
   publicar Electrónica con menos de tres fotos y desconectar la API; revisar
   mensajes, solicitudes HTTP y logs del backend.
5. **Integración/UX/documentación (25%):** grabar el flujo cámara -> publicación
   -> solicitud -> aceptación -> chat y capturar evidencias de permisos y errores.

Las notificaciones actuales requieren que el receptor esté conectado; no son
push remotas cuando la aplicación está terminada. Para un aviso dirigido a
otro usuario hacen falta **dos sesiones simultáneas**.

### Fuente de fotografías iniciales

Las cuatro fotografías proceden de [Pexels](https://www.pexels.com/license/).
Su licencia permite utilizarlas gratuitamente en sitios web y aplicaciones;
se almacenan solo las URL, no los archivos en el backend. Fuentes:

- [Libro abierto — Diego Bispo](https://www.pexels.com/photo/open-book-on-table-17135528/)
- [Mochila azul — Matheus Bertelli](https://www.pexels.com/photo/blue-and-brown-backpack-on-the-ground-2905238/)
- [Libro de estudio — Polina Zimmerman](https://www.pexels.com/photo/books-on-the-table-3747281/)
- [Cuaderno — MART PRODUCTION](https://www.pexels.com/photo/a-close-up-shot-of-a-notebook-and-a-pencil-7718850/)

Las fotografías externas dependen de la disponibilidad de Pexels y deben
comprobarse visualmente desde Expo Go antes de la evaluación.

## Preparación móvil (necesaria antes de evaluar)

1. `git switch deploy/mobile`
2. En `frontend/`: `npm install`. **Regenerar y confirmar `package-lock.json` tras instalar** los módulos Expo. Si Expo indica incompatibilidades, ejecutar `npx expo install --fix`; `npx expo install expo-image-picker expo-notifications` selecciona las versiones para el SDK instalado.
3. Configurar `frontend/.env`: `EXPO_PUBLIC_API_URL=https://intido-mobile-api.onrender.com` para el backend Render de APF3. En Android físico **NO usar localhost** (sería el teléfono).
4. Encender backend/PostgreSQL según `backend/README.md`. Comprobar desde el móvil `https://intido-mobile-api.onrender.com/api/health`.
5. `npx expo start --clear` y abrir con Expo Go en Android para probar cámara y **notificaciones locales**. Para un binario propio generar development build con Expo/EAS. El despliegue Docker/Nginx solo sirve web, NO instala una app nativa.
6. Ejecutar localmente `npx tsc --noEmit` y `npm run lint`; estas comprobaciones no sustituyen las pruebas físicas.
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

### Presentación de imágenes en Android

- **Marketplace y tarjetas de inicio:** `CardProduct` usa `contentFit="cover"`, llena el área de imagen y recorta únicamente el excedente.
- **Detalle y visor:** `MediaViewerCard` mantiene `contentFit="contain"` para mostrar la fotografía completa.
- **Vista previa de publicación:** `ProductPreviewCard` solicita explícitamente `imageFit="contain"`.

Si ya habías ejecutado el seed antiguo con textos como `DemostraciÃ³n`,
**no reinicies la base** para arreglar esos textos: actualiza `deploy/mobile` y
vuelve a ejecutar `node prisma/seed.js` con las variables
`INTIDO_DEMO_SEED=YES` e `INTIDO_DEMO_PASSWORD` establecidas. El seed
conserva las contraseñas existentes y solo corrige las cadenas corruptas
en las fichas de demostración que todavía existan.
