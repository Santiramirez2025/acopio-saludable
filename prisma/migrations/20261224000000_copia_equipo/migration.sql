-- 24/12 (Santiago: «que Acopio tenga un backup propio… que se vaya guardando en mi Mac»): computadoras autorizadas a
-- bajar la copia. La clave y el código de instalación se guardan solo como hash.
CREATE TABLE IF NOT EXISTS "CopiaEquipo" (
  "id" SERIAL PRIMARY KEY,
  "nombre" TEXT NOT NULL DEFAULT 'Mac',
  "codigoHash" TEXT,
  "codigoVence" TIMESTAMPTZ(6),
  "claveHash" TEXT,
  "creado" TIMESTAMPTZ(6) NOT NULL DEFAULT now(),
  "ultimaCopia" TIMESTAMPTZ(6)
);
CREATE UNIQUE INDEX IF NOT EXISTS "CopiaEquipo_codigoHash_key" ON "CopiaEquipo" ("codigoHash");
CREATE UNIQUE INDEX IF NOT EXISTS "CopiaEquipo_claveHash_key" ON "CopiaEquipo" ("claveHash");
