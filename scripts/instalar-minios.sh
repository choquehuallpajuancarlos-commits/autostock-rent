#!/usr/bin/env bash
# Ejecutar como usuario habitual. Usa --cambiar-desde-autostock para mover los puertos
# de la versión anterior a Motors, sin eliminar su código o inventario.
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT="$(pwd -P)"
SWITCH="${1:-}"
if [[ "$SWITCH" != "" && "$SWITCH" != "--cambiar-desde-autostock" ]]; then echo "Argumento válido: --cambiar-desde-autostock"; exit 1; fi
if [[ $(id -u) -eq 0 ]]; then echo "Ejecuta como usuario normal, sin sudo al invocar el script."; exit 1; fi
if [[ "$ROOT" =~ [[:space:]\"%\\] ]]; then echo "Usa una ruta de instalación sin espacios, comillas ni porcentajes."; exit 1; fi
for c in node npm sudo systemctl curl ss; do command -v "$c" >/dev/null || { echo "Falta $c"; exit 1; }; done
NODE="$(command -v node)"
NPM="$(command -v npm)"
NODE_PATH="$(dirname "$NODE"):$(dirname "$NPM"):/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
USER_NAME="$(id -un)"
if ! command -v nginx >/dev/null && [[ ! -x /usr/sbin/nginx ]]; then
  sudo apt-get update
  sudo apt-get install -y nginx
fi
[[ -f server/.env ]] || cp server/.env.example server/.env
echo "Instalando dependencias y compilando antes de cambiar los servicios..."
npm ci
npm ci --prefix server
npm ci --prefix client
npm test
npm run build
if [[ "$SWITCH" == "--cambiar-desde-autostock" ]]; then
  echo "Desactivando solo los servicios de la versión anterior, conservando sus archivos y datos..."
  for old in autostock-api.service autostock-vue.service autostock-motors-api.service autostock-motors-vue.service; do
    if systemctl cat "$old" >/dev/null 2>&1; then sudo systemctl disable --now "$old"; fi
  done
  for old_site in autostock autostock-motors; do
    if [[ -L "/etc/nginx/sites-enabled/$old_site" && "$(readlink -f "/etc/nginx/sites-enabled/$old_site")" == "/etc/nginx/sites-available/$old_site" ]]; then
      sudo rm "/etc/nginx/sites-enabled/$old_site"
    fi
  done
fi
for spec in "3000:autostock-rent-api.service" "5173:autostock-rent-vue.service"; do
  port="${spec%%:*}"; service="${spec#*:}"
  if ss -ltn | grep -Eq ":${port}[[:space:]]" && ! systemctl is-active --quiet "$service"; then
    echo "Puerto $port ocupado. No se detendrán procesos ajenos automáticamente."
    sudo ss -ltnp | grep -E ":${port}[[:space:]]" || true
    exit 1
  fi
done
if sudo ss -ltnp | grep -E ':8080[[:space:]]' | grep -vq 'nginx'; then
  echo "Puerto 8080 ocupado por un proceso diferente de Nginx."; exit 1
fi
if [[ -e /etc/nginx/sites-enabled/autostock || -L /etc/nginx/sites-enabled/autostock || -e /etc/nginx/sites-enabled/autostock-motors || -L /etc/nginx/sites-enabled/autostock-motors ]]; then
  echo "Sigue habilitado el sitio anterior. Revisa el enlace y usa --cambiar-desde-autostock si corresponde."; exit 1
fi
sudo install -d -m 755 /var/www/autostock-rent
sudo cp -a client/dist/. /var/www/autostock-rent/
sudo install -m 644 scripts/nginx-rent.conf /etc/nginx/sites-available/autostock-rent
sudo ln -sfn /etc/nginx/sites-available/autostock-rent /etc/nginx/sites-enabled/autostock-rent
if ! sudo nginx -t; then
  sudo rm -f /etc/nginx/sites-enabled/autostock-rent
  echo "Error en Nginx; se retiró el nuevo enlace. Corrige la configuración antes de continuar."
  exit 1
fi
sudo tee /etc/systemd/system/autostock-rent-api.service >/dev/null <<UNIT
[Unit]
Description=AutoStock Rent API de alquiler y Ollama
After=network.target
[Service]
Type=simple
User=$USER_NAME
WorkingDirectory=$ROOT/server
Environment="PATH=$NODE_PATH"
ExecStart=$NODE $ROOT/server/index.js
Restart=on-failure
RestartSec=3
[Install]
WantedBy=multi-user.target
UNIT
sudo tee /etc/systemd/system/autostock-rent-vue.service >/dev/null <<UNIT
[Unit]
Description=AutoStock Rent Vue Vite puerto 5173
After=network.target autostock-rent-api.service
Wants=autostock-rent-api.service
[Service]
Type=simple
User=$USER_NAME
WorkingDirectory=$ROOT/client
Environment="PATH=$NODE_PATH"
ExecStart=$NODE $ROOT/client/node_modules/vite/bin/vite.js --host 0.0.0.0 --port 5173 --strictPort
Restart=on-failure
RestartSec=3
[Install]
WantedBy=multi-user.target
UNIT
sudo systemctl daemon-reload
sudo systemd-analyze verify /etc/systemd/system/autostock-rent-api.service /etc/systemd/system/autostock-rent-vue.service
sudo systemctl enable --now autostock-rent-api.service autostock-rent-vue.service nginx.service
sudo systemctl restart autostock-rent-api.service autostock-rent-vue.service
sudo systemctl reload nginx
if systemctl cat ollama.service >/dev/null 2>&1; then sudo systemctl enable --now ollama.service; fi
sleep 2
for p in 5173 8080; do
  echo "--- Puerto $p ---"
  curl -fsS --max-time 10 "http://127.0.0.1:$p/api/health"; echo
  curl -fsS --max-time 10 "http://127.0.0.1:$p/api/vehicles" >/dev/null
  curl -fsS --max-time 10 "http://127.0.0.1:$p/api/rentals" >/dev/null
done
echo "AutoStock Rent:"
echo "http://172.25.4.220:5173"
echo "http://172.25.4.220:8080"
echo "Comprueba la IP real con ip -br addr y realiza las pruebas desde Windows."
