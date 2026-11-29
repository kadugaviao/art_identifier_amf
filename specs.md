# Protótipo: Sistema de identificação de obras do museu da Antonio Meneghetti Faculdade (AMF)

> **Teste inicial.** Objetivo é provar que o fluxo funciona no celular. Sem painel admin
> e sem otimizações de produção. O visual segue o design system do Toninho (ver a seção
> "Design system" do `README.md`).

## 1. Objetivo
Sistema web em que o visitante aponta a câmera do celular para uma obra e recebe um
texto em realidade aumentada com a história da obra, acompanhado de narração por voz de IA.

## 2. Fluxo do usuário
1. O visitante escaneia um QR code, que abre o site no navegador do celular.
2. A página inicial apresenta o Toninho e tem um botão **"Começar visita"** (abre a câmera).
3. Ao tocar, a câmera abre ocupando a tela inteira dentro do site
   (100% do viewport — não usar Fullscreen API, que o iPhone não suporta).
4. O visitante aponta a câmera para uma obra.
5. O sistema identifica a obra e toca a narração. O título e o artista aparecem em RA,
   presos à obra (cena A-Frame); a história completa aparece num painel fixo na parte
   de baixo da tela, com letra de tamanho constante e rolagem (o texto em RA acompanha
   o tamanho da obra e fica ilegível em obras pequenas ou distantes).

Regras mínimas:
- Se a obra sair do quadro, o texto longo recolhe mas a narração continua; título, artista,
  o controle da narração e o botão **"Ler a história"** (reabre o texto) continuam na tela,
  mesmo depois que a narração acaba. Ao reencontrar a mesma obra, a narração não reinicia.
- A história fica num painel baixo (até 40% da tela, com rolagem); o botão de seta no canto
  abre o painel até logo abaixo do "Fechar câmera" para ler tudo, e recolhe de novo.
  "Ler a história" já abre inteira. Aberta, ela continua aberta mesmo se a obra sair do quadro
  (quem lê costuma baixar o celular); só recolhe pelo botão ou quando outra obra é reconhecida.
- Se outra obra for reconhecida, troca o texto e a narração (obra sem áudio para a anterior).
- Botão da narração sempre visível enquanto houver narração (WCAG 1.4.2): pausar, retomar,
  "Ouvir de novo" no fim e "Ouvir narração" quando o navegador não deixou tocar sozinha
  (no iPhone, um toque nele toca).
- O rótulo em RA nunca sai da tela nem fica embaixo da fala: se a obra estiver maior que a
  tela, ele encolhe e se desloca para a área livre (`features/ar/fitLabel.ts`). O título
  cabe numa linha (o tamanho é medido na fonte do troika).
- Erros, cada um com o que aconteceu + o que fazer: sem https, obras não carregaram, RA não
  carregou e câmera (acesso negado, ocupada por outro app, nenhuma câmera, navegador sem
  suporte, ou outro motivo). O motivo da câmera só é descoberto depois da falha
  (`features/ar/cameraError.ts`), para o caminho feliz não ficar mais lento.
- Botão HTML **"Fechar câmera"** (desliga a câmera e para o áudio), clicável a qualquer
  momento, inclusive durante o carregamento.
- Funciona com o celular em pé ou deitado: ao girar, o MindAR é reiniciado com a câmera
  na nova orientação (ele lê o tamanho da câmera só ao iniciar).
- Câmera pedida em HD (1280×720, foco contínuo); sem isso o navegador entrega ~640×480.

## 3. Conteúdo
- 3 obras em domínio público: **A Grande Onda de Kanagawa** (Hokusai),
  **A Noite Estrelada** (Van Gogh), **O Grito** (Munch).
- Um texto curto por obra (~80–100 palavras), usado na tela e na narração.
- Teste feito apontando para a obra impressa ou na tela de um notebook.

## 4. Reconhecimento (MindAR + A-Frame)
- **Versões fixas: A-Frame 1.5.0 + mind-ar 1.2.5** — é a combinação usada na
  documentação oficial do MindAR. O mind-ar 1.2.5 é a última versão publicada
  (jan/2024) e o projeto está praticamente parado; versões mais novas do A-Frame
  (1.6+) não são garantidas com ele.
