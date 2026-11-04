package br.edu.amf.artid.config;

import java.nio.file.Path;
import java.time.Duration;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.CacheControl;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

@Configuration
public class WebConfig implements WebMvcConfigurer {
    // Arquivos com hash no nome nunca mudam; os demais podem mudar ao recompilar.
    private static final CacheControl IMMUTABLE = CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable();
    private static final CacheControl ONE_DAY = CacheControl.maxAge(Duration.ofDays(1)).cachePublic();

    private final String audioDir;

    public WebConfig(@Value("${app.audio-dir}") String audioDir) {
        this.audioDir = audioDir;
    }

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        // Servido pelo ResourceHandler (suporta HTTP Range, exigido pelo Safari/iOS para áudio).
        registry.addResourceHandler("/media/audio/**")
                .addResourceLocations("file:" + Path.of(audioDir).toAbsolutePath().normalize() + "/")
                .setCacheControl(IMMUTABLE);
        registry.addResourceHandler("/assets/**").addResourceLocations("classpath:/static/assets/").setCacheControl(IMMUTABLE);
        registry.addResourceHandler("/ar/**").addResourceLocations("classpath:/static/ar/").setCacheControl(ONE_DAY);
        registry.addResourceHandler("/fonts/**").addResourceLocations("classpath:/static/fonts/").setCacheControl(ONE_DAY);
    }
}
