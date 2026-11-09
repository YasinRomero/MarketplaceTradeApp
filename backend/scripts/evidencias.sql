\pset pager off
\echo '=== CUENTAS DEMO ==='
SELECT correo,rol,"estaActivo","nivelParticipacion" FROM "Usuario" WHERE correo LIKE 'demo-intido-%' ORDER BY correo;
\echo '=== RN01 prioridad CERCANA antes de NORMAL ==='
SELECT s.id, s.prioridad,u.nombres,s."creadoEn" FROM "SolicitudIntercambio" s JOIN "Usuario" u ON s."usuarioSolicitanteId"=u.id JOIN "Producto" p ON p.id=s."productoSolicitadoId" WHERE p.titulo='[ENSAYO] RN01 Libro de lógica' ORDER BY s.prioridad ASC, s."creadoEn" DESC;
\echo '=== RN02 demanda ==='
SELECT p.titulo,p."nivelDemanda",COUNT(s.id) FILTER (WHERE s.estado='PENDIENTE') AS pendientes FROM "Producto" p LEFT JOIN "SolicitudIntercambio" s ON s."productoSolicitadoId"=p.id WHERE p.titulo LIKE '[ENSAYO] RN02%' GROUP BY p.id ORDER BY p.titulo;
\echo '=== RN03 niveles ==='
SELECT u.correo,u."nivelParticipacion",COUNT(DISTINCT s.id) FILTER (WHERE s.estado='PENDIENTE') AS pendientes,(SELECT COUNT(*) FROM "Intercambio" i WHERE i.estado='FINALIZADO' AND (i."solicitanteId"=u.id OR i."propietarioId"=u.id)) AS finalizados FROM "Usuario" u LEFT JOIN "SolicitudIntercambio" s ON s."usuarioSolicitanteId"=u.id WHERE u.correo IN ('demo-intido-inicial@utp.edu.pe','demo-intido-maria@utp.edu.pe') GROUP BY u.id ORDER BY u.correo;
\echo '=== RN04 categorias ==='
SELECT p.titulo,c.nombre AS categoria,p."soloMismaCategoria" FROM "Producto" p JOIN "Categoria" c ON c.id=p."categoriaId" WHERE p.titulo LIKE '[ENSAYO] RN04%' ORDER BY p.titulo;
\echo '=== RN05 fotos ==='
SELECT p.titulo,c.nombre AS categoria,COUNT(i.id) AS imagenes FROM "Producto" p JOIN "Categoria" c ON c.id=p."categoriaId" LEFT JOIN "ProductoImagen" i ON i."productoId"=p.id WHERE p.titulo LIKE '[ENSAYO] RN05%' GROUP BY p.id,c.nombre ORDER BY p.titulo;
\echo '=== CHAT ==='
SELECT i.id AS intercambio,i.estado,c.id AS conversacion,COUNT(m.id) AS mensajes FROM "Intercambio" i JOIN "Conversacion" c ON c."intercambioId"=i.id LEFT JOIN "Mensaje" m ON m."conversacionId"=c.id JOIN "SolicitudIntercambio" s ON s.id=i."solicitudIntercambioId" JOIN "Producto" p ON p.id=s."productoSolicitadoId" WHERE p.titulo='[ENSAYO] CHAT Libro reservado' GROUP BY i.id,c.id;
\echo '=== METRICA F26 publicaciones por mes ==='
SELECT to_char(date_trunc('month',"creadoEn" AT TIME ZONE 'UTC'),'YYYY-MM') AS periodo,COUNT(*) AS publicaciones FROM "Producto" GROUP BY 1 ORDER BY 1;
\echo '=== METRICA F27 finalizados por mes ==='
SELECT to_char(date_trunc('month',"finalizadoEn" AT TIME ZONE 'UTC'),'YYYY-MM') AS periodo,COUNT(*) AS finalizados FROM "Intercambio" WHERE estado='FINALIZADO' GROUP BY 1 ORDER BY 1;