- Para não ter problema no futuro:
  - Instalar via **npm com versão exata** (`"aframe": "1.5.0"`, `"mind-ar": "1.2.5"`,
    sem `^`) e copiar os arquivos `dist` para `frontend/public/ar/` no build.
    Nada carregado de CDN em tempo de execução.
  - Todo o código que fala com MindAR/A-Frame fica **isolado em `features/ar/`**,
    atrás de uma interface simples (`onTargetFound(index)`, `onTargetLost(index)`,
    `start()`, `stop()`). Se um dia for preciso trocar o MindAR por outra biblioteca,
    só essa pasta muda.
- Imagens compiladas num único `targets.mind` por script, sem passo manual:
  `npm run compile-targets` (`frontend/scripts/compile-targets.mjs`) usa o
  `OfflineCompiler` que já vem no pacote `mind-ar` (~10 s por imagem, em CPU).
  No Node 24 é preciso `"overrides": { "canvas": "^3.2.0" }` no `package.json`
  (o `canvas` 2.x exigido pelo mind-ar não instala no Node 24).
  Arquivos-fonte nomeados com o índice (`00-grande-onda.jpg`, `01-...`) e compilados
  nessa ordem.
- O `targetIndex` (posição da imagem no `.mind`: 0, 1, 2) fica **numa coluna do banco**,
  junto com a obra. É a forma mais simples: um único lugar define "índice 0 = A Grande
  Onda", sem tabela de mapeamento duplicada no front.

## 5. Narração
- Gerada previamente via TTS, um arquivo por obra.
- **Formato: MP3, mono, 44,1 kHz, 64 kbps** (~480 KB por minuto).
  - Comparação para fala curta pré-gravada no celular:
    - **MP3**: toca em 100% dos navegadores (iOS e Android), o TTS já entrega pronto. ✅
    - **AAC (.m4a)**: qualidade parecida a 64 kbps, mas a ElevenLabs não entrega em
      `.m4a`; exigiria converter todo áudio, não só o do Piper.
    - **Opus**: o mais leve, mas o suporte no Safari/iOS é inconsistente entre versões.
  - Para 3 áudios de ~45 s, a diferença de tamanho entre eles é irrelevante;
    compatibilidade é o que importa.
- **TTS recomendado: ElevenLabs** (`eleven_multilingual_v2`) — voz mais natural em
  pt-BR; 3 textos cabem no plano gratuito. Alternativa: Google Cloud TTS.
- Arquivos salvos em `/data/audio` (volume Docker) e servidos pelo Spring em `/media/audio/`.
- Geração: na inicialização, o back-end gera o áudio das obras que ainda não têm.
  Endpoint `POST /api/artworks/{id}/tts` para regerar após mudar o texto.
- **Sem `ELEVENLABS_API_KEY`: Piper** (local, grátis, roda em CPU), voz
  **`pt_BR-faber-medium`** (troca por `PIPER_VOICE`, ex.: `pt_BR-cadu-medium`).
  - Por que Piper e não Kokoro 82M: o Piper tem 4 vozes treinadas em pt-BR
    (faber, cadu e jeff com dados CC0, livres para uso comercial); o Kokoro é
    focado em inglês e a própria documentação avisa que o suporte a outros idiomas
    pode ser fraco. Em pt-BR, Piper é a aposta mais segura.
  - Fluxo: texto → `piper` (WAV) → `ffmpeg` → MP3 mono 64 kbps, para manter um só formato.
  - Piper é voz de teste; para a narração final do museu, ElevenLabs.

## 6. Stack
- Front: React 18 + TypeScript + Vite, com A-Frame/MindAR.
- Back: Java 21 + Spring Boot 3, Maven, Spring Data JPA, Flyway.
- Banco: PostgreSQL 17 (uma tabela).
- Docker Compose com dois serviços: `db` (Postgres) e `app` (Spring Boot, que serve
  o site React, a API e os áudios no mesmo endereço).

## 7. Banco
Uma tabela, criada e populada via Flyway:
```sql
CREATE TABLE artwork (
  id           BIGSERIAL PRIMARY KEY,
  target_index SMALLINT     NOT NULL UNIQUE,
  slug         VARCHAR(80)  NOT NULL UNIQUE,
  title        VARCHAR(200) NOT NULL,
  artist       VARCHAR(200) NOT NULL,
  story        TEXT         NOT NULL,
  audio_file   VARCHAR(255)
);
```

