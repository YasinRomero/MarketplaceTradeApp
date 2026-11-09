#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../frontend"
test -f .env || { echo 'Configura frontend/.env primero'; exit 1; }
docker compose up --build -d
docker compose ps
curl -fsS -o /dev/null http://127.0.0.1:8081
echo 'Frontend listo en puerto 8081'
