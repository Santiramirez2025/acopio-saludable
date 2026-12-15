-- 15/12: precios de venta nuevos tras la lista de La Granja del 14/12 (aprobados por Santiago).
-- Cada valor es el precio que se ve en la web; la base se guarda sin el recargo para que
-- precioVenta(base, recargo) dé exactamente ese número. Los cambios pendientes del panel no se tocan.
-- Arriba de $20.000 la web redondea a $500: las almendras quedan en $51.500 y $27.000.
WITH nuevos(codigo, web) AS (VALUES
  ('LG-MIXSEM-500', 3200),
  ('TG-GIRASOL', 7700),
  ('LG-MIXSEM', 6400),
  ('LG-ALMNP', 51500),
  ('LG-ALMNP-500', 27000),
  ('LG-LEVNUTRI-250', 6600),
  ('LG-PREMEZCLA-NUTRIZIO', 10700),
  ('LG-140013', 4800),
  ('LG-140002', 16700),
  ('LG-140001', 9200),
  ('LG-001292', 14400),
  ('LG-980010', 19400),
  ('LG-001202', 10600),
  ('LG-914005', 8100),
  ('LG-914006', 8500),
  ('LG-914011', 7200),
  ('LG-914012', 6000),
  ('LG-914007', 6200),
  ('LG-914002', 15600),
  ('LG-914003', 13100),
  ('LG-914008', 6600),
  ('LG-914004', 7000)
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
