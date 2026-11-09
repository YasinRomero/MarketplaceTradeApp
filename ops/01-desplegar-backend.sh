#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../backend"
test -f .env || { echo 'Configura backend/.env primero'; exit 1; }
docker compose up --build -d
docker compose ps
curl -fsS http://127.0.0.1:3001/api/health
echo
