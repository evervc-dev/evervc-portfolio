package com.evervc.devfolio.auth.application;

import com.evervc.devfolio.auth.LoginAttempted;
import com.evervc.devfolio.auth.domain.AdminUser;
import com.evervc.devfolio.auth.domain.AdminUserRepository;
import com.evervc.devfolio.shared.AppProperties;
import com.evervc.devfolio.shared.security.SecretCipher;
import io.jsonwebtoken.Claims;
import java.time.Clock;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Caso de uso de login en dos pasos: contraseña → código TOTP.
 * El 2FA es obligatorio salvo en local con {@code APP_MFA_REQUIRED=false}; esa opción se rechaza al arrancar
 * si las cookies son {@code Secure} (producción, HTTPS), así que no puede quedar desactivado en producción por error.
 */
@Service
public class AuthService {

    static final int MAX_ATTEMPTS = 5;
    static final long LOCK_MINUTES = 15;
    private static final Logger log = LoggerFactory.getLogger(AuthService.class);
    /** Hash de un valor aleatorio: iguala el tiempo de respuesta cuando el email no existe. */
    private final String dummyHash;

    private final AdminUserRepository users;
    private final PasswordEncoder encoder;
    private final TotpService totp;
    private final JwtService jwt;
    private final SecretCipher cipher;
    private final ApplicationEventPublisher events;
    private final Clock clock;
    private final boolean mfaRequired;

    public AuthService(AdminUserRepository users, PasswordEncoder encoder, TotpService totp, JwtService jwt,
                       SecretCipher cipher, ApplicationEventPublisher events, Clock clock, AppProperties props) {
        this.mfaRequired = props.security().mfaRequired();
        if (!mfaRequired && props.security().cookieSecure()) {
            throw new IllegalStateException("APP_MFA_REQUIRED=false solo se permite en local (APP_COOKIE_SECURE=false). "
                    + "En producción el 2FA es obligatorio.");
        }
        if (!mfaRequired) {
            log.warn("2FA DESACTIVADO (APP_MFA_REQUIRED=false): el panel entra solo con contraseña. Úsalo únicamente en local.");
        }
        this.users = users;
        this.encoder = encoder;
        this.totp = totp;
        this.jwt = jwt;
        this.cipher = cipher;
        this.events = events;
        this.clock = clock;
        this.dummyHash = encoder.encode(UUID.randomUUID().toString());
    }

    public sealed interface PasswordStep {
        record Rejected(String reason) implements PasswordStep {}
        record TotpRequired(String challenge) implements PasswordStep {}
        record TotpSetup(String challenge, String otpauthUri, String secret) implements PasswordStep {}
        /** Solo en local con el 2FA desactivado: la contraseña basta y se emite la sesión. */
        record Authenticated(String sessionToken) implements PasswordStep {}
    }

    @Transactional
    public PasswordStep verifyPassword(String email, String password, String visitorHash) {
        Instant now = clock.instant();
        Optional<AdminUser> found = users.findByEmailIgnoreCase(email);
        if (found.isEmpty()) {
            encoder.matches(password, dummyHash);
            return reject(email, "password", "unknown-user", visitorHash);
        }
        AdminUser user = found.get();
        if (user.isLocked(now)) {
            return reject(email, "password", "locked", visitorHash);
        }
        if (!encoder.matches(password, user.getPasswordHash())) {
            user.registerFailure(now, MAX_ATTEMPTS, LOCK_MINUTES);
            return reject(email, "password", "bad-password", visitorHash);
        }
        if (!mfaRequired) {
            user.registerSuccess(now);
            publish(user.getEmail(), true, "password", "mfa-disabled-local", visitorHash);
            return new PasswordStep.Authenticated(jwt.issue(user.getId(), user.getEmail(), JwtService.PURPOSE_SESSION));
        }
        String challenge = jwt.issue(user.getId(), user.getEmail(), JwtService.PURPOSE_MFA);
        if (user.isTotpEnabled()) {
            return new PasswordStep.TotpRequired(challenge);
        }
        String secret = totp.newSecret();
        user.prepareTotp(cipher.encrypt(secret));
        return new PasswordStep.TotpSetup(challenge, totp.otpauthUri(secret, user.getEmail()), secret);
    }

    /** @return token de sesión si el reto y el código son válidos. */
    @Transactional
    public Optional<String> verifyTotp(String challenge, String code, String visitorHash) {
        Optional<Claims> claims = jwt.parse(challenge, JwtService.PURPOSE_MFA);
        if (claims.isEmpty()) {
            publish("?", false, "totp", "invalid-challenge", visitorHash);
            return Optional.empty();
        }
        Instant now = clock.instant();
        AdminUser user = users.findById(UUID.fromString(claims.get().getSubject())).orElse(null);
        if (user == null || user.getTotpSecret() == null || user.isLocked(now)) {
            publish(claims.get().get("email", String.class), false, "totp", "not-allowed", visitorHash);
            return Optional.empty();
        }
        if (!totp.verify(cipher.decrypt(user.getTotpSecret()), code)) {
            user.registerFailure(now, MAX_ATTEMPTS, LOCK_MINUTES);
            publish(user.getEmail(), false, "totp", "bad-code", visitorHash);
            return Optional.empty();
        }
        if (!user.isTotpEnabled()) user.enableTotp();
        user.registerSuccess(now);
        publish(user.getEmail(), true, "totp", "ok", visitorHash);
        return Optional.of(jwt.issue(user.getId(), user.getEmail(), JwtService.PURPOSE_SESSION));
    }

    private PasswordStep reject(String email, String stage, String reason, String visitorHash) {
        publish(email, false, stage, reason, visitorHash);
        // Mismo mensaje para todos los casos: no revelamos si el usuario existe o está bloqueado.
        return new PasswordStep.Rejected("Credenciales inválidas");
    }

    private void publish(String email, boolean ok, String stage, String reason, String visitorHash) {
        events.publishEvent(new LoginAttempted(email, ok, stage, reason, visitorHash, clock.instant()));
    }
}
