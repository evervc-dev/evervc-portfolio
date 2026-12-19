package com.evervc.devfolio.shared.security;

import com.evervc.devfolio.shared.web.TooManyRequestsException;
import io.github.bucket4j.Bandwidth;
import io.github.bucket4j.Bucket;
import java.time.Duration;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Límite simple por visitante (hash diario) y un tope global, en memoria. Para formularios públicos de poco tráfico
 * (contacto, recomendaciones). Se vacía cada día con {@link #reset()} porque el hash del visitante rota a diario.
 */
public class RateLimiter {

    private final Map<String, Bucket> buckets = new ConcurrentHashMap<>();
    private final Bucket global;
    private final int perHour;
    private final String message;

    public RateLimiter(int perHour, int globalPerDay, String message) {
        this.perHour = perHour;
        this.message = message;
        this.global = Bucket.builder().addLimit(Bandwidth.builder().capacity(globalPerDay).refillIntervally(globalPerDay, Duration.ofDays(1)).build()).build();
    }

    public void check(String visitorHash) {
        Bucket b = buckets.computeIfAbsent(visitorHash, k -> Bucket.builder()
                .addLimit(Bandwidth.builder().capacity(perHour).refillGreedy(perHour, Duration.ofHours(1)).build()).build());
        if (!b.tryConsume(1) || !global.tryConsume(1)) throw new TooManyRequestsException(message);
    }

    public void reset() {
        buckets.clear();
    }
}
