# Identificação de obras — Museu AMF (protótipo)

O visitante aponta a câmera do celular para uma obra. O site reconhece a obra, mostra o título
em realidade aumentada e o Toninho conta a história dela, com narração por voz.

Especificação completa: [specs.md](specs.md).

## Rodar a demonstração

Precisa só do Docker.

```bash
./install.sh          # uma vez (e de novo depois de atualizar o código): baixa e constrói tudo
docker compose up
```

1. Espere aparecer no log o destaque **PRONTO!**, com o link do QR code e o link público.
   A primeira subida demora um pouco mais (geração dos áudios).
2. No notebook, abra **http://localhost:8080/qr**. Aparecem o link público (HTTPS) e o QR code.
3. Escaneie o QR code com o celular e aponte a câmera para uma das obras de `content/targets/`
   (*Fiori* e *Tetti di Gubbio*, de Antonio Meneghetti), impressa ou aberta em outra tela.

Para desligar: Ctrl+C ou `docker compose down`.

**Bom saber**
- O site roda no notebook: se ele dormir ou desligar, o site sai do ar.
- O link muda toda vez que o sistema sobe. Depois de reiniciar, abra o `/qr` de novo.
- Enquanto está ligado, qualquer pessoa com o link acessa o site.
- O celular precisa de internet, mas não da mesma rede do notebook.
- O `install.sh` cria o `.env` com a senha do banco. Configurações opcionais (chave da ElevenLabs,
  `ADMIN_TOKEN`): edite o `.env` e rode `docker compose up` de novo.

### Narração

Na primeira vez que o sistema sobe, ele gera um MP3 para cada obra e guarda no volume `audio` do Docker.
Nas próximas vezes, reaproveita esses arquivos. Só gera de novo quando o texto da obra muda.

- Sem chave da ElevenLabs, a voz é do Piper, que roda no próprio servidor e é gratuito.
- Com `ELEVENLABS_API_KEY` no `.env`, a voz é da ElevenLabs.

## Mudar o conteúdo

**Técnica de uma obra** ("Óleo sobre tela"): coluna `technique`, aparece no painel da história, abaixo
do artista. Não é narrada.

**Texto de uma obra:** altere `story` no banco e reinicie o back-end. Ele gera de novo só os áudios
cujo texto mudou. Também dá para gerar na hora, se o `ADMIN_TOKEN` estiver configurado:

```bash
curl http://localhost:8080/api/artworks            # mostra o id de cada obra
curl -X POST -H "X-Admin-Token: dev-token" http://localhost:8080/api/artworks/4/tts
```

**Nova obra:**
1. Coloque a imagem em `content/targets/` com o índice na frente do nome (`02-nome.jpg`). Use só a
   pintura, sem margem nem moldura: o celular reconhece o que está na imagem.
2. `cd frontend && npm run compile-targets` (gera `public/ar/targets.mind`, ~10 s por imagem).
3. Crie uma migration `backend/src/main/resources/db/migration/V4__....sql` que insira a obra
   com o mesmo `target_index`. A história é lida em voz alta: evite nomes estrangeiros nela
   (o Piper erra a tônica) e deixe-os no título.

## Desenvolvimento (com recarga automática)

Precisa de Docker, Node 22+, Java 21 (o JRE basta; o build usa a imagem do Maven), `ffmpeg` e
Piper (`uv tool install piper-tts`).

```bash
# 1. Banco (Postgres em 127.0.0.1:5433)
docker compose up -d --wait db

# 2. Voz do Piper (uma vez, ~60 MB)
mkdir -p backend/data/voices
uv tool run --from piper-tts python -m piper.download_voices --data-dir backend/data/voices pt_BR-faber-medium

# 3. Back-end (na 1ª execução cria a tabela, insere as obras e gera os áudios)
cd backend
docker run --rm -u $(id -u):$(id -g) -e MAVEN_CONFIG=/tmp/m2 -v ~/.m2:/tmp/m2 -v "$PWD":/app -w /app \
  maven:3.9-eclipse-temurin-21 mvn -q -Dmaven.repo.local=/tmp/m2/repository package
ADMIN_TOKEN=dev-token java -jar target/art-identifier-0.1.0.jar   # http://localhost:8080

# 4. Front, em outro terminal (repassa /api e /media para o 8080)
cd frontend
npm install            # também copia A-Frame, MindAR, troika e a fonte para public/
npm run dev            # http://localhost:5173

# 5. Celular, em outro terminal: HTTPS até o Vite
docker run --rm --network host cloudflare/cloudflared tunnel --url http://localhost:5173
```

