package br.edu.amf.artid.tts;

import static java.nio.charset.StandardCharsets.UTF_8;

import br.edu.amf.artid.artwork.Artwork;
import br.edu.amf.artid.artwork.ArtworkRepository;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.concurrent.TimeUnit;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.core.annotation.Order;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

/** Gera a narração MP3 (mono, 64 kbps): ElevenLabs se houver chave, senão Piper local + ffmpeg. */
@Service
public class TtsService {
    private static final Logger log = LoggerFactory.getLogger(TtsService.class);
    private static final Duration PROCESS_TIMEOUT = Duration.ofMinutes(2);
    /** Ritmo de narração: um pouco mais devagar e com pausa maior entre as frases (padrão: 1.0 e 0.2 s). */
    private static final List<String> PIPER_STYLE = List.of("--length_scale", "1.1", "--sentence_silence", "0.45");
    /**
     * Grafia só para a voz (a tela mostra o texto original). O eSpeak do Piper põe a tônica de
     * "Meneghetti" no fim (me-ne-gue-TCHI); "Meneguêti" sai me-ne-GUÊ-ti.
     */
    private static final Map<String, String> PRONUNCIATION = Map.of("Meneghetti", "Meneguêti");

    private final ArtworkRepository repository;
    private final Path audioDir;
    private final String elevenLabsKey;
    private final String elevenLabsVoice;
    private final String piperBin;
    private final String piperModel;
    private final RestClient http;

    public TtsService(ArtworkRepository repository,
                      @Value("${app.audio-dir}") String audioDir,
                      @Value("${app.tts.elevenlabs-api-key}") String elevenLabsKey,
                      @Value("${app.tts.elevenlabs-voice-id}") String elevenLabsVoice,
                      @Value("${app.tts.piper-bin}") String piperBin,
                      @Value("${app.tts.piper-model}") String piperModel) {
        this.repository = repository;
        this.audioDir = Path.of(audioDir);
        this.elevenLabsKey = elevenLabsKey;
        this.elevenLabsVoice = elevenLabsVoice;
        this.piperBin = piperBin;
        this.piperModel = piperModel;
        // Sem limite, uma ElevenLabs que não responde prenderia a geração para sempre; a síntese leva segundos.
        var factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(5));
        factory.setReadTimeout(Duration.ofSeconds(60));
        this.http = RestClient.builder().requestFactory(factory).build();
    }

    /** Na inicialização, gera o áudio das obras sem áudio ou cujo texto mudou. */
    @EventListener(ApplicationReadyEvent.class)
    @Order(0) // antes do aviso de "pronto" do QrController
    public void generateMissing() {
        for (Artwork artwork : repository.findAllByOrderByTargetIndex()) {
            String expected = fileName(artwork);
            if (expected.equals(artwork.getAudioFile()) && Files.exists(audioDir.resolve(expected))) continue;
            try {
                generate(artwork);
                log.info("Áudio gerado: {}", artwork.getAudioFile());
            } catch (RuntimeException e) {
                log.warn("Sem áudio para '{}': {}", artwork.getSlug(), e.getMessage());
            }
        }
    }

    /** Gera (ou regera) o MP3 da obra e grava o nome do arquivo no banco. */
    public Artwork generate(Artwork artwork) {
        String name = fileName(artwork);
        try {
            Files.createDirectories(audioDir);
            String text = spoken(artwork.getStory());
            byte[] mp3 = elevenLabsKey.isBlank() ? piper(text) : elevenLabs(text);
            Path tmp = Files.createTempFile(audioDir, name, ".part");
            Files.write(tmp, mp3);
            Files.move(tmp, audioDir.resolve(name), StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);

            String old = artwork.getAudioFile();
            artwork.setAudioFile(name);
            repository.save(artwork);
            if (old != null && !old.equals(name)) Files.deleteIfExists(audioDir.resolve(old));
            return artwork;
        } catch (IOException e) {
            throw new IllegalStateException("Falha ao gerar áudio de " + artwork.getSlug() + ": " + e.getMessage(), e);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("Geração de áudio interrompida", e);
        }
    }

    /** O texto como a voz deve ler: com as grafias de PRONUNCIATION. */
    static String spoken(String story) {
        for (var e : PRONUNCIATION.entrySet()) story = story.replace(e.getKey(), e.getValue());
        return story;
    }

    /**
     * Hash do texto falado e do ritmo no nome: o navegador pode guardar o arquivo em cache para sempre,
     * e mudar a grafia ou o ritmo gera o áudio de novo na próxima subida.
     */
    static String fileName(Artwork artwork) {
        try {
            String input = spoken(artwork.getStory()) + "\n" + String.join(" ", PIPER_STYLE);
            byte[] hash = MessageDigest.getInstance("SHA-256").digest(input.getBytes(UTF_8));
            return artwork.getSlug() + "-" + HexFormat.of().formatHex(hash, 0, 4) + ".mp3";
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    private byte[] elevenLabs(String text) {
        return http.post()
                .uri("https://api.elevenlabs.io/v1/text-to-speech/{voice}?output_format=mp3_44100_64", elevenLabsVoice)
                .header("xi-api-key", elevenLabsKey)
                .contentType(MediaType.APPLICATION_JSON)
                .body(Map.of("text", text, "model_id", "eleven_multilingual_v2"))
                .retrieve()
                .body(byte[].class);
    }

    private byte[] piper(String text) throws IOException, InterruptedException {
        Path wav = Files.createTempFile("tts-", ".wav");
        Path mp3 = Files.createTempFile("tts-", ".mp3");
        try {
            var command = new ArrayList<>(List.of(piperBin, "-m", piperModel, "-f", wav.toString()));
            command.addAll(PIPER_STYLE);
            run(command, text);
            run(List.of("ffmpeg", "-nostdin", "-loglevel", "error", "-y", "-i", wav.toString(),
                    "-ac", "1", "-ar", "44100", "-b:a", "64k", mp3.toString()), null);
            return Files.readAllBytes(mp3);
        } finally {
            Files.deleteIfExists(wav);
            Files.deleteIfExists(mp3);
        }
    }

    private static void run(List<String> command, String stdin) throws IOException, InterruptedException {
        run(command, stdin, PROCESS_TIMEOUT);
    }

    /** Roda o comando e desiste depois do limite. Visível para o teste (com limite curto). */
    static void run(List<String> command, String stdin, Duration timeout) throws IOException, InterruptedException {
        // A saída vai para um arquivo: ler o pipe antes do waitFor prenderia aqui se o processo travasse.
        Path output = Files.createTempFile("tts-", ".log");
        try {
            Process process = new ProcessBuilder(command).redirectErrorStream(true).redirectOutput(output.toFile()).start();
            try (var in = process.getOutputStream()) {
                if (stdin != null) in.write(stdin.getBytes(UTF_8));
            }
            if (!process.waitFor(timeout.toMillis(), TimeUnit.MILLISECONDS)) {
                process.destroyForcibly();
                throw new IOException(command.get(0) + " passou de " + timeout.toSeconds() + " s e foi interrompido");
            }
            if (process.exitValue() != 0) {
                throw new IOException(command.get(0) + " falhou: " + Files.readString(output).strip());
            }
        } finally {
            Files.deleteIfExists(output);
        }
    }
}
