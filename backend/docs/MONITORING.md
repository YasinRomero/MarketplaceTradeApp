# Observabilidad de INTIDO

## Responsabilidades

| Componente | Responsabilidad |
| --- | --- |
| `src/monitoring/registry.js` | Registro aislado y métricas estándar de Node.js. |
| `http.metrics.js` | Tráfico, latencia, solicitudes activas y abortadas. |
| `database.metrics.js` | Consultas Prisma, errores y conectividad PostgreSQL. |
| `probe.js` | Comprobación compartida de base de datos con límite de espera de 2 s. |
| `socket.metrics.js` | Conexiones autenticadas, rechazos y resultados del chat. |
| `readiness.js` | Vida del proceso y disponibilidad para Docker. |
| `server.js` | Exposición privada de métricas en formato Prometheus. |
| `monitoring/prometheus` | Scraping, almacenamiento y reglas de alerta. |
| `monitoring/grafana` | Fuente de datos y dashboard versionados. |

La API REST usa el puerto 3001 y el mismo proceso Node.js escucha en 9464 para métricas. Prometheus consulta `backend:9464/metrics` cada 15 s y Grafana consulta `http://prometheus:9090`. La base de datos permanece en su red privada. El frontend de VM B no cambia. Las métricas de negocio bajo `/api/metricas` siguen siendo independientes.

## Despliegue

En VM A, desde `backend/`, configura las variables existentes y agrega una contraseña robusta en `GRAFANA_ADMIN_PASSWORD` dentro de `.env`. El usuario inicial es `admin` salvo que configures `GRAFANA_ADMIN_USER`. No subas credenciales al repositorio.

```bash
docker compose config --quiet
docker compose up --build -d --wait
docker compose ps
curl -fsS http://127.0.0.1:3001/api/live
curl -fsS http://127.0.0.1:3001/api/ready
docker compose exec -T backend node -e 'fetch("http://127.0.0.1:9464/metrics").then(async r=>{if(!r.ok)throw Error(r.status);console.log(await r.text())})'
curl -fsS http://127.0.0.1:9090/-/ready
curl -fsS http://127.0.0.1:3000/api/health
```

Desde tu equipo, crea un túnel SSH a VM A:

```bash
ssh -L 3000:127.0.0.1:3000 -L 9090:127.0.0.1:9090 usuario@IP_VM_A
```

Abre http://localhost:3000/d/intido-overview e inicia sesión. El dashboard está en la carpeta INTIDO. Prometheus está en http://localhost:9090/targets y sus alertas en http://localhost:9090/alerts. No abras 9464, 9090 ni 3000 a Internet. Si necesitas acceso remoto permanente, configura un proxy HTTPS autenticado. El cambio de contraseña inicial no modifica una cuenta Grafana ya persistida.

## Disponibilidad

`GET /api/live` responde 200 si la API puede atender HTTP. `GET /api/ready` responde 200 si PostgreSQL acepta una consulta y 503 si falla o excede 2 s. Sustituyen el antiguo `/api/health`. El scraping continúa durante una caída de PostgreSQL, exponiendo `intido_database_up 0`; el indicador `up` de Prometheus distingue una caída del listener. El límite de espera no cancela la consulta de Prisma: las comprobaciones concurrentes comparten la consulta pendiente para evitar acumulación. Las consultas de la sonda también aparecen en las métricas Prisma.

## Métricas y alertas

El dashboard muestra disponibilidad, solicitudes por segundo, errores 5xx, percentil p95 por ruta, memoria, CPU, event loop, consultas Prisma y actividad Socket.IO. Las latencias se almacenan en segundos. Los contadores se reinician al reiniciar Node.js; las tasas se calculan con PromQL. Se utilizan rutas parametrizadas, métodos y códigos HTTP, nunca IDs, URLs completas, tokens, correos, SQL ni contenido de mensajes como etiquetas. Las series HTTP aparecen al recibir tráfico. Las métricas HTTP no incluyen sondas ni tráfico Engine.IO; el chat tiene instrumentación independiente.

Las reglas de Prometheus detectan API o BD indisponibles durante 1 minuto, errores 5xx mayores al 5 % (mínimo 20 peticiones en 5 min) y p95 mayor a 1 s durante 5 min. Son umbrales iniciales ajustables. Las alertas se evalúan y se visualizan; no se instala Alertmanager ni se envían notificaciones externas.

La retención es de 15 días o 2 GB de bloques de Prometheus, lo que ocurra primero; el uso real puede superar ese tamaño debido al WAL. Los volúmenes `prometheus_data` y `grafana_data` conservan el historial y la configuración interna. No ejecutes `docker compose down -v` si necesitas conservar datos.

## Validación

```bash
npm install
npm test
docker compose exec -T prometheus promtool check config /etc/prometheus/prometheus.yml
docker compose exec -T prometheus promtool check rules /etc/prometheus/alerts.yml
curl -fsS http://127.0.0.1:3001/api/productos
```

En una VM de ensayo, detén temporalmente `db` y verifica que `/api/ready` devuelve 503, `/api/live` sigue devolviendo 200 y Prometheus registra `intido_database_up=0`. Reinicia `db` y comprueba la recuperación. No realices esta prueba en producción. Para probar Socket.IO, abre un chat desde la aplicación y comprueba las conexiones y eventos.

## Referencias oficiales

- [prom-client](https://github.com/prometheus/client_js)
- [Instrumentación de Prometheus](https://prometheus.io/docs/practices/instrumentation/)
- [Configuración de Prometheus](https://prometheus.io/docs/prometheus/latest/configuration/configuration/)
- [Reglas de alerta](https://prometheus.io/docs/prometheus/latest/configuration/alerting_rules/)
- [Provisioning de Grafana](https://grafana.com/docs/grafana/latest/administration/provisioning/)
- [Orden de inicio de Docker Compose](https://docs.docker.com/compose/how-tos/startup-order/)
