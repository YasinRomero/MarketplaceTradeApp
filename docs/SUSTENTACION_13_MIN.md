# INTIDO · Sustentación versión AULA (actualizada)
**Los 13 minutos son SOLO punto 1 (4 puntos) + punto 2 (8 puntos), NO el punto 3 oral (8 puntos).** El profesor puede evaluar oralmente a cualquier integrante después del cronómetro.

**Punto 2 es la prioridad**. Las dos VMs y las cuentas deben estar disponibles mucho antes de entrar al aula: **no ejecutar scripts, instalar, compilar ni sembrar durante la exposición**. Los scripts `ops/*.sh` son exclusivamente preparación previa, y no hace falta llevarlos físicamente si todo está funcionando.

## Minutaje (desde «adelante»)
| Tiempo | Responsable | Evidencia |
|---|---|---|
| 00:00–00:20 | Equipo | Del asiento al navegador/proyector |
| 00:20–00:50 | Yasin | SMART, ER, diccionario, casos, secuencia, cronograma |
| 00:50–02:45 | Yasin | Las 5 RN, 2 resultados por regla (presembrados) |
| 02:45–04:05 | Yasin | F-01 a F-10 |
| 04:05–05:35 | Angelo | F-11 a F-24, agrupadas en 10 recorridos |
| 05:35–07:30 | Angelo | 2 VMs, petición HTTP, X-Request-ID y logs SQL |
| 07:30–09:00 | Open | F-25 chat Socket.IO con 2 cuentas simultáneas |
| 09:00–10:55 | Aylin | JWT visible en DevTools, Request Authorization Bearer, 401, 403, 200 |
| 10:55–12:35 | Aylin | F-26/27, gráficas mensuales y consulta SQL |
| 12:35–13:00 | Equipo | Reserva y cierre |

## Cuentas de la BD desechable de ensayo
`d-admin`, `d-ana`, `d-luis`, `d-carlos`, `d-maria`, `d-pedro`, `d-valeria`, `d-mateo`, `d-sofia`, `d-inicial`, `d-bloqueado`. Todos los correos llevan `@utp.edu.pe`. Contraseña descartable definida para la demo: `Intido2026!`. Solo existen tras ejecutar `ops/02-sembrar-ensayo.sh` en la BD exclusiva del ensayo.

**Ojo:** token JWT y contraseña se pueden proyectar en esta sustentación con cuentas descartables. En DevTools Network del login, mostrar el token en Response. En una llamada protegida, mostrar encabezado `Authorization: Bearer ...`. Realizar 401 sin token, 403 usuario sin permiso y 200 administrador, acompañados de logs `jwt.validated`, `role.denied`, `role.allowed`.

## Cinco RN
- RN01: Carlos recibe solicitudes de Luis NORMAL y Ana CERCANA; aparece antes CERCANA.
- RN02: 2 solicitudes PENDIENTE = NORMAL y 3 = ALTA.
- RN03: Elena INICIAL 2/2 bloqueada; María FRECUENTE 2/5 con tres intercambios finalizados.
- RN04: publicación solo misma categoría restringe mochila y permite libro.
- RN05: Electrónica necesita 3 fotos; fallar 1 foto y mostrar caso válido con 3.

## Rutas preparadas (reemplazar IP e IDs antes del aula)
- Frontend: `http://IP_VM_B:8081`
- Salud: `http://IP_VM_A:3001/api/health`
- Métricas: `http://IP_VM_B:8081/admin/metrics`
- Chat: `http://IP_VM_B:8081/chat?type=solicitud&id=ID_CHAT`
- Marketplace: `http://IP_VM_B:8081/marketplace`
- Backend logs: Azure Portal → VM A → Cloud Shell SSH; terminal preparada, sin digitar comandos durante los 13 minutos.

## Puntos pendientes que no deben confundirse con preparación
Se han confirmado **archivos en GitHub**, NO servidores Azure activos ni cuentas creadas allí. Hay que iniciar las dos VMs, poblar BD, ensayar y verificar la emisión/recepción del chat y los 27 recorridos.

El documento menciona casos de uso y diagramas de secuencia «En borrador» y tiene algunas conclusiones con denominaciones antiguas de RN-04/RN-05: corregir antes de la entrega. El sistema utiliza **Socket.IO**, no STOMP aunque este último aparezca en el listado de preguntas de la rúbrica.
