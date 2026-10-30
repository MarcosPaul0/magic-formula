#!/usr/bin/env bash
# QUAL-07/QUAL-08: sobe o compose, confere health, shell da web, usuário não-root e porta local.
set -euo pipefail

cd "$(dirname "$0")/.."

BASE_URL='http://127.0.0.1:3000'
EXPECTED_HEALTH='{"status":"ok","database":"up"}'

fail() {
  echo "smoke test falhou: $1" >&2
  docker compose logs app >&2 || true
  exit 1
}

trap 'docker compose down' EXIT

docker compose up -d --build

for _ in $(seq 1 60); do
  curl -fsS "$BASE_URL/api/health" >/dev/null 2>&1 && break
  sleep 1
done

health="$(curl -fsS "$BASE_URL/api/health")" || fail "GET /api/health não respondeu 200"
[ "$health" = "$EXPECTED_HEALTH" ] || fail "health inesperado: $health"

curl -fsS "$BASE_URL/" | grep -q 'Fórmula Mágica B3' || fail "/ não serve o app shell"

uid="$(docker compose exec -T app id -u)"
[ "$uid" != '0' ] || fail "o processo roda como root"

published="$(docker compose port app 3000)"
[ "$published" = '127.0.0.1:3000' ] || fail "porta publicada em $published, esperado 127.0.0.1:3000"

echo "smoke test ok: health 200, shell em /, uid $uid, porta $published"
