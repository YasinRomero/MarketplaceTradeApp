#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../backend"
if [[ -z "${INTIDO_DEMO_PASSWORD:-}" ]]; then
  read -rsp 'Contraseña temporal de cuentas demo (10+ caracteres): ' INTIDO_DEMO_PASSWORD
  echo
fi
export INTIDO_DEMO_PASSWORD
if [[ ${#INTIDO_DEMO_PASSWORD} -lt 10 ]]; then echo 'Contraseña demasiado corta'; exit 1; fi
echo 'ATENCION: REINICIA los datos de una BD exclusiva de ensayo. No usar en producción.'
read -rp 'Escribe SOLO-DEMO para confirmar: ' confirm
[[ "$confirm" == "SOLO-DEMO" ]] || exit 1
docker compose run --rm -e INTIDO_DEMO_SEED=YES -e INTIDO_DEMO_PASSWORD backend node prisma/seed-sustentacion.js
