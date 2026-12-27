#!/bin/bash
# Copia de Acopio en la Mac. Se instala desde el panel (Más → Copia en la Mac), que da el comando con un código de un
# solo uso. Deja en ~/Acopio copia una página que se abre sin internet, una planilla y los datos completos, y las
# renueva sola 4 veces por día. La clave de esta Mac queda en el Llavero: solo sirve para bajar la copia.
#   Sacarla: el mismo comando con «quitar» en lugar del código (las copias ya guardadas quedan).
# Pensado para el bash 3.2 que trae macOS.

principal() {
  set -u
  umask 077
  local url="${ACOPIO_URL:-https://www.acopiosaludable.com}"
  local etiqueta="com.acopiosaludable.copia"
  local casa="$HOME/Library/Application Support/AcopioCopia"
  local agente="$HOME/Library/LaunchAgents/$etiqueta.plist"
  local destino="$HOME/Acopio copia"
  local acceso="$HOME/Desktop/Acopio sin internet.html"
  local codigo="${1:-}"

  if [ "$(uname)" != "Darwin" ]; then echo "Esto se instala en una Mac."; return 1; fi

  if [ "$codigo" = "quitar" ]; then
    launchctl bootout "gui/$(id -u)/$etiqueta" 2>/dev/null
    security delete-generic-password -a acopio -s acopio-copia >/dev/null 2>&1
    rm -f "$agente" "$casa/copiar.sh" "$casa/url"
    [ -L "$acceso" ] && rm -f "$acceso"
    echo "Listo: la copia automática quedó apagada. Lo ya guardado sigue en la carpeta «Acopio copia»."
    return 0
  fi
  case "$codigo" in
    *[!0-9a-f]* | "") echo "Falta el código. Copiá el comando desde el panel: Más → Copia en la Mac."; return 1 ;;
  esac

  echo "Instalando la copia de Acopio…"
  mkdir -p "$casa" "$destino" "$HOME/Library/LaunchAgents" || return 1
  chmod 700 "$casa" "$destino"

  # 1. El código se cambia por la clave de esta Mac.
  local respuesta estado clave="" i=0
  while [ $i -lt 12 ]; do
    respuesta="$(curl -sS --connect-timeout 20 --max-time 60 -w '\n%{http_code}' --data-urlencode "codigo=$codigo" --data-urlencode "equipo=$(scutil --get ComputerName 2>/dev/null || echo Mac)" "$url/api/copia/vincular" 2>/dev/null)"
    estado="${respuesta##*$'\n'}"
    case "$estado" in
      200) clave="${respuesta%%$'\n'*}"; break ;;
      410) echo "El código venció o ya se usó. Volvé a tocar «Copiar instalación» en el panel."; return 1 ;;
    esac
    i=$((i + 1))
    sleep 5
  done
  case "$clave" in
    copia_*) ;;
    *) echo "No pude conectarme con Acopio. Fijate si hay internet y probá de nuevo."; return 1 ;;
  esac

  # 2. La clave va al Llavero (por la entrada estándar, así no aparece en la lista de procesos).
  printf 'add-generic-password -U -a acopio -s acopio-copia -w %s\n' "$clave" | security -i >/dev/null 2>&1
  if [ "$(security find-generic-password -a acopio -s acopio-copia -w 2>/dev/null)" != "$clave" ]; then
    echo "No pude guardar la clave en el Llavero de la Mac."
    return 1
  fi
  printf '%s\n' "$url" >"$casa/url"

  # 3. El programa que hace cada copia.
  cat >"$casa/copiar.sh" <<'COPIAR'
#!/bin/bash
# Baja la copia de Acopio y reemplaza la anterior solo si llegó entera. Lo corre macOS solo (launchd).
set -u
umask 077
casa="$HOME/Library/Application Support/AcopioCopia"
destino="$HOME/Acopio copia"
viejas="$destino/Copias anteriores"
registro="$casa/registro.txt"
ok="$casa/ultima-ok"
pagina="Acopio sin internet.html"
url="$(cat "$casa/url")"
nueva=""

anotar() { printf '%s %s\n' "$(date '+%Y-%m-%d %H:%M:%S')" "$1" >>"$registro"; tail -n 300 "$registro" >"$registro.t" && mv -f "$registro.t" "$registro"; }
salir() { [ -n "$nueva" ] && rm -rf "$nueva"; rmdir "$casa/en-curso" 2>/dev/null; exit "$1"; }
fallo() {
  anotar "NO SE COPIÓ: $1"
  # Un corte de un rato no molesta; si hace más de 2 días que no se renueva, avisa.
  if [ -f "$ok" ] && [ -n "$(find "$ok" -mmin +2880)" ]; then
    osascript -e 'display notification "Hace más de 2 días que no se renueva. Abrí el panel, en Copia en la Mac." with title "Copia de Acopio"' >/dev/null 2>&1
  fi
  echo "$1" >&2
  salir 1
}

