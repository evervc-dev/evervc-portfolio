package com.evervc.devfolio.auth.application;

import com.evervc.devfolio.shared.security.VisitorHasher;
import io.github.bucket4j.Bandwidth;
import io.github.bucket4j.Bucket;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.time.Duration;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

/** 10 intentos/minuto por IP en /auth/login y /auth/totp. Complementa el bloqueo por cuenta de AuthService. */
@Component
@Order(Ordered.HIGHEST_PRECEDENCE + 10)
class LoginRateLimitFilter extends OncePerRequestFilter {

    private final Map<String, Bucket> buckets = new ConcurrentHashMap<>();

    @Override
    protected boolean shouldNotFilter(HttpServletRequest req) {
        String uri = req.getRequestURI();
        return !"POST".equals(req.getMethod()) || !(uri.equals("/api/v1/auth/login") || uri.equals("/api/v1/auth/totp"));
    }

    @Override
    protected void doFilterInternal(HttpServletRequest req, HttpServletResponse res, FilterChain chain) throws ServletException, IOException {
        Bucket b = buckets.computeIfAbsent(VisitorHasher.clientIp(req), k -> Bucket.builder()
                .addLimit(Bandwidth.builder().capacity(10).refillGreedy(10, Duration.ofMinutes(1)).build()).build());
        if (!b.tryConsume(1)) {
            res.setStatus(429);
            res.setHeader("Retry-After", "60");
            return;
        }
        chain.doFilter(req, res);
    }

    @Scheduled(fixedDelay = 3_600_000)
    void cleanup() {
        buckets.clear();
    }
}
