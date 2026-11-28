#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../backend"
test -f .env || { echo 'Configura backend/.env primero'; exit 1; }
docker compose up --build -d --wait
docker compose ps
docker compose exec -T backend node src/monitoring/healthcheck.js
curl -fsS -o /dev/null -w 'API HTTP %{http_code}\n' http://127.0.0.1:3001/api/productos
