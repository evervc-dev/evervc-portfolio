package com.evervc.devfolio.auth.application;

import com.evervc.devfolio.shared.AppProperties;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Date;
import java.util.Optional;
import java.util.UUID;
import javax.crypto.SecretKey;
import org.springframework.stereotype.Service;

/**
 * Dos tipos de token firmados con HS256:
 * <ul>
 *   <li>{@code mfa}: reto de 5 minutos emitido tras validar la contraseña; solo sirve para enviar el código TOTP.</li>
 *   <li>{@code session}: sesión de administrador, viaja únicamente en cookie HttpOnly.</li>
 * </ul>
 */
@Service
public class JwtService {

    public static final String PURPOSE_MFA = "mfa";
    public static final String PURPOSE_SESSION = "session";
    private static final String ISSUER = "api.evervc.dev";

    private final SecretKey key;
    private final Duration sessionTtl;
    private final Clock clock;

    public JwtService(AppProperties props, Clock clock) {
        byte[] secret = props.security().jwtSecret().getBytes(StandardCharsets.UTF_8);
        if (secret.length < 32) throw new IllegalStateException("APP_JWT_SECRET debe tener al menos 32 bytes");
        this.key = Keys.hmacShaKeyFor(secret);
        this.sessionTtl = Duration.ofMinutes(props.security().sessionMinutes());
        this.clock = clock;
    }

    public String issue(UUID userId, String email, String purpose) {
        Instant now = clock.instant();
        Duration ttl = PURPOSE_MFA.equals(purpose) ? Duration.ofMinutes(5) : sessionTtl;
        return Jwts.builder()
                .issuer(ISSUER)
                .subject(userId.toString())
                .claim("email", email)
                .claim("purpose", purpose)
                .id(UUID.randomUUID().toString())
                .issuedAt(Date.from(now))
                .expiration(Date.from(now.plus(ttl)))
                .signWith(key)
                .compact();
    }

    public Optional<Claims> parse(String token, String expectedPurpose) {
        try {
            Claims claims = Jwts.parser()
                    .verifyWith(key)
                    .requireIssuer(ISSUER)
                    .clock(() -> Date.from(clock.instant()))
                    .build()
                    .parseSignedClaims(token)
                    .getPayload();
            return expectedPurpose.equals(claims.get("purpose", String.class)) ? Optional.of(claims) : Optional.empty();
        } catch (JwtException | IllegalArgumentException e) {
            return Optional.empty();
        }
    }

    public Duration sessionTtl() {
        return sessionTtl;
    }
}
