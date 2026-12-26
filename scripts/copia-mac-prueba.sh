#!/bin/bash
# Prueba public/copia-mac.sh de punta a punta en una Mac (Llavero y launchd reales), contra un servidor de mentira.
# OJO: instala y desinstala la copia en el usuario actual. Es para GitHub Actions, no para la Mac de Santiago.
set -u
[ "${CI:-}" = "true" ] || { echo "Solo en CI"; exit 1; }
export ACOPIO_URL=http://127.0.0.1:3999 ACOPIO_SIN_ABRIR=1 ACOPIO_ESPERA=1 MODO=/tmp/modo
C=0123456789abcdef0123456789abcdef
D="$HOME/Acopio copia"; CASA="$HOME/Library/Application Support/AcopioCopia"; E=com.acopiosaludable.copia
P="$D/Acopio sin internet.html"
bien() { echo "✓ $1"; }
mal() { echo "✗ $1"; cat "$CASA/registro.txt" 2>/dev/null; exit 1; }
espera() { local i; for i in $(seq 1 60); do eval "$1" && return 0; sleep 1; done; return 1; }

echo ok >$MODO
npx tsx scripts/copia-mac-servidor.ts >/tmp/servidor.log 2>&1 &
espera 'grep -q listo /tmp/servidor.log' || mal "servidor"
/bin/bash --version | head -1; sw_vers -productVersion

instalar() { curl -fsSL --retry 10 --retry-all-errors --retry-delay 1 $ACOPIO_URL/copia-mac.sh | bash -s -- "$1"; }
instalar $C || mal "instalación"
[ -s "$P" ] && [ -s "$D/Acopio.xlsx" ] && [ -s "$D/datos.json" ] && bien "instala con el comando del panel, aunque el primer pedido dé 403" || mal "faltan archivos"
grep -q "Cliente inventado 1" "$P" || mal "contenido"
[ "$(stat -f %Lp "$D")" = 700 ] && [ "$(stat -f %Lp "$P")" = 600 ] && bien "solo la lee su usuario" || mal "permisos"
[ -L "$HOME/Desktop/Acopio sin internet.html" ] && bien "acceso en el escritorio" || echo "· sin acceso en el escritorio (macOS no dio permiso)"
plutil -lint "$HOME/Library/LaunchAgents/$E.plist" || mal "plist"
launchctl print "gui/$(id -u)/$E" >/dev/null && bien "programada en launchd" || mal "launchd"
! grep -rq "copia_a1" "$CASA" "$D" "$HOME/Library/LaunchAgents" && bien "la clave no está en ningún archivo" || mal "clave en disco"

sleep 3
touch -t 202601010000 "$CASA/ultima-ok"; echo frenado >$MODO
launchctl kickstart "gui/$(id -u)/$E" || mal "kickstart"
espera 'grep -q "Cliente inventado 2" "$P"' && bien "launchd la renueva solo, con la clave del Llavero y reintentando los 403" || mal "launchd no renovó"
espera '[ ! -d "$CASA/en-curso" ]' || mal "cerrojo"

A=$(shasum "$P"); echo cortada >$MODO
bash "$CASA/copiar.sh" --ya && mal "aceptó una copia cortada"
[ "$A" = "$(shasum "$P")" ] && bien "una descarga cortada no pisa la copia buena" || mal "pisó la buena"
echo quitada >$MODO; bash "$CASA/copiar.sh" --ya && mal "siguió sin permiso"
[ "$A" = "$(shasum "$P")" ] && bien "si se la quita del panel, para y deja lo guardado" || mal "tocó lo guardado"
touch -t 202501020000 "$D/Copias anteriores/acopio-2025-01-02.tar.gz" "$D/Copias anteriores/acopio-2025-01-01.tar.gz"
touch -t "$(date -v-60d +%Y%m%d0000)" "$D/Copias anteriores/acopio-2026-10-01.tar.gz" "$D/Copias anteriores/acopio-2026-10-02.tar.gz"
echo ok >$MODO; bash "$CASA/copiar.sh" --ya || mal "copia a mano"
ls "$D/Copias anteriores"
[ "$(ls "$D/Copias anteriores" | wc -l | tr -d ' ')" = 2 ] && bien "guarda 30 días y la primera de cada mes" || mal "limpieza"
[ -z "$(ls -d "$D"/.nueva.* 2>/dev/null)" ] && bien "no deja restos" || mal "restos"

instalar $C && mal "reusó el código"; bien "el código sirve una sola vez"
instalar "x;id" && mal "aceptó un código raro"
instalar quitar
launchctl print "gui/$(id -u)/$E" >/dev/null 2>&1 && mal "sigue programada"
security find-generic-password -s acopio-copia >/dev/null 2>&1 && mal "sigue la clave"
[ -s "$P" ] && bien "se desinstala y conserva las copias" || mal "borró copias"
