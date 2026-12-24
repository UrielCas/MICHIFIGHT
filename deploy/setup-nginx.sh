#!/usr/bin/env bash
set -euo pipefail

if [[ "${EUID}" -ne 0 ]]; then
  echo "Ejecuta este script con sudo: sudo bash ~/michifight/setup-nginx.sh"
  exit 1
fi

APP_USER="uriel"
APP_HOME="/home/${APP_USER}"
APP_DIR="${APP_HOME}/michifight"
CONF_SRC="${APP_DIR}/nginx-michifight.conf"
SITE_AVAIL="/etc/nginx/sites-available/michifight"
SITE_ENABLED="/etc/nginx/sites-enabled/michifight"

if ! dpkg -s nginx >/dev/null 2>&1; then
  echo "[1/5] Instalando Nginx..."
  apt-get update
  apt-get install -y nginx
else
  echo "[1/5] Nginx ya esta instalado."
fi

echo "[2/5] Ajustando permisos para www-data..."
chmod o+x "${APP_HOME}"
chmod -R a+rX "${APP_DIR}"

echo "[3/5] Configurando sitio MICHIFIGHT en puerto 80..."
cp "${CONF_SRC}" "${SITE_AVAIL}"
ln -sfn "${SITE_AVAIL}" "${SITE_ENABLED}"
rm -f /etc/nginx/sites-enabled/default

echo "[4/5] Validando y recargando Nginx..."
nginx -t
systemctl enable --now nginx
systemctl reload nginx

if [[ -x "${APP_HOME}/.local/bin/cloudflared" && ! -e /usr/local/bin/cloudflared ]]; then
  ln -s "${APP_HOME}/.local/bin/cloudflared" /usr/local/bin/cloudflared
  echo "Enlace creado: /usr/local/bin/cloudflared -> ${APP_HOME}/.local/bin/cloudflared"
fi

echo "[5/5] Verificando respuesta HTTP local..."
curl -fsSI http://127.0.0.1/ | head -n 5
echo "Listo! MICHIFIGHT esta activo en http://192.168.1.110/"
