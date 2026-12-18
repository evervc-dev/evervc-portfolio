package com.evervc.devfolio.portfolio.application;

import com.evervc.devfolio.portfolio.domain.Recommendation;
import com.evervc.devfolio.portfolio.domain.RecommendationInvite;
import com.evervc.devfolio.portfolio.domain.RecommendationInviteRepository;
import com.evervc.devfolio.portfolio.domain.RecommendationRepository;
import com.evervc.devfolio.shared.security.SecretCipher;
import com.evervc.devfolio.shared.web.Constraints;
import com.evervc.devfolio.shared.web.GoneException;
import com.evervc.devfolio.shared.web.NotFoundException;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Invitaciones privadas para recomendaciones: el dueño crea un enlace de un solo uso (30 días) y se lo envía a quien
 * quiera; esa persona escribe la recomendación, que entra pendiente hasta que el dueño la aprueba.
 */
@Service
@Transactional
public class RecommendationInviteService {

    public static final Duration TTL = Duration.ofDays(30);
    private static final SecureRandom RANDOM = new SecureRandom();

    private final RecommendationInviteRepository invites;
    private final RecommendationRepository recommendations;
    private final PortfolioService portfolio;
    private final Clock clock;

    public RecommendationInviteService(RecommendationInviteRepository invites, RecommendationRepository recommendations,
                                       PortfolioService portfolio, Clock clock) {
        this.invites = invites;
        this.recommendations = recommendations;
        this.portfolio = portfolio;
        this.clock = clock;
    }

    public record InviteCommand(
            @NotBlank(message = "Escribe a quién se la pides") @Size(max = 120, message = "Máximo 120 caracteres") String recipientName,
            @Size(max = 500, message = "Máximo 500 caracteres") String message) {}

    /** El token en claro solo existe en esta respuesta: después no se puede recuperar. */
    public record Created(RecommendationInvite invite, String token) {}

    public record SubmitCommand(
            @NotBlank(message = "Escribe tu nombre") @Size(max = 120, message = "Máximo 120 caracteres") String authorName,
            @Size(max = 160, message = "Máximo 160 caracteres") String authorTitle,
            @Size(max = 160, message = "Máximo 160 caracteres") String authorOrg,
            @NotNull(message = "Elige cómo se conocen") Recommendation.Relationship relationship,
            @NotBlank(message = "Escribe la recomendación") @Size(min = 40, max = 1500, message = "Entre 40 y 1500 caracteres") String quote,
            @NotBlank(message = "Escribe tu correo") @Email(message = "Escribe un correo válido") @Size(max = 254, message = "Máximo 254 caracteres") String authorEmail,
            @Size(max = 500, message = "Máximo 500 caracteres") @Pattern(regexp = Constraints.HTTP_URL, message = Constraints.HTTP_URL_MSG) String sourceUrl,
            @AssertTrue(message = "Necesitamos tu permiso para publicarla") boolean consent,
            /** Trampa para bots: un campo oculto que una persona nunca rellena. */
            String website) {
        public SubmitCommand {
            authorTitle = blankToNull(authorTitle);
            authorOrg = blankToNull(authorOrg);
            sourceUrl = blankToNull(sourceUrl);
        }
    }

    /** Lo que ve la persona invitada: a quién recomienda y el mensaje del dueño. */
    public record PublicInvite(String recipientName, String message, String ownerName, String ownerRole, Instant expiresAt) {}

    public Created create(InviteCommand c) {
        byte[] raw = new byte[32];
        RANDOM.nextBytes(raw);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(raw);
        Instant now = clock.instant();
        RecommendationInvite invite = invites.save(new RecommendationInvite(hash(token), c.recipientName().strip(), blankToNull(c.message()), now, now.plus(TTL)));
        return new Created(invite, token);
    }

    @Transactional(readOnly = true)
    public List<RecommendationInvite> list() {
        return invites.findAllByOrderByCreatedAtDesc();
    }

    /** Eliminar la invitación anula el enlace (si aún no se usó). La recomendación recibida, si la hay, se conserva. */
    public void delete(UUID id) {
        invites.deleteById(id);
    }

    @Transactional(readOnly = true)
    public PublicInvite view(String token) {
        RecommendationInvite i = usable(invites.findByTokenHash(hash(token)).orElse(null));
        var p = portfolio.profile();
        return new PublicInvite(i.getRecipientName(), i.getMessage(), p.getFullName(),
                p.getRole() == null ? null : p.getRole().get("es"), i.getExpiresAt());
    }

    /** Crea la recomendación pendiente y gasta el enlace, en la misma transacción. Devuelve false si era un bot. */
    public boolean submit(String token, SubmitCommand c) {
        RecommendationInvite i = usable(invites.findForUpdateByTokenHash(hash(token)).orElse(null));
        if (c.website() != null && !c.website().isBlank()) return false;
        Instant now = clock.instant();
        Recommendation r = recommendations.save(Recommendation.fromInvite(c.authorName().strip(), c.authorTitle(), c.authorOrg(), c.relationship(),
                c.quote().strip(), c.authorEmail().strip().toLowerCase(), c.sourceUrl(), now));
        i.use(r.getId(), now);
        return true;
    }

    private RecommendationInvite usable(RecommendationInvite i) {
        if (i == null) throw new NotFoundException("Este enlace no existe. Revisa que esté completo o pide uno nuevo.");
        return switch (i.state(clock.instant())) {
            case USED -> throw new GoneException("Este enlace ya se usó. ¡Gracias por tu recomendación!");
            case EXPIRED -> throw new GoneException("Este enlace caducó. Pide uno nuevo a quien te lo envió.");
            case ACTIVE -> i;
        };
    }

    static String hash(String token) {
        return HexFormat.of().formatHex(SecretCipher.sha256(token == null ? "" : token));
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.strip();
    }
}
