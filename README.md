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

## Design system (cores, tipografia, espaços) — família do Toninho

A fonte da verdade é `frontend/src/design-system/tokens.json` (paleta tirada do Toninho: papel, nanquim,
amarelo, visor, olho, sombra, cinza). O `frontend/src/styles.css` é **gerado** a partir dele, não edite à mão:

```bash
cd frontend
npm run tokens         # regera src/styles.css (o `npm run build` já roda antes de compilar)
```

- `src/design-system/components/`: `Toninho` (o render 3D em camadas, em `src/design-system/assets/*.webp`:
  corpo parado e cabeça com visor vazio e chapéu, que gira no pescoço; os olhos são formas CSS na cor
  `--palette-olho`. As camadas são HTML, e não SVG, para o Safari animar na GPU mesmo com o MindAR ocupando
  a thread principal. Poses: respira, pisca e às vezes olha de lado parado; procura com o olhar aos pulos
  (sacadas) e a cabeça atrás; acena olhando para a fala com olhos contentes; inclina no erro com olhos
  preocupados. As expressões vêm de deslocar o olho dentro de uma janela que o recorta (só transform). O
  movimento fica em `components.css`, com os tempos `duration-blink`, `duration-search`, `duration-nod`,
  `easing-loop` e `easing-settle`. Tudo é revelado por pinceladas numa máscara SVG na entrada. As camadas de
  origem (PNG do 3D, com `olhos.json`) ficam em `telas/toninho-camadas/`; para gerar os .webp, na pasta
  `frontend`: `python3 scripts/export-toninho.py` (precisa do Pillow). Se o render mudar, ajuste em
  `Toninho.tsx` o tamanho, o ponto de giro e os olhos, copiados do `olhos.json`), `ToninhoSpeech`
  (a fala dele: placa sólida com borda em pincelada), `BrushButton`, `CameraButton`, `NarrationIndicator`,
  `NarrationControl`, ícones; `src/design-system/brush/`: as seis pinceladas base em SVG.
  CSS em `src/design-system/components.css` (só `var(--…)` dos tokens).
- Fontes: Fraunces (variável, eixos SOFT 100 e WONK 1) nos títulos e Source Sans 3 no texto, via `@fontsource`.
  O rótulo em RA usa `public/fonts/fraunces-700.woff` (troika-text só lê fonte estática; copiado pelo `postinstall`).
- Prévia das telas sem câmera: `npm run dev` e abra `/preview.html?screen=home` ou
  `/preview.html?screen=scan&view=story` (`view` = `loading`, `searching`, `story`, `lost`, `error-https`,
  `error-obras`, `error-camera-denied`, `error-camera-busy`, `error-camera-missing`, `error-camera-unsupported`,
  `error-camera`, `error-ar`; também `art=0|1|2`, `long=1`, `narr=playing|paused|ended|blocked|loading|idle`,
  `wall=dark`, `freeze=ms`). Usa `content/targets/` como fundo.
- Teste do app real com câmera falsa: com o back e o `npm run dev` rodando, `npm run e2e` (Chrome instalado;
  prints em `frontend/e2e-out/`).
- Lint e testes do front: `npm run lint` e `npm test`. A CI (`.github/workflows/ci.yml`) roda os dois, o build
  e os testes do back em todo pull request e push na `main`.
- Testes do back: `mvn test` na pasta `backend` (precisa do JDK 21 e do Docker: o teste das migrations sobe um
  Postgres 17 com Testcontainers).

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
