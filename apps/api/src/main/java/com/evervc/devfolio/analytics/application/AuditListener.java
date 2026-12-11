package com.evervc.devfolio.analytics.application;

import com.evervc.devfolio.ai.ChatQuestionAsked;
import com.evervc.devfolio.analytics.domain.AuditRepository;
import com.evervc.devfolio.auth.LoginAttempted;
import java.text.Normalizer;
import java.time.Duration;
import java.time.Instant;
import java.util.Locale;
import java.util.stream.Collectors;
import org.springframework.modulith.events.ApplicationModuleListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
class AuditListener {

    private static final Duration RETENTION = Duration.ofDays(180);
    private final AuditRepository audit;

    AuditListener(AuditRepository audit) {
        this.audit = audit;
    }

    @ApplicationModuleListener
    void on(ChatQuestionAsked e) {
        String sources = e.sources().stream()
                .map(s -> "{\"type\":\"%s\",\"slug\":\"%s\"}".formatted(json(s.type()), json(s.slug())))
                .collect(Collectors.joining(",", "[", "]"));
        audit.saveChat(e.sessionId(), e.locale(), e.question(), normalize(e.question()), sources, e.answered(), e.at());
    }

    @ApplicationModuleListener
    void on(LoginAttempted e) {
        audit.saveLogin(e.email(), e.success(), e.stage(), e.reason(), e.visitorHash(), e.at());
    }

    /** Minimización de datos: la auditoría se conserva 180 días. */
    @Scheduled(cron = "0 30 3 * * *", zone = "UTC")
    void purge() {
        audit.purgeOlderThan(Instant.now().minus(RETENTION));
    }

    /** Agrupa preguntas casi iguales: minúsculas, sin acentos ni signos. */
    static String normalize(String q) {
        String n = Normalizer.normalize(q, Normalizer.Form.NFD).replaceAll("\\p{M}", "");
        return n.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9 ]", " ").replaceAll("\\s+", " ").trim();
    }

    private static String json(String s) {
        return s == null ? "" : s.replace("\\", "\\\\").replace("\"", "\\\"");
    }
}
