package br.edu.amf.artid.tts;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTimeoutPreemptively;
import static org.junit.jupiter.api.Assertions.assertTrue;

import br.edu.amf.artid.artwork.Artwork;
import java.io.IOException;
import java.time.Duration;
import java.util.List;
import org.junit.jupiter.api.Test;

class TtsServiceTest {

    @Test
    void fileNameDependsOnlyOnSlugAndStory() {
        String name = TtsService.fileName(new Artwork("fiori", "Texto"));
        assertTrue(name.matches("fiori-[0-9a-f]{8}\\.mp3"), name);
        assertEquals(name, TtsService.fileName(new Artwork("fiori", "Texto")));
        // Texto mudou => nome muda => áudio é regerado e o cache do navegador não serve o antigo.
        assertNotEquals(name, TtsService.fileName(new Artwork("fiori", "Texto novo")));
    }

    @Test
    void vozLeMeneghettiComATonicaCertaSemMudarOTextoDaTela() {
        assertEquals("Antonio Meneguêti pintou.", TtsService.spoken("Antonio Meneghetti pintou."));
    }

    @Test
    void processoTravadoEInterrompidoNoLimite() {
        // Antes, a leitura da saída esperava o processo terminar e o limite nunca valia.
        IOException e = assertTimeoutPreemptively(Duration.ofSeconds(5), () -> assertThrows(IOException.class,
                () -> TtsService.run(List.of("sleep", "30"), null, Duration.ofMillis(300))));
        assertTrue(e.getMessage().contains("passou de"), e.getMessage());
    }

    @Test
    void processoQueFalhaDevolveASaidaDele() {
        IOException e = assertThrows(IOException.class,
                () -> TtsService.run(List.of("sh", "-c", "echo voz inexistente; exit 3"), null, Duration.ofSeconds(5)));
        assertTrue(e.getMessage().contains("voz inexistente"), e.getMessage());
    }
}
