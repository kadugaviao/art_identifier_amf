#!/usr/bin/env sh
# Prepara a demonstração: confere o Docker e baixa/constrói tudo (imagens, Piper, voz, front e back).
# Rode de novo depois de atualizar o código. Em seguida: docker compose up
set -eu
cd "$(dirname "$0")"

fail() { printf '\n%s\n' "$1" >&2; exit 1; }

command -v docker >/dev/null 2>&1 || fail "Instale o Docker: https://docs.docker.com/engine/install/"
docker compose version >/dev/null 2>&1 || fail "Falta o Docker Compose v2: https://docs.docker.com/compose/install/"
docker info >/dev/null 2>&1 || fail "O Docker não está rodando, ou seu usuário não tem acesso a ele (grupo docker)."

# .env com a senha do banco. O Postgres só lê a senha ao criar o volume: se o volume já existe e não
# havia .env, ele foi criado com a senha padrão (amf), e é ela que precisa ir para o .env.
if [ ! -f .env ]; then
  project=$(docker compose config 2>/dev/null | sed -n 's/^name: //p' | head -n 1)
  if docker volume inspect "${project}_pgdata" >/dev/null 2>&1; then
    password=amf
  else
    password=$(head -c 18 /dev/urandom | od -An -tx1 | tr -d ' \n')
  fi
  sed "s/^POSTGRES_PASSWORD=.*/POSTGRES_PASSWORD=$password/" .env.example > .env
  echo "Criado o .env (senha do banco: $([ "$password" = amf ] && echo 'a padrão, do banco que já existia' || echo 'nova, aleatória'))."
fi

echo "Baixando as imagens do banco e do túnel HTTPS..."
docker compose pull db tunnel

echo "Construindo o sistema (a primeira vez leva alguns minutos)..."
docker compose build --pull app

printf '\nTudo pronto. Agora rode:\n\n    docker compose up\n\ne espere o destaque "PRONTO!" com o link do QR code.\n'
