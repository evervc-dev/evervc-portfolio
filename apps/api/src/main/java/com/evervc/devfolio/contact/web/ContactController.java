package com.evervc.devfolio.contact.web;

import com.evervc.devfolio.contact.application.ContactService;
import com.evervc.devfolio.contact.application.ContactService.ContactCommand;
import com.evervc.devfolio.contact.domain.ContactMessage;
import com.evervc.devfolio.shared.security.RateLimiter;
import com.evervc.devfolio.shared.security.TurnstileVerifier;
import com.evervc.devfolio.shared.security.VisitorHasher;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.web.bind.annotation.*;

@RestController
class ContactController {

    private final ContactService service;
    private final TurnstileVerifier turnstile;
    private final VisitorHasher hasher;
    /** 3 mensajes por hora y visitante, 50 al día en total: de sobra para personas, poco para spam. */
    private final RateLimiter limiter = new RateLimiter(3, 50, "Ya enviaste varios mensajes. Intenta de nuevo en un rato o escríbeme por correo.");

    ContactController(ContactService service, TurnstileVerifier turnstile, VisitorHasher hasher) {
        this.service = service;
        this.turnstile = turnstile;
        this.hasher = hasher;
    }

    @PostMapping("/api/v1/public/contact") @ResponseStatus(HttpStatus.ACCEPTED)
    void submit(@Valid @RequestBody ContactCommand c, HttpServletRequest req,
                @RequestHeader(value = "X-Turnstile-Token", required = false) String token) {
        limiter.check(hasher.hash(req));
        turnstile.verify(token, VisitorHasher.clientIp(req));
        service.submit(c);
    }

    @GetMapping("/api/v1/admin/contact") List<ContactMessage> list() { return service.list(); }
    @GetMapping("/api/v1/admin/contact/unread") Map<String, Long> unread() { return Map.of("unread", service.unread()); }
    @PutMapping("/api/v1/admin/contact/{id}/read") ContactMessage read(@PathVariable UUID id, @RequestBody Map<String, Boolean> body) {
        return service.setRead(id, Boolean.TRUE.equals(body.get("read")));
    }
    @DeleteMapping("/api/v1/admin/contact/{id}") @ResponseStatus(HttpStatus.NO_CONTENT) void delete(@PathVariable UUID id) { service.delete(id); }

    @Scheduled(cron = "0 5 0 * * *", zone = "UTC")
    void resetLimits() { limiter.reset(); }
}
