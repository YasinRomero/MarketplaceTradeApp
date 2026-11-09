# INTIDO · ENSAYO LOCAL Y SUSTENTACIÓN

## Qué se evidencia

**13 minutos = punto 1 (4 pts) + punto 2 (8 pts)**. El punto 3 (preguntas de evaluación técnica oral, 8 pts) es independiente y el profesor puede preguntarle a cualquier integrante.

- **5 RN (RN-01…RN-05)**: exclusivamente mediante las interfaces, un caso normal y otro especial para cada regla.
- **27 funcionalidades (F-01…F-27)**: mediante las interfaces y cambios visibles en sus estados.
- **Full Stack**: navegador → API Express/Prisma → PostgreSQL, con petición Network y eventos reales `http.request`, `db.query`.
- **WebSockets**: F-25, dos sesiones en navegadores distintos, eventos Socket.IO `chat:join`, `chat:send`, `chat:message`. Es Socket.IO, **no STOMP**.
- **Seguridad**: respuesta de login con JWT de demostración, encabezado Authorization, y respuestas HTTP 401 / 403 / 200 según rol; mostrar `jwt.validated` y `role.denied` en logs.
- **Métricas F-26 y F-27**: gráficas de administración y exclusivamente las consultas SQL del directorio `backend/scripts/` para contrastar las series de seis meses con PostgreSQL.

**No se requiere SQL para RN ni CRUD.** La rúbrica acepta evidencia desde interfaz. En la evaluación oral el docente podría pedir exploración del código y logs, así que hay que conocerlos, aunque esas preguntas no formen parte del cronómetro.

## Ensayo local: preparación una vez, antes de iniciar cronómetro

Prerequisito: Docker Desktop instalado y en ejecución; Git disponible; puertos locales **3001** (API) y **8081** (web) libres.

Desde la raíz del repositorio, en la rama `deploy/docker`:

```bash
git fetch origin
git switch deploy/docker
git pull --ff-only origin deploy/docker
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Editar `backend/.env` con `POSTGRES_PASSWORD` y `JWT_SECRET` únicos de la demo y el origen **exacto** `CORS_ORIGINS=http://localhost:8081`. Establecer `EXPO_PUBLIC_API_URL=http://localhost:3001` en `frontend/.env`.

**Importante:** usar un PostgreSQL Docker nuevo/exclusivo para estos ensayos. No ejecutar el seed en BD compartida. El seed restablece los registros de ensayo y se niega a hacerlo si existen cuentas ajenas a las 11 direcciones de demostración. Si ya registraste cuentas adicionales durante los ensayos, la protección puede detener el seed: no borres datos útiles; utiliza una base de ensayo exclusiva y descartable.

**Terminal 1 — Backend y base**:

```bash
cd backend
docker compose up --build -d
docker compose ps
curl http://localhost:3001/api/health
```

**Terminal 2 — Cuentas y casos de exposición (una vez por reinicio de escenarios):**

```bash
cd backend
docker compose run --rm -e INTIDO_DEMO_SEED=YES backend node prisma/seed.js
```

La contraseña descartable por defecto es `Demo1234`. El seed se ejecuta ANTES de la exposición y no se vuelve a ejecutar durante los 13 minutos. El seed imprime los IDs de los productos y del chat; anótalos en los enlaces previos al ensayo. RN-01 a RN-05 quedan **a uno o pocos clics** de activar la regla; no deben pre-ejecutarse en la exposición.

**Terminal 3 — Frontend:**

```bash
cd frontend
docker compose up --build -d
docker compose ps
```

Abrir `http://localhost:8081`. Si el frontend muestra errores de conexión, comprobar que la compilación recibió `http://localhost:3001` (no usar nombres de servicio Docker como URL del navegador). Si cambias `EXPO_PUBLIC_API_URL`, recompila la imagen.

**Terminal 4 — Logs de evidencia (preparar antes de iniciar cronómetro):**

```bash
cd backend
docker compose logs -f --tail=40 backend
```

Para abrir PostgreSQL dentro del contenedor, desde `backend/`:

```bash
docker compose exec db sh -c 'exec psql -U "$POSTGRES_USER" -d "$POSTGRES_DB"'
```

Luego copiar/pegar **una** consulta completa de:
- [Métrica F-26 · publicaciones](../backend/scripts/01-metrica-publicaciones.sql)
- [Métrica F-27 · intercambios finalizados](../backend/scripts/02-metrica-intercambios.sql)

Ambas presentan **los últimos 6 meses incluyendo meses con total 0**, y sus columnas `periodo` / `total` corresponden a las series mostradas en pantalla.

## Casos preconfigurados en el seed

