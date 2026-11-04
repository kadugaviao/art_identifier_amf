package br.edu.amf.artid.tts;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import br.edu.amf.artid.artwork.Artwork;
import org.junit.jupiter.api.Test;

class TtsServiceTest {

    @Test
    void fileNameDependsOnlyOnSlugAndStory() {
        String name = TtsService.fileName(new Artwork("o-grito", "Texto"));
        assertTrue(name.matches("o-grito-[0-9a-f]{8}\\.mp3"), name);
        assertEquals(name, TtsService.fileName(new Artwork("o-grito", "Texto")));
        // Texto mudou => nome muda => áudio é regerado e o cache do navegador não serve o antigo.
        assertNotEquals(name, TtsService.fileName(new Artwork("o-grito", "Texto novo")));
    }
}
