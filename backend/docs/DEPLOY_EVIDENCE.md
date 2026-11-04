# Evidencias verificables para sustentación INTIDO

## Despliegue en dos servidores
- VM A: frontend Expo Web, IP pública/privada y puerto visibles en terminal.
- VM B: backend Express y Socket.IO, IP pública/privada y puerto visibles en terminal.
- Configurar en el servidor frontend `EXPO_PUBLIC_API_URL=http://<IP_VM_BACKEND>:3001` antes de construir/iniciar Expo; en backend configurar `CORS_ORIGINS=http://<IP_VM_FRONTEND>:<PUERTO>`.
- Mostrar `ip -br a` en ambas VMs, `ss -ltnp` y la pestaña Network de navegador para probar que las solicitudes reales apuntan a IP del backend, no localhost ni otra instancia.
- Comparar encabezado `X-Request-ID` de una solicitud del navegador con campo `requestId` en stdout del backend. El navegador no debe llamar directamente a la base de datos.

## Logging (Pino JSON por línea)
La consola de backend registra fecha ISO, `event`, `requestId`, `method`, `route`, `status`, `durationMs`, y `userId` cuando corresponde. Los eventos `jwt.validated`, `role.allowed`, `role.denied`, `socket.auth.ok`, `socket.chat.join`, `socket.chat.sent` y `db.query` distinguen acciones reales, sin exponer JWT, claves ni contenidos privados de chats.

## Guion corto de pruebas
1. Abrir Marketplace y observar GET /api/productos (HTTP y consulta BD).
2. Login de usuario; registrar JWT sin imprimir token; intentar GET /api/usuarios y evidenciar HTTP 403 y `role.denied`.
3. Login administrador; GET /api/usuarios responde 200 y `role.allowed`.
4. Aceptar una solicitud entre dos usuarios y abrir conversación en dos navegadores; mostrar `socket.chat.join`, `socket.chat.sent`, y nuevo registro en `Mensaje` (Prisma/PostgreSQL).
5. Comparar GET /api/metricas/publicaciones y GET /api/metricas/intercambios-finalizados con consultas SQL por mes en PostgreSQL.

## Validación de reglas RN-01..05
Usar `prisma db push` en entorno de prueba antes de ejecutar el backend y respaldar la base si tiene datos; documentar después una migración versionada definitiva. Confirmar en PostgreSQL `prioridad` de SolicitudIntercambio, `nivelDemanda`, `fechaVencimiento`, `destacadoHasta` de Producto y `nivelParticipacion` de Usuario. Probar cada regla en sus dos escenarios; mostrar los campos en tabla SQL o en JSON de API. Evitar alterar registros ajenos durante sustentación.

## Limitaciones
Estos comandos son una guía para VMs que **deben** desplegarse y probarse realmente; el repositorio no demuestra por sí mismo que existan dos servidores activos. No confundir Socket.IO con protocolo STOMP: aquí se usan eventos Socket.IO.
