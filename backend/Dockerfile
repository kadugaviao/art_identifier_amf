# Build a partir da raiz do repositório: docker compose build (context: .)

# 1. Front: build do React (Vite) + scripts de RA copiados do npm
FROM node:22-slim AS front
WORKDIR /front
COPY frontend/package.json frontend/package-lock.json ./
COPY frontend/scripts ./scripts
# --ignore-scripts: pula o canvas (só usado para compilar o targets.mind, que já vem pronto)
RUN npm ci --ignore-scripts && node scripts/copy-ar.mjs
COPY frontend ./
RUN npm run build

# 2. Back: jar do Spring Boot com o front em static/
FROM maven:3.9-eclipse-temurin-21 AS back
WORKDIR /back
COPY backend/pom.xml ./
RUN mvn -q dependency:go-offline
COPY backend/src ./src
COPY --from=front /front/dist ./src/main/resources/static
RUN mvn -q -DskipTests package

# 3. Runtime: JRE + ffmpeg + Piper (voz local) — Ubuntu, não alpine: o Piper precisa de glibc
FROM eclipse-temurin:21-jre
RUN apt-get update \
 && apt-get install -y --no-install-recommends ffmpeg \
 && rm -rf /var/lib/apt/lists/*
# shortcut: binário x86_64; para ARM trocar por piper_linux_aarch64.tar.gz (e o hash)
# A voz vem da tag v1.0.0 (não do main): o main passou a ter vozes do Piper 1.5, que o Piper 1.2 daqui não lê.
# Hashes conferidos: a voz bate com o publicado no Hugging Face; o Piper (o GitHub não publica hash dessa
# versão) é o do download de 29/11/2026. Se a origem trocar o arquivo, o build para aqui.
RUN mkdir -p /opt/voices \
 && V=https://huggingface.co/rhasspy/piper-voices/resolve/v1.0.0/pt/pt_BR/faber/medium/pt_BR-faber-medium.onnx \
 && curl -fsSL -o /tmp/piper.tar.gz https://github.com/rhasspy/piper/releases/download/2023.11.14-2/piper_linux_x86_64.tar.gz \
 && curl -fsSL -o /opt/voices/pt_BR-faber-medium.onnx "$V" \
 && curl -fsSL -o /opt/voices/pt_BR-faber-medium.onnx.json "$V.json" \
 && printf '%s  %s\n' \
      a50cb45f355b7af1f6d758c1b360717877ba0a398cc8cbe6d2a7a3a26e225992 /tmp/piper.tar.gz \
      858555e3a064209c57088fe6bd70c4c3dc54d03eaa00c45d5ecaf43a33f95aa7 /opt/voices/pt_BR-faber-medium.onnx \
      7e694de195ae3fc36dd732c445eb04fb49b649854893cb5506b978f0d50a1d6f /opt/voices/pt_BR-faber-medium.onnx.json \
    | sha256sum -c - \
 && tar -xzf /tmp/piper.tar.gz -C /opt \
 && rm /tmp/piper.tar.gz

RUN useradd --system --uid 10001 app && mkdir -p /data/audio && chown app /data/audio
COPY --from=back /back/target/art-identifier-0.1.0.jar /app/app.jar

ENV AUDIO_DIR=/data/audio \
    PIPER_BIN=/opt/piper/piper \
    PIPER_MODEL=/opt/voices/pt_BR-faber-medium.onnx
USER app
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=3s --start-period=30s CMD curl -fs localhost:8080/actuator/health || exit 1
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
