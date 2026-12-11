package com.evervc.devfolio.auth;

import static org.assertj.core.api.Assertions.assertThat;

import com.evervc.devfolio.auth.application.JwtService;
import com.evervc.devfolio.auth.application.TotpService;
import com.evervc.devfolio.support.TestProps;
import dev.samstevens.totp.code.DefaultCodeGenerator;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class JwtAndTotpTest {

    final Instant t0 = Instant.parse("2026-12-10T12:00:00Z");
    final JwtService jwt = new JwtService(TestProps.defaults(), Clock.fixed(t0, ZoneOffset.UTC));
    final TotpService totp = new TotpService();

    @Test
    void sessionTokenRoundTrip() {
        UUID id = UUID.randomUUID();
        String token = jwt.issue(id, "a@b.dev", JwtService.PURPOSE_SESSION);
        assertThat(jwt.parse(token, JwtService.PURPOSE_SESSION)).get()
                .satisfies(c -> assertThat(c.getSubject()).isEqualTo(id.toString()));
    }

    @Test
    void mfaChallengeCannotBeUsedAsSession() {
        String challenge = jwt.issue(UUID.randomUUID(), "a@b.dev", JwtService.PURPOSE_MFA);
        assertThat(jwt.parse(challenge, JwtService.PURPOSE_SESSION)).isEmpty();
        assertThat(jwt.parse(challenge, JwtService.PURPOSE_MFA)).isPresent();
    }

    @Test
    void mfaChallengeExpiresAfterFiveMinutes() {
        String challenge = jwt.issue(UUID.randomUUID(), "a@b.dev", JwtService.PURPOSE_MFA);
        JwtService later = new JwtService(TestProps.defaults(), Clock.fixed(t0.plus(Duration.ofMinutes(6)), ZoneOffset.UTC));
        assertThat(later.parse(challenge, JwtService.PURPOSE_MFA)).isEmpty();
    }

    @Test
    void garbageTokensAreRejected() {
        assertThat(jwt.parse("not-a-jwt", JwtService.PURPOSE_SESSION)).isEmpty();
        assertThat(jwt.parse("", JwtService.PURPOSE_SESSION)).isEmpty();
    }

    @Test
    void totpAcceptsCurrentCodeAndRejectsMalformed() throws Exception {
        String secret = totp.newSecret();
        String code = new DefaultCodeGenerator().generate(secret, Math.floorDiv(Instant.now().getEpochSecond(), 30));
        assertThat(totp.verify(secret, code)).isTrue();
        assertThat(totp.verify(secret, "12345")).isFalse();
        assertThat(totp.verify(secret, "abcdef")).isFalse();
        assertThat(totp.otpauthUri(secret, "me@evervc.dev")).startsWith("otpauth://totp/").contains("issuer=evervc.dev");
    }
}
