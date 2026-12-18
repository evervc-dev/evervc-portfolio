package com.evervc.devfolio.portfolio.web;

import com.evervc.devfolio.portfolio.application.RecommendationInviteService;
import com.evervc.devfolio.portfolio.application.RecommendationInviteService.InviteCommand;
import com.evervc.devfolio.portfolio.application.RecommendationInviteService.PublicInvite;
import com.evervc.devfolio.portfolio.application.RecommendationInviteService.SubmitCommand;
import com.evervc.devfolio.portfolio.domain.RecommendationInvite;
import com.evervc.devfolio.shared.security.RateLimiter;
import com.evervc.devfolio.shared.security.TurnstileVerifier;
import com.evervc.devfolio.shared.security.VisitorHasher;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.web.bind.annotation.*;

@RestController
class RecommendationInviteController {

    private final RecommendationInviteService service;
    private final TurnstileVerifier turnstile;
    private final VisitorHasher hasher;
    private final Clock clock;
    private final RateLimiter limiter = new RateLimiter(5, 100, "Demasiados intentos seguidos. Intenta de nuevo en un rato.");

    RecommendationInviteController(RecommendationInviteService service, TurnstileVerifier turnstile, VisitorHasher hasher, Clock clock) {
        this.service = service;
        this.turnstile = turnstile;
        this.hasher = hasher;
        this.clock = clock;
    }

    /** Vista para el panel: nunca incluye el token (solo existe al crearla). */
    record InviteView(UUID id, String recipientName, String message, Instant createdAt, Instant expiresAt, Instant usedAt,
                      UUID recommendationId, RecommendationInvite.State state) {}

    record CreatedView(InviteView invite, String token) {}

    private InviteView view(RecommendationInvite i) {
        return new InviteView(i.getId(), i.getRecipientName(), i.getMessage(), i.getCreatedAt(), i.getExpiresAt(), i.getUsedAt(),
                i.getRecommendationId(), i.state(clock.instant()));
    }

    @GetMapping("/api/v1/admin/portfolio/recommendation-invites")
    List<InviteView> list() { return service.list().stream().map(this::view).toList(); }

    @PostMapping("/api/v1/admin/portfolio/recommendation-invites") @ResponseStatus(HttpStatus.CREATED)
    CreatedView create(@Valid @RequestBody InviteCommand c) {
        var created = service.create(c);
        return new CreatedView(view(created.invite()), created.token());
    }

    @DeleteMapping("/api/v1/admin/portfolio/recommendation-invites/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    void delete(@PathVariable UUID id) { service.delete(id); }

    @GetMapping("/api/v1/public/recommendation-invites/{token}")
    PublicInvite get(@PathVariable String token, HttpServletRequest req) {
        limiter.check(hasher.hash(req));
        return service.view(token);
    }

    @PostMapping("/api/v1/public/recommendation-invites/{token}") @ResponseStatus(HttpStatus.ACCEPTED)
    void submit(@PathVariable String token, @Valid @RequestBody SubmitCommand c, HttpServletRequest req,
                @RequestHeader(value = "X-Turnstile-Token", required = false) String turnstileToken) {
        limiter.check(hasher.hash(req));
        turnstile.verify(turnstileToken, VisitorHasher.clientIp(req));
        service.submit(token, c);
    }

    @Scheduled(cron = "0 5 0 * * *", zone = "UTC")
    void resetLimits() { limiter.reset(); }
}
