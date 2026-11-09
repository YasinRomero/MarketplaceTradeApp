-- F-26: Publicaciones creadas por mes, últimos seis meses UTC.
-- Copiar y pegar en el editor SQL de PostgreSQL.
WITH meses AS (
  SELECT generate_series(
    date_trunc('month', NOW() AT TIME ZONE 'UTC') - INTERVAL '5 months',
    date_trunc('month', NOW() AT TIME ZONE 'UTC'),
    INTERVAL '1 month'
  ) AS mes
)
SELECT TO_CHAR(m.mes, 'YYYY-MM') AS periodo,
       COUNT(p.id) AS total
FROM meses m
LEFT JOIN "Producto" p
  ON p."creadoEn" >= m.mes
 AND p."creadoEn" < m.mes + INTERVAL '1 month'
GROUP BY m.mes
ORDER BY m.mes;
