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

## Actualizar cuentas ya creadas sin borrar los escenarios

Si el ensayo ya tiene productos, solicitudes, intercambios y mensajes, **NO vuelvas a ejecutar el seed** solo para cambiar las credenciales. Primero descarga esta rama y ejecuta, desde `backend/`:

```bash
docker compose build backend
docker compose run --rm -e INTIDO_DEMO_MIGRATE=YES backend node prisma/migrate-presentation-accounts.js
```

Esto cambia las cuentas del formato `d-ana@utp.edu.pe` a `ana@utp.edu.pe` (y los demás nombres) y establece la contraseña temporal `Demo1234` conservando los IDs y vínculos. La base debe ser la del ensayo. Si aparece un conflicto de correos, no elimines registros: revísalo primero.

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

**Importante:** usar un PostgreSQL Docker nuevo/exclusivo para estos ensayos. No ejecutar el seed en BD compartida. El seed restablece los registros de ensayo y se niega a hacerlo si existen cuentas ajenas a las 11 direcciones del ensayo (con y sin `d-`). Si anteriormente se ejecutó el seed básico `prisma/seed.js` y existen `ana@utp.edu.pe`, `admin@utp.edu.pe` u otras cuentas ajenas, la protección detendrá la carga: no borres tus datos; usa un entorno de BD de ensayo independiente.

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
docker compose run --rm -e INTIDO_DEMO_SEED=YES backend node prisma/seed-presentation.js
```

La contraseña descartable por defecto es `Demo1234`. El seed imprime los IDs de los productos y del chat; anótalos en los enlaces previos al ensayo.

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
| RN-01 Prioridad | `carlos`, Solicitudes → Recibidas | Comparar propuestas CERCANA (Ana) y NORMAL (Luis) del libro de lógica, presentando primero la CERCANA |
| RN-02 Demanda | Marketplace (público) | Comparar calculadora ALTA (3 pendientes) con manual NORMAL (2 pendientes) |
| RN-03 Nivel | `inicial` vs `maria`, Perfil/Proponer | INICIAL 2/2 (bloquea propuesta); FRECUENTE 2/5 (permite crear una tercera) |
| RN-04 Misma categoría | `mateo`, producto RN04 Libro solo misma categoría | La mochila no figura como oferta válida, el libro sí; comparar con libro sin restricción |
| RN-05 Electrónica | `sofia`, Publicar producto | Intentar Electrónica con 1 foto → mensaje de 2 faltantes; comparar con publicación válida de 3 fotos |

**Mantener separados** el chat activo `pedro` + `valeria` de los intercambios precargados para cancelar/confirmar. Si se modifica el estado de un caso durante un ensayo, se requiere resembrar **solo la BD de ensayo** para regresar al inicio.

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