## 8. API
| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/artworks` | Lista as obras (o front carrega uma vez ao abrir) |
| POST | `/api/artworks/{id}/tts` | Regera o áudio da obra; exige header `X-Admin-Token` = `ADMIN_TOKEN` (401 sem ele; sem `ADMIN_TOKEN` configurado, fica desativado) |
| GET | `/actuator/health` | Health check |

```json
[{ "id": 1, "targetIndex": 0, "title": "A Grande Onda de Kanagawa",
   "artist": "Katsushika Hokusai, c. 1831", "story": "...",
   "audioUrl": "/media/audio/grande-onda-220c752d.mp3" }]
```
- O nome do MP3 leva os 8 primeiros hex do SHA-256 do texto: cache imutável no
  navegador, e na inicialização o back-end regera sozinho o áudio de obras cujo texto
  mudou no banco (o arquivo antigo é apagado).
- `/media/audio/*` é servido pelo `ResourceHandler` do Spring (HTTP Range/206, exigido pelo Safari).

## 9. Observações técnicas
- **HTTPS:** a câmera exige HTTPS. O Spring roda em HTTP e, para o celular, usa-se
  **Cloudflare Quick Tunnel**, rodado pela imagem Docker, sem instalar nada
  (`docker run --rm --network host cloudflare/cloudflared tunnel --url http://localhost:8080`),
  que gera uma URL `https://...trycloudflare.com` válida. O QR code aponta para ela.
- **Cena isolada:** a cena A-Frame/MindAR é injetada num `div` via `ref`; o React não
  gerencia os elementos da cena. A página da câmera é carregada sob demanda
  (`React.lazy`); A-Frame/MindAR só **executam** depois do toque no botão.
  Ao fechar, parar o MindAR e a câmera.
- **Carregamento rápido** (medido em 4G simulado: de 6,3 s para 2,0 s até a câmera
  ficar pronta):
  - depois que a tela inicial aparece, os scripts de RA e o `targets.mind` já começam
    a baixar em segundo plano (sem executar);
  - os scripts baixam em paralelo (`async = false` mantém a ordem de execução);
  - o `targets.mind` é baixado pelo app e passado ao MindAR como blob URL (senão o
    MindAR só o pede depois que a câmera abre);
  - os ~1,3 s restantes são o MindAR preparando o reconhecimento no aparelho (não dá
    para reduzir sem alterar a biblioteca).
  - **No Spring:** compressão gzip ligada para JS e `application/octet-stream`
    (os scripts caem de 3,1 MB para ~0,7 MB) e `Cache-Control` com `max-age` em
    `/ar/*`, `/fonts/*` e `/assets/*`, para o pré-carregamento ser reaproveitado.
- **Texto com acentos:** usar **`aframe-troika-text`** (versão exata, compatível com
  A-Frame 1.1–1.7). Ele desenha o texto a partir de uma fonte comum (`.woff`/`.ttf`),
  então acentos funcionam direto, sem gerar fonte especial.
  (A alternativa — fonte MSDF do A-Frame — exige gerar um arquivo de fonte com os
  caracteres acentuados usando `msdf-bmfont-xml`; mais trabalho para o mesmo resultado.)
- **Áudio no iOS:** usar um único elemento `<audio>`. No toque em "Abrir câmera",
  antes de qualquer `await`, tocar um MP3 silencioso curto e pausar; depois só
  trocar o `src` para cada narração.

## 10. Front-end (React) — organização
Boas práticas: código organizado por funcionalidade (`features/`), TypeScript estrito,
sem biblioteca de estado global (o estado cabe em hooks + props). Só vira componente
ou arquivo próprio o que é reutilizado ou isola uma biblioteca externa.

```
frontend/src/
├── main.tsx
├── App.tsx                      # alterna entre HomePage e ScanPage (estado simples, sem router)
├── pages/
│   ├── HomePage.tsx             # título + botão "Abrir câmera"
│   └── ScanPage.tsx             # (lazy) RA + narração + botão "Fechar câmera"
├── features/
│   ├── artworks/
│   │   └── artworks.ts          # tipo Artwork + fetch de /api/artworks
│   ├── ar/                      # ÚNICO lugar que conhece MindAR/A-Frame
│   │   ├── loadArScripts.ts     # injeta aframe → mindar → troika em sequência (uma vez)
│   │   ├── ArScene.tsx          # monta/desmonta a <a-scene>, rótulo em RA, emite found/lost/erro
│   │   ├── fitLabel.ts          # mantém o rótulo em RA inteiro na área livre da tela
│   │   └── cameraError.ts       # descobre por que a câmera não abriu (depois da falha)
│   └── narration/
│       └── narrator.ts          # elemento <audio> único, unlock iOS, play/toggle/stop e estado
└── styles.css
frontend/public/
├── ar/                          # aframe, mindar, troika (copiados do npm), targets.mind
├── fonts/                       # fonte .woff usada pelo troika
└── audio/silence.mp3            # desbloqueio de áudio iOS
```

## 11. Back-end (Spring Boot) — organização
```
backend/src/main/
├── java/br/edu/amf/artid/
│   ├── ArtIdApplication.java
│   ├── artwork/                 # Artwork (entity), ArtworkRepository,
│   │                            # ArtworkService, ArtworkController, ArtworkDto
│   ├── tts/                     # TtsService: ElevenLabs se houver chave, senão Piper
│   │                            # (processo local + ffmpeg); geração no startup
│   └── config/                  # WebConfig: /media/audio, fallback do SPA
└── resources/
    ├── application.yml
    └── db/migration/            # V1__create_artwork.sql, V2__seed_artworks.sql
```

## 12. Estrutura do repositório
```
art_identifier_amf/
├── specs.md
├── README.md                    # como rodar, compilar o .mind, gerar áudios, QR code
├── docker-compose.yml           # db + app
├── .env.example
├── content/targets/             # imagens-fonte do .mind
├── backend/                     # projeto Spring Boot (pom.xml, Dockerfile)
└── frontend/                    # projeto React (package.json, vite.config.ts)
```
- `backend/Dockerfile` multi-stage: build do front (`node:22-slim`, `npm ci --ignore-scripts`:
  o `canvas` só serve para compilar o `targets.mind`, que já vem pronto) → build do back
  com o front em `static/` (Maven) → imagem final `eclipse-temurin:21-jre` (Ubuntu, **não**
  alpine: o Piper precisa de glibc) com `ffmpeg`, o binário standalone do Piper
  (release 2023.11.14-2, sem Python) e o modelo da voz; roda como usuário não-root, com
  healthcheck. O compose usa a raiz como contexto para enxergar as duas pastas.
- `docker-compose.yml`: `db` + `app` (127.0.0.1:8080, volume de áudio) + `tunnel`
  (cloudflared). **`docker compose up --build` sobe tudo.**
- **QR code:** `http://localhost:8080/qr` lê a URL pública do túnel no endpoint
  `/quicktunnel` do cloudflared e mostra a URL e o QR code (SVG gerado com ZXing).
  A URL muda a cada subida do túnel.
- `.env.example`: credenciais do Postgres, `ADMIN_TOKEN`, `ELEVENLABS_API_KEY`,
  `ELEVENLABS_VOICE_ID`.
- Postgres do compose publicado em `127.0.0.1:5433` (a 5432 costuma já estar em uso
  por outro Postgres local).

## 13. Ordem de implementação
1. **Conteúdo:** 3 imagens, `targets.mind`, 3 textos.
2. **Front React:** HomePage, ScanPage com RA, texto e narração, usando dados fixos
   num arquivo local (já testável no celular via túnel com `npm run dev`).
3. **Back-end + Postgres + TTS:** compose com o banco, Flyway, `GET /api/artworks`,
   geração dos áudios; o front troca os dados fixos pela API.
4. **Integração:** Dockerfile, Spring servindo o front, túnel, QR code, README.

## 14. Critério de aceite
- `docker compose up --build` sobe tudo; com o túnel ativo, o QR code abre o site
  no celular (iPhone/Safari e Android/Chrome).
- As 3 obras são reconhecidas, o texto aparece com acentos corretos e a narração
  toca sem toque adicional, inclusive no iPhone.

### Teste automatizado com câmera falsa
- `npm run e2e` (com o back e o `npm run dev` rodando): o Chrome instalado abre o app com um
  vídeo da obra no lugar da câmera e confere RA em pé e deitado, narração bloqueada como no
  iPhone, pausar/retomar, obra fora do quadro, "Ler a história", troca de obra e os erros de
  câmera. Não substitui o celular de verdade.

### Como testar sem iPhone próprio
- Desenvolvimento: Chrome no notebook com webcam, apontando para a obra no celular.
- Safari no Mac usa o mesmo motor (WebKit) e pega boa parte dos problemas do iOS,
  mas não todos (regras de áudio e câmera do iPhone são próprias).
- Nuvens de dispositivos (BrowserStack etc.) não servem: no iPhone a câmera
  aparece preta, então não dá para testar o reconhecimento.
- **O aceite final precisa de um iPhone real** (emprestado serve).
