#!/usr/bin/env sh
# Prepara a demonstração: confere o Docker e baixa/constrói tudo (imagens, Piper, voz, front e back).
# Rode de novo depois de atualizar o código. Em seguida: docker compose up
set -eu
cd "$(dirname "$0")"

fail() { printf '\n%s\n' "$1" >&2; exit 1; }

command -v docker >/dev/null 2>&1 || fail "Instale o Docker: https://docs.docker.com/engine/install/"
docker compose version >/dev/null 2>&1 || fail "Falta o Docker Compose v2: https://docs.docker.com/compose/install/"
docker info >/dev/null 2>&1 || fail "O Docker não está rodando, ou seu usuário não tem acesso a ele (grupo docker)."

echo "Baixando as imagens do banco e do túnel HTTPS..."
docker compose pull db tunnel

echo "Construindo o sistema (a primeira vez leva alguns minutos)..."
docker compose build --pull app

printf '\nTudo pronto. Agora rode:\n\n    docker compose up\n\ne espere o destaque "PRONTO!" com o link do QR code.\n'
