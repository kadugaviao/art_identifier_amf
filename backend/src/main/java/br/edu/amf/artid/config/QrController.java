package br.edu.amf.artid.config;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.EncodeHintType;
import com.google.zxing.WriterException;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import java.time.Duration;
import java.util.Map;
import java.util.regex.Pattern;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;

/** Página /qr: URL pública do túnel (lida do cloudflared) e QR code para o celular. */
@RestController
public class QrController {
    private static final Logger log = LoggerFactory.getLogger(QrController.class);
    // Só aceita o formato do Quick Tunnel: evita injetar qualquer coisa no HTML.
    private static final Pattern HOSTNAME = Pattern.compile("[a-z0-9-]+\\.trycloudflare\\.com");

    private final String metricsUrl;
    private final String qrPage;
    private final RestClient http;

    public QrController(@Value("${app.tunnel-metrics-url}") String metricsUrl,
                        @Value("${app.host-port}") int hostPort) {
        this.metricsUrl = metricsUrl;
        this.qrPage = "http://localhost:" + hostPort + "/qr";
        var factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(Duration.ofSeconds(2));
        factory.setReadTimeout(Duration.ofSeconds(2));
        this.http = RestClient.builder().requestFactory(factory).build();
    }

    @GetMapping(value = "/qr", produces = MediaType.TEXT_HTML_VALUE)
    public ResponseEntity<String> qr() throws WriterException {
        String hostname = tunnelHostname();
        if (hostname == null) {
            return ResponseEntity.status(HttpStatus.SERVICE_UNAVAILABLE)
                    .body(page("<p>O túnel HTTPS ainda não está pronto. Recarregue em alguns segundos.</p>"));
        }
        String url = "https://" + hostname;
        return ResponseEntity.ok(page("<p><a href=\"" + url + "\">" + url + "</a></p>" + svg(url)));
    }

    /**
     * Mostra os links num destaque no log (o terminal do docker compose) quando o túnel fica pronto.
     * Roda depois da geração dos áudios (TtsService tem @Order(0)): "pronto" quer dizer com narração.
     */
    @EventListener(ApplicationReadyEvent.class)
    public void announce() {
        if (!metricsUrl.isBlank()) startAnnouncer();
    }

    /** Visível para o teste, que espera a thread terminar. */
    Thread startAnnouncer() {
        return Thread.ofVirtual().name("qr-banner").start(() -> {
            for (int i = 0; i < 60; i++) { // ~2 min: o túnel costuma subir em segundos
                String hostname = tunnelHostname();
                if (hostname != null) {
                    log.info(banner("https://" + hostname));
                    return;
                }
                try {
                    Thread.sleep(2000);
                } catch (InterruptedException e) {
                    return;
                }
            }
            log.warn("O túnel HTTPS ainda não respondeu. Abra {} daqui a pouco.", qrPage);
        });
    }

    private String banner(String publicUrl) {
        String line = "=".repeat(72);
        return "\n\n" + line + "\n"
                + "  PRONTO! No notebook, abra o QR code:  " + qrPage + "\n"
                + "  Link para o celular:                  " + publicUrl + "\n"
                + "  (o link muda toda vez que o sistema sobe)\n"
                + line + "\n";
    }

    private String tunnelHostname() {
        if (metricsUrl.isBlank()) return null;
        try {
            // Resposta: {"hostname":"xxx.trycloudflare.com"} (com Content-Type text/plain).
            String body = http.get().uri(metricsUrl).retrieve().body(String.class);
            var match = HOSTNAME.matcher(body == null ? "" : body);
            return match.find() ? match.group() : null;
        } catch (RestClientException e) {
            return null; // túnel ainda subindo
        }
    }

    private static String svg(String text) throws WriterException {
        BitMatrix m = new QRCodeWriter().encode(text, BarcodeFormat.QR_CODE, 0, 0, Map.of(EncodeHintType.MARGIN, 2));
        StringBuilder path = new StringBuilder();
        for (int y = 0; y < m.getHeight(); y++)
            for (int x = 0; x < m.getWidth(); x++)
                if (m.get(x, y)) path.append('M').append(x).append(' ').append(y).append("h1v1h-1z");
        return "<svg viewBox=\"0 0 " + m.getWidth() + " " + m.getHeight() + "\" width=\"360\" height=\"360\""
                + " shape-rendering=\"crispEdges\"><rect width=\"100%\" height=\"100%\" fill=\"#fff\"/>"
                + "<path d=\"" + path + "\"/></svg>";
    }

    private static String page(String body) {
        return "<!doctype html><html lang=\"pt-BR\"><meta charset=\"utf-8\">"
                + "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\"><title>QR code — Obras AMF</title>"
                + "<body style=\"font-family:system-ui;text-align:center;padding:24px\">"
                + "<h1>Aponte a câmera do celular</h1>" + body + "</body></html>";
    }
}
