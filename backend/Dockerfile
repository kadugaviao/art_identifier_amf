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
# shortcut: binário x86_64; para ARM trocar por piper_linux_aarch64.tar.gz
RUN curl -fsSL https://github.com/rhasspy/piper/releases/download/2023.11.14-2/piper_linux_x86_64.tar.gz \
    | tar -xz -C /opt \
 && mkdir -p /opt/voices \
 && V=https://huggingface.co/rhasspy/piper-voices/resolve/main/pt/pt_BR/faber/medium/pt_BR-faber-medium.onnx \
 && curl -fsSL -o /opt/voices/pt_BR-faber-medium.onnx "$V" \
 && curl -fsSL -o /opt/voices/pt_BR-faber-medium.onnx.json "$V.json"

RUN useradd --system --uid 10001 app && mkdir -p /data/audio && chown app /data/audio
COPY --from=back /back/target/art-identifier-0.1.0.jar /app/app.jar

ENV AUDIO_DIR=/data/audio \
    PIPER_BIN=/opt/piper/piper \
    PIPER_MODEL=/opt/voices/pt_BR-faber-medium.onnx
USER app
EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=3s --start-period=30s CMD curl -fs localhost:8080/actuator/health || exit 1
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
