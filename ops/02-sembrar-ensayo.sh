#!/usr/bin/env bash
# Preparación previa a la sustentación; no ejecutar durante los 13 minutos.
set -euo pipefail
cd "$(dirname "$0")/../backend"
echo 'Esta operación RECREA las cuentas/escenarios de una BD EXCLUSIVA de ensayo. Si ya tienes datos, utiliza migrate-presentation-accounts.js.'
read -rp 'Escribe SOLO-DEMO para confirmar: ' confirmacion
[[ "$confirmacion" == "SOLO-DEMO" ]] || exit 1
docker compose run --rm -e INTIDO_DEMO_SEED=YES -e INTIDO_DEMO_PASSWORD="${INTIDO_DEMO_PASSWORD:-Demo1234}" backend node prisma/seed-presentation.js
echo 'Cuentas: admin, ana, luis, carlos, maria, pedro, sofia, valeria, mateo, inicial, bloqueado @utp.edu.pe'
echo 'Contraseña: la variable INTIDO_DEMO_PASSWORD o, en su ausencia, Demo1234'
