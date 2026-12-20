#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
npm run build
sudo install -d -m 755 /var/www/autostock-rent
sudo cp -a client/dist/. /var/www/autostock-rent/
sudo nginx -t
sudo systemctl reload nginx
