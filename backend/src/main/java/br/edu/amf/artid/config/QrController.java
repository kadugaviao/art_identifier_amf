package br.edu.amf.artid.config;

import com.google.zxing.BarcodeFormat;
import com.google.zxing.EncodeHintType;
import com.google.zxing.WriterException;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import java.time.Duration;
import java.util.Map;
import java.util.regex.Pattern;
import org.springframework.beans.factory.annotation.Value;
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
    // Só aceita o formato do Quick Tunnel: evita injetar qualquer coisa no HTML.
    private static final Pattern HOSTNAME = Pattern.compile("[a-z0-9-]+\\.trycloudflare\\.com");

    private final String metricsUrl;
    private final RestClient http;

    public QrController(@Value("${app.tunnel-metrics-url}") String metricsUrl) {
        this.metricsUrl = metricsUrl;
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
