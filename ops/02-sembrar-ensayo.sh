#!/usr/bin/env bash
# Solo preparación ANTES de ir al aula. NUNCA durante los 13 minutos.
set -euo pipefail
cd "$(dirname "$0")/../backend"
echo 'ATENCIÓN: reinicia los datos de la base de ensayos (no usar en producción).'
read -rp 'Para preparar casos desde cero, escribe SOLO-DEMO: ' confirm
[[ "$confirm" == "SOLO-DEMO" ]] || exit 1
docker compose run --rm -e INTIDO_DEMO_SEED=YES backend node prisma/seed-sustentacion.js
echo 'Cuentas: d-admin, d-ana, d-luis, d-carlos, d-maria, d-pedro, d-sofia, d-valeria, d-mateo, d-inicial, d-bloqueado @utp.edu.pe'
echo 'Contraseña temporal por defecto: Intido2026!'
