# INTIDO · Kit para sustentación de 13 minutos

## Puntuación y cronómetro
**Los 13 minutos incluyen únicamente el punto 1 (4 pts: documentación + 5 reglas + 27 funcionalidades documentadas) y punto 2 (8 pts: arquitectura, WebSockets, JWT/roles y 2 métricas).** La evaluación técnica oral (8 pts) ocurre aparte y el docente puede preguntar a cualquiera.

| Minutos | Responsable | Evidencia |
|---|---|---|
| 0:00–0:25 | Equipo | De asientos a pantalla proyectada |
| 0:25–1:05 | Yasin | Documento, SMART, ER, diccionario, casos/secuencia, cronograma |
| 1:05–3:15 | Yasin | RN-01 a RN-05: caso normal y especial |
| 3:15–5:15 | Yasin | F-01 a F-10 |
| 5:15–7:35 | Angelo | F-11 a F-24 agrupadas en 10 demostraciones |
| 7:35–8:50 | Angelo | Dos VMs, HTTP X-Request-ID + logs DB |
| 8:50–10:00 | Open | F-25 Socket.IO chat real en dos navegadores |
| 10:00–11:25 | Aylin | JWT válido, 401/403 y roles |
| 11:25–12:30 | Aylin | F-26/F-27: métricas y SQL |
| 12:30–13:00 | Equipo | Reserva/cierre |

## Procedimiento seguro (solo sobre BD vacía, propia de ensayo)

**VM A:** Git clone rama deploy/docker, `bash ops/00-instalar-docker.sh`, volver a conectarse por SSH; `cp backend/.env.example backend/.env`, configurar secretos, `CORS_ORIGINS=http://IP_VM_B:8081`. Luego `bash ops/01-desplegar-backend.sh`. Para preparar casos, una sola vez **exclusivamente en BD desechable** ejecutar `bash ops/02-sembrar-ensayo.sh`. Pide contraseña temporal con mínimo 10 caracteres, y una confirmación manual. Si existen usuarios cuyo correo no comienza por `demo-intido-`, el seed aborta sin tocar esos registros.

**VM B:** Git clone rama deploy/docker, `bash ops/00-instalar-docker.sh`, volver a SSH; `cp frontend/.env.example frontend/.env`, configurar `EXPO_PUBLIC_API_URL=http://IP_VM_A:3001`, ejecutar `bash ops/03-desplegar-frontend.sh`. Recuerda que Expo integra la URL al construir y hay que recompilar si cambia.

**Comprobación:** desde Cloud Shell exportar `API_URL=http://IP_VM_A:3001` y `FRONT_URL=http://IP_VM_B:8081`, ejecutar `bash ops/04-verificar.sh`. En VM A: `cd backend && docker compose exec -T db psql -U intido -d intido < scripts/evidencias.sql` (ajustar usuario/DB si cambian variables). Backend logs: `docker compose logs --tail=100 backend`.

## Cuentas predefinidas (se crean solo al sembrar)

Contraseña: la establece el operador; **no se guarda en GitHub**. Correos: `demo-intido-{admin,ana,luis,carlos,maria,pedro,sofia,valeria,mateo,inicial,bloqueado}@utp.edu.pe`.

- admin: ADMINISTRADOR y métricas.
- ana/luis/carlos: RN-01 CERCANA/NORMAL, RN-02 NORMAL/ALTA.
- maria: FRECUENTE, tres FINALIZADOS; inicial: INICIAL, dos solicitudes pendientes.
- mateo/luis: RN-04 categoría libre vs restringida.
- sofia: RN-05 Electrónica con tres fotos; una imagen debe fallar al crear.
- pedro + valeria: intercambio CHAT ACTIVO con conversación precreada.
- bloqueado: cuenta inactiva para probar bloqueo por autenticación.
- Otros dos intercambios independientes listos para cancelar y confirmar sin afectar CHAT.

**RN-01** CERCANA antes de NORMAL; **RN-02** ALTA con tres pendientes; **RN-03** INICIAL 2 vs FRECUENTE 5 tras tres finalizados; **RN-04** Solo misma categoría; **RN-05** Electrónica mínimo tres fotografías.

## Al oír «adelante»
Abrir proyección sin compilar nada, un integrante conecta HDMI, el cronometrador inicia reloj, Yasin expone al aparecer imagen. Tener previamente abiertas pestañas, dos sesiones de chat, administrador y terminales. No reiniciar ni sembrar durante la exposición. Si falla una evidencia, no simular su funcionamiento; reconocer la limitación o mostrar captura etiquetada como grabación.

## Diferencias que corregir antes de exponer
El DOCX compartido indica **27 funcionalidades, 16 interfaces**, pero los diagramas de casos de uso y secuencia están aún **en borrador**. Revisar el apartado de conclusiones que conserva denominaciones antiguas de RN-04/RN-05. La rúbrica menciona STOMP pero aquí el sistema utiliza Socket.IO; no atribuirle STOMP.

**Esto prepara scripts y estados, no significa que el despliegue y los 27 recorridos se hayan validado en vivo.** Cuentas y casos aún requieren ejecutar el seed y ensayar contra Azure. Las contraseñas de ensayo nunca deben reutilizarse en producción.