No passo 5, o link `https://....trycloudflare.com` aparece no log, dentro de uma caixa.
No notebook, `localhost` já conta como HTTPS, então dá para testar com a webcam.

**Telas sem câmera:** com o `npm run dev` rodando, abra `/preview.html?screen=home` ou
`/preview.html?screen=scan&view=story`. O fundo vem de `content/targets/`. Parâmetros:
- `view`: `loading`, `searching`, `story`, `lost`, `error-https`, `error-obras`, `error-camera-denied`,
  `error-camera-busy`, `error-camera-missing`, `error-camera-unsupported`, `error-camera`, `error-ar`
- `art=0|1`, `long=1`, `narr=playing|paused|ended|blocked|loading|idle`, `wall=dark`, `freeze=ms`

## Testes

| O quê | Comando | Onde |
|---|---|---|
| Lint e testes do front | `npm run lint` e `npm test` | `frontend` |
| App real com câmera falsa | `npm run e2e` (precisa do Chrome e do back e do `npm run dev` rodando; prints em `frontend/e2e-out/`) | `frontend` |
| Testes do back | `mvn test` (precisa do JDK 21 e do Docker: o teste das migrations sobe um Postgres 17 com Testcontainers) | `backend` |

A CI (`.github/workflows/ci.yml`) roda o lint, os testes e o build do front e os testes do back em todo
pull request e push na `main`.

## Design system (família do Toninho)

**Cores, tipografia e espaços:** a fonte da verdade é `frontend/src/design-system/tokens.json` (paleta
tirada do Toninho: papel, nanquim, amarelo, visor, olho, sombra, cinza). O `frontend/src/styles.css` é
**gerado** a partir dele. Não edite à mão; rode `npm run tokens` na pasta `frontend` (o `npm run build`
já faz isso).

**Componentes** (`src/design-system/components/`, CSS em `components.css`, só com `var(--…)` dos tokens):
- `Toninho`: o mascote, um render 3D em camadas (veja abaixo).
- `ToninhoSpeech`: a fala dele, numa placa com borda em pincelada.
- `BrushButton`, `CameraButton`, `NarrationIndicator`, `NarrationControl` e os ícones.
- `src/design-system/brush/`: as seis pinceladas base em SVG.

**Fontes:** Fraunces (variável, eixos SOFT 100 e WONK 1) nos títulos e Source Sans 3 no texto, via
`@fontsource`. O rótulo em RA usa `public/fonts/fraunces-700.woff`, porque o troika-text só lê fonte
estática. O `postinstall` copia esse arquivo.

### Como o Toninho é montado

- **Camadas:** corpo parado e cabeça com visor vazio e chapéu, que gira no pescoço
  (`src/design-system/assets/*.webp`). Os olhos são formas CSS na cor `--palette-olho`.
- **Por que HTML e não SVG:** assim o Safari anima na GPU mesmo com o MindAR ocupando a thread principal.
- **Poses** (`pose`):
  - `idle`: respira, pisca e às vezes olha de lado.
  - `searching`: procura com o olhar aos pulos, e a cabeça acompanha.
  - `speaking`: acena olhando para a fala, com olhos contentes.
  - `alert`: inclina a cabeça no erro, com olhos preocupados.
- **Expressões:** o olho se desloca dentro de uma janela que o recorta (só `transform`). Os tempos estão
  em `components.css`: `duration-blink`, `duration-search`, `duration-nod`, `easing-loop` e `easing-settle`.
- **Entrada:** depois que as camadas carregam, o Toninho é pintado por pinceladas numa máscara SVG, com
  bordas de pincel seco (um filtro de ruído), e os olhos acendem no fim. As pinceladas ficam em `STROKES`,
  no `Toninho.tsx`. Moldura da fala, botão e traço são revelados por uma pincelada de borda irregular
  (`amf-brush-wipe`). O ritmo vem de `duration-paint`, `duration-brush` e `easing-brush`.
- **Camadas de origem:** os PNG do 3D e o `olhos.json` ficam em `telas/toninho-camadas/`. Para gerar os
  .webp, rode `python3 scripts/export-toninho.py` na pasta `frontend` (precisa do Pillow). Se o render
  mudar, copie do `olhos.json` para o `Toninho.tsx` o tamanho, o ponto de giro e a posição dos olhos.
