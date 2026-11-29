package br.edu.amf.artid.artwork;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import br.edu.amf.artid.tts.TtsService;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;

/** Regerar áudio gasta crédito pago de TTS e o site é público pelo túnel: só com o X-Admin-Token certo. */
@WebMvcTest(ArtworkController.class)
@TestPropertySource(properties = "app.admin-token=segredo")
class ArtworkControllerTest {

    @Autowired MockMvc mvc;
    @MockitoBean ArtworkRepository repository;
    @MockitoBean TtsService tts;

    @Test
    void semTokenRecusa() throws Exception {
        mvc.perform(post("/api/artworks/1/tts")).andExpect(status().isUnauthorized());
        verify(tts, never()).generate(any());
    }

    @Test
    void tokenErradoRecusa() throws Exception {
        mvc.perform(post("/api/artworks/1/tts").header("X-Admin-Token", "outro"))
                .andExpect(status().isUnauthorized())
                .andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON));
        verify(tts, never()).generate(any());
    }

    @Test
    void tokenCertoComObraInexistenteDa404() throws Exception {
        when(repository.findById(99L)).thenReturn(Optional.empty());
        mvc.perform(post("/api/artworks/99/tts").header("X-Admin-Token", "segredo")).andExpect(status().isNotFound());
        verify(tts, never()).generate(any());
    }

    @Test
    void tokenCertoRegeraOAudio() throws Exception {
        Artwork obra = new Artwork("o-grito", "Texto");
        ReflectionTestUtils.setField(obra, "id", 1L);
        when(repository.findById(1L)).thenReturn(Optional.of(obra));
        when(tts.generate(obra)).thenAnswer(inv -> {
            obra.setAudioFile("o-grito-abc.mp3");
            return obra;
        });
        mvc.perform(post("/api/artworks/1/tts").header("X-Admin-Token", "segredo"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.audioUrl").value("/media/audio/o-grito-abc.mp3"));
    }
}
