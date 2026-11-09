#!/usr/bin/env bash
# Preparación previa a la sustentación; no ejecutar durante los 13 minutos.
set -euo pipefail
cd "$(dirname "$0")/../backend"
echo 'Esta operación restablece las cuentas/escenarios de una BD EXCLUSIVA de ensayo.'
read -rp 'Escribe SOLO-DEMO para confirmar: ' confirmacion
[[ "$confirmacion" == "SOLO-DEMO" ]] || exit 1
docker compose run --rm -e INTIDO_DEMO_SEED=YES -e INTIDO_DEMO_PASSWORD="${INTIDO_DEMO_PASSWORD:-Intido2026!}" backend node prisma/seed-presentation.js
echo 'Cuentas: d-admin, d-ana, d-luis, d-carlos, d-maria, d-pedro, d-sofia, d-valeria, d-mateo, d-inicial, d-bloqueado @utp.edu.pe'
echo 'Contraseña: la variable INTIDO_DEMO_PASSWORD o, en su ausencia, Intido2026!'
