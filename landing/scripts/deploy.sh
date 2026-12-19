#!/usr/bin/env bash
set -euo pipefail

SSH_HOST="${LANDING_SSH_HOST:?Set LANDING_SSH_HOST (e.g. osdb-prod)}"
REMOTE_LANDING_DIR="${LANDING_REMOTE_DIR:-/usr/local/apps/teamloop/landing/build}"
REMOTE_FRONTEND_DIR="${FRONTEND_REMOTE_DIR:-/usr/local/apps/teamloop/frontend/build}"
LIVE_URL="${SITE_URL:-https://teamloop.dberchiyan.com}"

SITE_URL="${LIVE_URL}" npm run build -w landing
npm run build -w frontend
npm run test:landing -w e2e

ssh "${SSH_HOST}" "mkdir -p '${REMOTE_LANDING_DIR}' '${REMOTE_FRONTEND_DIR}' && cp -a /etc/nginx/conf.d/teamloop.conf /etc/nginx/conf.d/teamloop.conf.previous"
rsync -az --delete landing/dist/ "${SSH_HOST}:${REMOTE_LANDING_DIR}/"
rsync -az --delete frontend/dist/ "${SSH_HOST}:${REMOTE_FRONTEND_DIR}/"
scp landing/deploy/nginx-landing.conf "${SSH_HOST}:/etc/nginx/conf.d/teamloop.conf"
ssh "${SSH_HOST}" "nginx -t && systemctl reload nginx"

curl -fsSI "${LIVE_URL}/" | grep -iq '^vary:.*cookie'
curl -fsSI "${LIVE_URL}/login" >/dev/null
curl -fsSI "${LIVE_URL}/robots.txt" >/dev/null
curl -fsSI "${LIVE_URL}/og/home.png" >/dev/null
echo "Landing and frontend deployed and verified at ${LIVE_URL}"
