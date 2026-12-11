package com.evervc.devfolio.ai.guard;

import com.evervc.devfolio.shared.AppProperties;
import com.evervc.devfolio.shared.web.TooManyRequestsException;
import io.github.bucket4j.Bandwidth;
import io.github.bucket4j.Bucket;
import java.time.Duration;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

/**
 * Protege el presupuesto de tokens del chat: límite por visitante (minuto y día) y un tope global diario.
 * En memoria (una sola instancia). Si algún día hay réplicas → Bucket4j sobre PostgreSQL (ADR-0007).
 */
@Component
public class ChatGuard {

    private static final long GLOBAL_DAILY = 2_000;
    private final Map<String, Bucket> buckets = new ConcurrentHashMap<>();
    private final Bucket global = Bucket.builder()
            .addLimit(Bandwidth.builder().capacity(GLOBAL_DAILY).refillIntervally(GLOBAL_DAILY, Duration.ofDays(1)).build()).build();
    private final int perMinute;
    private final int perDay;

    public ChatGuard(AppProperties props) {
        this.perMinute = props.ai().chatRequestsPerMinute();
        this.perDay = props.ai().chatRequestsPerDay();
    }

    public void check(String visitorHash) {
        Bucket b = buckets.computeIfAbsent(visitorHash, k -> Bucket.builder()
                .addLimit(Bandwidth.builder().capacity(perMinute).refillGreedy(perMinute, Duration.ofMinutes(1)).build())
                .addLimit(Bandwidth.builder().capacity(perDay).refillIntervally(perDay, Duration.ofDays(1)).build())
                .build());
        if (!b.tryConsume(1)) throw new TooManyRequestsException("Has hecho muchas preguntas seguidas. Intenta en un momento.");
        if (!global.tryConsume(1)) throw new TooManyRequestsException("El asistente alcanzó su límite diario. Vuelve mañana.");
    }

    /** El hash del visitante rota a diario, así que basta con vaciar el mapa cada día. */
    @Scheduled(cron = "0 5 0 * * *", zone = "UTC")
    void reset() {
        buckets.clear();
    }
}
