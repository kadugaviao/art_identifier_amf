package br.edu.amf.artid.artwork;

import static java.nio.charset.StandardCharsets.UTF_8;

import br.edu.amf.artid.tts.TtsService;
import java.security.MessageDigest;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/artworks")
public class ArtworkController {

    public record ArtworkDto(long id, int targetIndex, String title, String artist, String technique, String story,
                             String audioUrl) {
        static ArtworkDto of(Artwork a) {
            String url = a.getAudioFile() == null ? null : "/media/audio/" + a.getAudioFile();
            return new ArtworkDto(a.getId(), a.getTargetIndex(), a.getTitle(), a.getArtist(), a.getTechnique(), a.getStory(),
                    url);
        }
    }

    private final ArtworkRepository repository;
    private final TtsService tts;
    private final String adminToken;

    public ArtworkController(ArtworkRepository repository, TtsService tts,
                             @Value("${app.admin-token}") String adminToken) {
        this.repository = repository;
        this.tts = tts;
        this.adminToken = adminToken;
    }

    @GetMapping
    public List<ArtworkDto> list() {
        return repository.findAllByOrderByTargetIndex().stream().map(ArtworkDto::of).toList();
    }

    /** Regera o áudio da obra (usar depois de mudar o texto no banco). */
    @PostMapping("/{id}/tts")
    public ArtworkDto regenerateAudio(@PathVariable long id,
                                      @RequestHeader(value = "X-Admin-Token", required = false) String token) {
        // O site é público pelo túnel: sem token qualquer um poderia gastar créditos de TTS.
        if (token == null || adminToken.isBlank() || !MessageDigest.isEqual(adminToken.getBytes(UTF_8), token.getBytes(UTF_8))) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "X-Admin-Token inválido");
        }
        Artwork artwork = repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Obra não encontrada"));
        return ArtworkDto.of(tts.generate(artwork));
    }
}
