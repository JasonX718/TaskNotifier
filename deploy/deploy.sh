#!/usr/bin/env bash
set -euo pipefail

REMOTE_USER="${1:?Usage: ./deploy.sh user@host}"
REMOTE_DIR="/opt/todo-app"

echo "==> Building frontend..."
npm run build --prefix client

echo "==> Syncing files to ${REMOTE_USER}:${REMOTE_DIR}..."
rsync -avz --delete \
  --exclude 'node_modules' \
  --exclude '.git' \
  --exclude 'client/node_modules' \
  --exclude 'server/node_modules' \
  ./ "${REMOTE_USER}:${REMOTE_DIR}/"

echo "==> Installing dependencies on server..."
ssh "${REMOTE_USER}" "cd ${REMOTE_DIR}/server && npm ci --production"

echo "==> Setting up systemd service..."
ssh "${REMOTE_USER}" "
  sudo cp ${REMOTE_DIR}/deploy/todo-app.service /etc/systemd/system/
  sudo systemctl daemon-reload
  sudo systemctl enable todo-app
  sudo systemctl restart todo-app
"

echo "==> Checking service status..."
ssh "${REMOTE_USER}" "sudo systemctl status todo-app --no-pager"

echo ""
echo "Done! Set up Nginx + HTTPS if not already configured:"
echo "  1. sudo cp ${REMOTE_DIR}/deploy/nginx.conf /etc/nginx/sites-available/todo-app"
echo "  2. Edit the config: replace YOUR_DOMAIN_OR_IP"
echo "  3. sudo ln -s /etc/nginx/sites-available/todo-app /etc/nginx/sites-enabled/"
echo "  4. sudo certbot --nginx -d YOUR_DOMAIN"
echo "  5. sudo nginx -t && sudo systemctl reload nginx"