mkdir -p "$viejas"
# Una copia a la vez; si la Mac se apagó en el medio, el cerrojo viejo se descarta.
[ -d "$casa/en-curso" ] && [ -n "$(find "$casa/en-curso" -maxdepth 0 -mmin +60)" ] && rmdir "$casa/en-curso"
mkdir "$casa/en-curso" 2>/dev/null || exit 0
trap 'salir 1' INT TERM HUP
if [ "${1:-}" != "--ya" ] && [ -f "$ok" ] && [ -z "$(find "$ok" -mmin +60)" ]; then salir 0; fi

clave="$(security find-generic-password -a acopio -s acopio-copia -w 2>/dev/null)" || fallo "No está la clave en el Llavero. Instalala de nuevo desde el panel."
nueva="$(mktemp -d "$destino/.nueva.XXXXXX")" || fallo "No hay lugar en el disco."

# Hasta 12 intentos: al despertar, la Mac tarda en tener internet, y a veces Vercel frena el primer pedido.
estado=""
i=0
while [ $i -lt 12 ]; do
  estado="$(printf 'header = "Authorization: Bearer %s"\n' "$clave" | curl -sS -K - --connect-timeout 20 --max-time 900 -o "$nueva/copia.tar.gz" -w '%{http_code}' "$url/api/admin/copia" 2>/dev/null)" || estado="corte"
  [ "$estado" = "200" ] && break
  [ "$estado" = "401" ] && fallo "Esta Mac ya no está autorizada. Instalala de nuevo desde el panel."
  i=$((i + 1))
  [ $i -lt 12 ] && sleep "${ACOPIO_ESPERA:-10}"
done
[ "$estado" = "200" ] || fallo "No hubo conexión con Acopio (respuesta: $estado). La copia anterior sigue intacta."

mkdir "$nueva/x"
tar -xzf "$nueva/copia.tar.gz" -C "$nueva/x" "$pagina" "Acopio.xlsx" "datos.json" 2>/dev/null || fallo "La copia llegó cortada. La anterior sigue intacta."
tail -c 60 "$nueva/x/$pagina" | grep -q "fin de la copia" || fallo "La página llegó cortada. La copia anterior sigue intacta."
[ "$(tail -c 1 "$nueva/x/datos.json")" = "}" ] || fallo "Los datos llegaron cortados. La copia anterior sigue intacta."

for a in "$pagina" "Acopio.xlsx" "datos.json"; do mv -f "$nueva/x/$a" "$destino/$a" || fallo "No pude guardar $a."; done
mv -f "$nueva/copia.tar.gz" "$viejas/acopio-$(date '+%Y-%m-%d').tar.gz"
# Quedan las de los últimos 30 días y la primera de cada mes del último año.
find "$viejas" -name 'acopio-*.tar.gz' ! -name 'acopio-*-01.tar.gz' -mtime +30 -exec rm -f {} \;
find "$viejas" -name 'acopio-*-01.tar.gz' -mtime +366 -exec rm -f {} \;
touch "$ok"
anotar "Copia lista"
salir 0
COPIAR
  chmod 700 "$casa/copiar.sh"

  # 4. Que se repita sola: a las 9, 13, 18 y 22, al iniciar sesión y, si la Mac dormía, apenas despierta.
  local ruta
  ruta="$(printf '%s' "$casa/copiar.sh" | sed -e 's/&/\&amp;/g' -e 's/</\&lt;/g')"
  {
    printf '<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n<plist version="1.0"><dict>\n'
    printf '<key>Label</key><string>%s</string>\n' "$etiqueta"
    printf '<key>ProgramArguments</key><array><string>/bin/bash</string><string>%s</string></array>\n' "$ruta"
    printf '<key>RunAtLoad</key><true/>\n<key>ProcessType</key><string>Background</string>\n<key>StartCalendarInterval</key><array>\n'
    local h
    for h in 9 13 18 22; do printf '<dict><key>Hour</key><integer>%s</integer><key>Minute</key><integer>5</integer></dict>\n' "$h"; done
    printf '</array>\n</dict></plist>\n'
  } >"$agente"
  chmod 600 "$agente"

  # Primera copia ahora mismo, a la vista.
  echo "Bajando clientes, pedidos y charlas…"
  if ! /bin/bash "$casa/copiar.sh" --ya; then echo "Quedó instalada, pero la primera copia no salió."; fi

  launchctl bootout "gui/$(id -u)/$etiqueta" 2>/dev/null
  i=0
  until launchctl bootstrap "gui/$(id -u)" "$agente" 2>/dev/null; do
    i=$((i + 1))
    if [ $i -ge 5 ]; then echo "No pude dejarla programada en la Mac."; return 1; fi
    sleep 2
  done

  local pagina="$destino/Acopio sin internet.html"
  [ -f "$pagina" ] || return 1
  # Acceso directo en el escritorio (macOS puede pedir permiso; si no lo da, la carpeta está igual).
  if [ ! -e "$acceso" ] || [ -L "$acceso" ]; then ln -sfn "$pagina" "$acceso" 2>/dev/null; fi
  echo
  echo "✅ Listo. La copia está en la carpeta «Acopio copia» y se renueva sola. Ya podés cerrar esta ventana."
  [ -n "${ACOPIO_SIN_ABRIR:-}" ] || open "$pagina"
  return 0
}

principal "$@"
