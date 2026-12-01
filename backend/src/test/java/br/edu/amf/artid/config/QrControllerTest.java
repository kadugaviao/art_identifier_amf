package br.edu.amf.artid.config;

import static java.nio.charset.StandardCharsets.UTF_8;
import static org.assertj.core.api.Assertions.assertThat;

import com.sun.net.httpserver.HttpServer;
import java.net.InetSocketAddress;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;

@ExtendWith(OutputCaptureExtension.class)
class QrControllerTest {

    @Test
    void avisoNoLogTrazOsDoisLinksQuandoOTunelResponde(CapturedOutput output) throws Exception {
        // Simula o /quicktunnel do cloudflared.
        HttpServer tunnel = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        tunnel.createContext("/quicktunnel", exchange -> {
            byte[] body = "{\"hostname\":\"abc-def.trycloudflare.com\"}".getBytes(UTF_8);
            exchange.sendResponseHeaders(200, body.length);
            exchange.getResponseBody().write(body);
            exchange.close();
        });
        tunnel.start();
        try {
            String metrics = "http://127.0.0.1:" + tunnel.getAddress().getPort() + "/quicktunnel";
            new QrController(metrics, 9090).startAnnouncer().join(10_000);
            assertThat(output.getOut())
                    .contains("http://localhost:9090/qr")
                    .contains("https://abc-def.trycloudflare.com");
        } finally {
            tunnel.stop(0);
        }
    }
}
