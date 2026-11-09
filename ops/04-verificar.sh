#!/usr/bin/env bash
set -euo pipefail
: "${API_URL:?Ejemplo: API_URL=http://IP_VM_A:3001}"
: "${FRONT_URL:?Ejemplo: FRONT_URL=http://IP_VM_B:8081}"
curl -fsS -o /dev/null -w 'Frontend HTTP %{http_code}\n' "${FRONT_URL%/}/"
curl -fsS "${API_URL%/}/api/health"; echo
curl -fsS -D - -o /dev/null "${API_URL%/}/api/productos" | grep -iE '^HTTP/|^x-request-id:'
code=$(curl -s -o /dev/null -w '%{http_code}' "${API_URL%/}/api/usuarios")
[[ "$code" == 401 ]] || { echo "Se esperaba 401 sin JWT; obtenido $code"; exit 1; }
echo 'OK: API protegida sin JWT'
