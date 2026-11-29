package br.edu.amf.artid.artwork;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.edu.amf.artid.tts.TtsService;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;

/** ADMIN_TOKEN vazio desliga o recurso: nenhum token entra, nem o que valeria com ele configurado. */
@WebMvcTest(ArtworkController.class)
@TestPropertySource(properties = "app.admin-token=")
class ArtworkControllerSemTokenTest {

    @Autowired MockMvc mvc;
    @MockitoBean ArtworkRepository repository;
    @MockitoBean TtsService tts;

    @Test
    void recusaQualquerToken() throws Exception {
        Artwork obra = new Artwork("o-grito", "Texto");
        ReflectionTestUtils.setField(obra, "id", 1L);
        when(repository.findById(1L)).thenReturn(Optional.of(obra));
        for (String token : new String[] {"", "segredo"}) {
            mvc.perform(post("/api/artworks/1/tts").header("X-Admin-Token", token)).andExpect(status().isUnauthorized());
        }
        verify(tts, never()).generate(any());
    }
}
