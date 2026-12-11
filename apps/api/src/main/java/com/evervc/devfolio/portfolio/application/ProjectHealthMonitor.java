package com.evervc.devfolio.portfolio.application;

import com.evervc.devfolio.portfolio.ContentStatus;
import com.evervc.devfolio.portfolio.domain.Project;
import com.evervc.devfolio.portfolio.domain.ProjectRepository;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

/**
 * "Estado en vivo" de los proyectos. El backend hace el healthcheck cada 5 minutos y guarda el resultado
 * en memoria: el visitante nunca llama directo a tus servicios (no se exponen URLs internas ni se amplifica tráfico).
 */
@Service
public class ProjectHealthMonitor {

    public enum State { UP, DEGRADED, DOWN, UNKNOWN }
    public record Health(State state, long latencyMs, Instant checkedAt) {}

    private static final Duration TIMEOUT = Duration.ofSeconds(5);
    private static final long SLOW_MS = 1500;
    private final ProjectRepository projects;
    private final Map<String, Health> cache = new ConcurrentHashMap<>();
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(TIMEOUT).followRedirects(HttpClient.Redirect.NEVER).build();

    public ProjectHealthMonitor(ProjectRepository projects) {
        this.projects = projects;
    }

    public Health healthOf(String slug) {
        return cache.getOrDefault(slug, new Health(State.UNKNOWN, 0, null));
    }

    @Scheduled(initialDelay = 30_000, fixedDelay = 300_000)
    public void refresh() {
        for (Project p : projects.findByStatusOrderByDisplayOrderAsc(ContentStatus.PUBLISHED)) {
            if (p.getHealthUrl() == null || p.getHealthUrl().isBlank()) continue;
            cache.put(p.getSlug(), probe(p.getHealthUrl()));
        }
    }

    Health probe(String url) {
        long start = System.nanoTime();
        try {
            HttpRequest req = HttpRequest.newBuilder(URI.create(url)).timeout(TIMEOUT).GET().header("User-Agent", "evervc-status/1.0").build();
            int code = http.send(req, HttpResponse.BodyHandlers.discarding()).statusCode();
            long ms = (System.nanoTime() - start) / 1_000_000;
            State state = code >= 200 && code < 300 ? (ms > SLOW_MS ? State.DEGRADED : State.UP) : State.DOWN;
            return new Health(state, ms, Instant.now());
        } catch (Exception e) {
            if (e instanceof InterruptedException) Thread.currentThread().interrupt();
            return new Health(State.DOWN, (System.nanoTime() - start) / 1_000_000, Instant.now());
        }
    }
}
