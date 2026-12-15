-- 15/12: almendras Non Pareil 1 kg, quinoa roja 500 g y amapola 250 g bajan al piso de 30% de ganancia
-- para acercarse a la competencia. Mismo cálculo que la migración anterior (base sin recargo).
WITH nuevos(codigo, web) AS (VALUES
  ('LG-ALMNP', 46000),
  ('LG-001292', 12000),
  ('LG-001202', 8500)
), cfg AS (
  SELECT COALESCE((SELECT "recargoPrecioPct" FROM "Setting" WHERE id = 1), 0) AS r
), calc AS (
  SELECT n.codigo, ROUND(n.web / (1 + cfg.r / 100.0), 2) AS base FROM nuevos n, cfg
), upd AS (
  UPDATE "Product" p
  SET "precioPublico" = c.base,
      "margenPct" = ROUND((c.base - p."costo") / c.base * 100, 2)
  FROM calc c
  WHERE p.codigo = c.codigo
  RETURNING p.codigo, p."costo", p."precioPublico"
)
INSERT INTO "PriceHistory" (codigo, "costo", "precioPublico", origen)
SELECT codigo, "costo", "precioPublico", 'manual' FROM upd;