Correo = `nombre@utp.edu.pe`; contraseña en todas las cuentas = `Demo1234` salvo que se cambie `INTIDO_DEMO_PASSWORD`.

| RN | Dónde entrar | Acción mínima que demuestra la regla |
|---|---|---|
| RN | Estado antes de iniciar | Acción durante la exposición | Resultado visible |
|---|---|---|---|
| **RN-01 · Sede cercana** | Carlos tiene el libro RN01 y una propuesta NORMAL de Luis; Ana tiene el cuaderno listo | Ana ofrece su cuaderno por el libro; Carlos actualiza Recibidas → Pendientes y busca RN01 | La nueva solicitud figura primero con **SEDE CERCANA** |
| **RN-02 · Demanda** | Calculadora de Carlos con **2 solicitudes pendientes**, demanda NORMAL. Sofía tiene preparada su mochila | Sofía ofrece su mochila por la calculadora; actualizar Marketplace | El producto pasa a **Alta demanda** al completar 3 pendientes; **no aceptar** la propuesta |
| **RN-03 · Cupo** | Elena tiene **1 de 2 pendientes**, dos productos propios y un segundo destino disponible. María tiene **2 de 5** | Elena propone su segunda oferta → pasa a **2/2**; abrir un tercer destino → botón bloqueado. Mostrar María **2/5** como caso permitido | El intento adicional se impide cuando se alcanza el cupo; el frecuente conserva mayor límite |
| **RN-04 · Misma categoría** | Luis tiene un libro RN04 **sin restricción**; Mateo tiene libro y mochila disponibles | Mateo abre la propuesta y ve ambas opciones; Luis edita su libro, activa **Solo misma categoría** y guarda; Mateo recarga | Ahora **solo el libro** de Mateo puede ofrecerse; la mochila deja de aparecer |
| **RN-05 · Fotos Electrónica** | Sofía tiene los audífonos RN05 con **3 URL de imágenes** | Editar los audífonos, quitar dos imágenes e intentar guardar; luego volver a agregar las dos URL y guardar | Error «faltan 2 fotografías» con 1 imagen; guardado permitido con 3 imágenes |

**Mantener separados** el chat activo `pedro` + `valeria` de los intercambios precargados para cancelar/confirmar. Para repetir un ensayo con los mismos estados iniciales, vuelve a ejecutar el seed **solamente en la BD descartable de ensayo**; no lo ejecutes durante la presentación.

## 27 funcionalidades (todas desde interfaz)

| Responsable | IDs | Evidencia |
|---|---|---|
| Yasin | F-01…F-10 | Registro, login, perfil lectura/cambio/salida, alta/búsqueda/edición/ocultamiento de publicación, propuesta |
| Angelo | F-11…F-24 | Consulta y gestión de solicitudes, cancelación/finalización, CRUD lógico de categorías, sedes y administración de usuarios |
| Open | F-25 | Mensajería privada en tiempo real |
| Aylin | F-26…F-27 | Dos métricas de serie temporal |

La exposición debe pasar por las **27**, aunque varias se agrupen en una sola pantalla; la rúbrica establece mostrar el 100%.

## Tiempos de ensayo
| Tramo | Responsable | Evidencia |
|---|---|---|
| 00:00–00:20 | Equipo | Del asiento a pantalla proyectada |
| 00:20–00:50 | Yasin | Documentación (SMART, ER, casos/secuencia, cronograma) |
| 00:50–02:45 | Yasin | Cinco RN mediante interfaces |
| 02:45–04:05 | Yasin | F-01 a F-10 |
| 04:05–05:35 | Angelo | F-11 a F-24 |
| 05:35–07:30 | Angelo | Full Stack: dos VMs EN AZURE, HTTP/logs/BD |
| 07:30–09:00 | Open | Chat en dos sesiones |
| 09:00–10:55 | Aylin | JWT y roles |
| 10:55–12:35 | Aylin | Gráficas + SQL mensual |
| 12:35–13:00 | Equipo | Reserva |

Durante el ensayo local, la pantalla y la API están en la misma computadora, así que **no afirmar que se demuestran dos servidores independientes** hasta usar Azure.

## El día de clase
Con VM A + VM B desplegadas y datos sembrados antes: tener abiertas páginas del frontend, DevTools Network, dos sesiones de chat, ventanas/terminales de logs y cliente de SQL; iniciarlo todo antes del cronómetro. Desde «adelante», el equipo se levanta, conecta pantalla, abre la pestaña inicial y expone. **No compilar, instalar ni sembrar en los 13 minutos.**

Pendiente en la monografía adjunta: diagramas de casos de uso y secuencia marcados como «en borrador». Rectificar también menciones antiguas de RN-04/RN-05 en conclusiones.
