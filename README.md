# Identificação de obras — Museu AMF (protótipo)

Especificação completa: [specs.md](specs.md).

## Demonstração (um comando)

Pré-requisito: Docker.

```bash
cp .env.example .env     # opcional: ADMIN_TOKEN, chave da ElevenLabs
docker compose up --build
```

1. Espere o log mostrar `Started ArtIdApplication` (a 1ª vez demora: build da imagem
   e geração dos áudios com o Piper).
2. Abra **http://localhost:8080/qr** no notebook: aparece a URL pública (HTTPS) e o QR code.
3. Escaneie o QR code com o celular e aponte a câmera para uma das obras de
   `content/targets/` (na tela ou impressa).

A URL muda toda vez que o túnel sobe. Para desligar: Ctrl+C (ou `docker compose down`).
Enquanto estiver ligado, o site fica público na internet.

## Desenvolvimento (com recarga automática)

Pré-requisitos: Docker, Node 22+, Java 21 (JRE basta; o build usa a imagem do Maven),
`ffmpeg` e Piper (`uv tool install piper-tts`).

```bash
# 1. Banco (Postgres em 127.0.0.1:5433)
docker compose up -d --wait db

# 2. Voz do Piper (uma vez, ~60 MB)
mkdir -p backend/data/voices
uv tool run --from piper-tts python -m piper.download_voices --data-dir backend/data/voices pt_BR-faber-medium

# 3. Back-end (cria a tabela, insere as obras e gera os áudios na 1ª execução)
cd backend
docker run --rm -u $(id -u):$(id -g) -e MAVEN_CONFIG=/tmp/m2 -v ~/.m2:/tmp/m2 -v "$PWD":/app -w /app \
  maven:3.9-eclipse-temurin-21 mvn -q -Dmaven.repo.local=/tmp/m2/repository package
ADMIN_TOKEN=dev-token java -jar target/art-identifier-0.1.0.jar   # http://localhost:8080

# 4. Front (outro terminal; faz proxy de /api e /media para o 8080)
cd frontend
npm install            # também copia A-Frame, MindAR, troika e a fonte para public/
npm run dev            # http://localhost:5173

# 5. Celular (outro terminal): HTTPS até o Vite
docker run --rm --network host cloudflare/cloudflared tunnel --url http://localhost:5173
```

No passo 5, a URL `https://....trycloudflare.com` aparece no log, dentro da caixa.
No notebook, `localhost` já conta como HTTPS: dá para testar com a webcam.

## Mudar o texto de uma obra

Altere `story` no banco e regere o áudio (precisa de `ADMIN_TOKEN` configurado):

```bash
curl -X POST -H "X-Admin-Token: dev-token" http://localhost:8080/api/artworks/3/tts
```

(Ou só reinicie o back-end: ele regera sozinho os áudios cujo texto mudou.)

## Adicionar uma obra

1. Coloque a imagem em `content/targets/` com o prefixo do índice (`03-nome.jpg`).
2. `cd frontend && npm run compile-targets` (gera `public/ar/targets.mind`, ~10 s por imagem).
3. Nova migration `backend/src/main/resources/db/migration/V3__....sql` inserindo a obra
   com o mesmo `target_index`.
