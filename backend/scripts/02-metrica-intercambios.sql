-- F-27: Intercambios finalizados por mes, últimos seis meses UTC.
-- Copiar y pegar en el editor SQL de PostgreSQL.
WITH meses AS (
  SELECT generate_series(
    date_trunc('month', NOW() AT TIME ZONE 'UTC') - INTERVAL '5 months',
    date_trunc('month', NOW() AT TIME ZONE 'UTC'),
    INTERVAL '1 month'
  ) AS mes
)
SELECT TO_CHAR(m.mes, 'YYYY-MM') AS periodo,
       COUNT(i.id) AS total
FROM meses m
LEFT JOIN "Intercambio" i
  ON i."finalizadoEn" >= m.mes
 AND i."finalizadoEn" < m.mes + INTERVAL '1 month'
 AND i."estado" = 'FINALIZADO'
GROUP BY m.mes
ORDER BY m.mes;
