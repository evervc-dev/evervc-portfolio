package com.evervc.devfolio.revalidation;

import com.evervc.devfolio.blog.PostPublished;
import com.evervc.devfolio.blog.PostUnpublished;
import com.evervc.devfolio.portfolio.PortfolioChanged;
import com.evervc.devfolio.portfolio.ProjectPublished;
import com.evervc.devfolio.portfolio.ProjectUnpublished;
import com.evervc.devfolio.shared.AppProperties;
import com.evervc.devfolio.site.SiteSettingsChanged;
import com.evervc.devfolio.translation.TranslationsChanged;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import java.net.http.HttpClient;
import java.time.Duration;
import org.springframework.http.MediaType;
import org.springframework.http.client.JdkClientHttpRequestFactory;
import org.springframework.modulith.events.ApplicationModuleListener;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;

/**
 * Revalidación on-demand del frontend (Next.js ISR): cuando cambia contenido, el backend avisa a
 * POST {web}/api/revalidate con un secreto compartido y Next regenera solo las páginas afectadas.
 */
@Component
class RevalidationListener {

    private static final Logger log = LoggerFactory.getLogger(RevalidationListener.class);
    /**
     * HTTP/1.1 explícito: el HttpClient de Java intenta por defecto el upgrade h2c en http:// y el
     * servidor de Next lo corta ("header parser received no bytes"). En la red interna de Docker es http.
     */
    private final RestClient http = RestClient.builder()
            .requestFactory(new JdkClientHttpRequestFactory(HttpClient.newBuilder()
                    .version(HttpClient.Version.HTTP_1_1).connectTimeout(Duration.ofSeconds(3)).build()))
            .build();
    private final AppProperties.Web cfg;

    RevalidationListener(AppProperties props) {
        this.cfg = props.web();
        if (cfg.revalidateUrl() == null || cfg.revalidateUrl().isBlank()) {
            log.warn("WEB_REVALIDATE_URL no está definida: la web no se enterará al publicar y tardará hasta 5 min en mostrar los cambios");
        } else if (cfg.revalidateSecret() == null || cfg.revalidateSecret().isBlank()) {
            log.warn("WEB_REVALIDATE_SECRET está vacía: la web rechazará los avisos de revalidación (401)");
        }
    }

    @ApplicationModuleListener void on(PostPublished e) { send(List.of("posts", "post:" + e.locale() + ":" + e.slug())); }
    @ApplicationModuleListener void on(PostUnpublished e) { send(List.of("posts", "post:" + e.locale() + ":" + e.slug())); }
    @ApplicationModuleListener void on(ProjectPublished e) { send(List.of("portfolio", "project:" + e.slug())); }
    @ApplicationModuleListener void on(ProjectUnpublished e) { send(List.of("portfolio", "project:" + e.slug())); }
    @ApplicationModuleListener void on(PortfolioChanged e) { send(List.of("portfolio")); }
    /** Los ajustes afectan al layout (pie, metadatos): todas las páginas leen la etiqueta "site". */
    @ApplicationModuleListener void on(SiteSettingsChanged e) { send(List.of("site")); }
    @ApplicationModuleListener void on(TranslationsChanged e) { send(List.of("portfolio", "site")); }

    void send(List<String> tags) {
        if (cfg.revalidateUrl() == null || cfg.revalidateUrl().isBlank()) return;
        try {
            http.post().uri(cfg.revalidateUrl()).contentType(MediaType.APPLICATION_JSON)
                    .header("Authorization", "Bearer " + cfg.revalidateSecret())
                    .body(Map.of("tags", tags)).retrieve().toBodilessEntity();
        } catch (Exception ex) {
            // No relanzamos: un frontend caído no debe bloquear el registro de eventos; ISR igual expira por tiempo.
            log.warn("No se pudo revalidar {}: {}", tags, ex.getMessage());
        }
    }
}
