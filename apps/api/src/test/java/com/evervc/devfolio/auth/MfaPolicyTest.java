package com.evervc.devfolio.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.evervc.devfolio.auth.application.AuthService;
import com.evervc.devfolio.auth.application.AuthService.PasswordStep;
import com.evervc.devfolio.auth.application.JwtService;
import com.evervc.devfolio.auth.application.TotpService;
import com.evervc.devfolio.auth.domain.AdminUser;
import com.evervc.devfolio.auth.domain.AdminUserRepository;
import com.evervc.devfolio.shared.AppProperties;
import com.evervc.devfolio.shared.security.SecretCipher;
import com.evervc.devfolio.support.TestProps;
import java.time.Clock;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.crypto.password.PasswordEncoder;

/** Política del 2FA: obligatorio por defecto; solo se puede saltar en local y nunca con cookies Secure. */
class MfaPolicyTest {

    final AdminUserRepository users = mock(AdminUserRepository.class);
    final PasswordEncoder encoder = mock(PasswordEncoder.class);

    AuthService service(boolean mfaRequired, boolean cookieSecure) {
        AppProperties d = TestProps.defaults();
        AppProperties.Security s = d.security();
        AppProperties props = new AppProperties(
                new AppProperties.Security(s.jwtSecret(), s.encryptionKey(), s.cookieName(), cookieSecure, s.sessionMinutes(),
                        s.hashSalt(), null, null, mfaRequired),
                d.cors(), d.storage(), d.ai(), d.web());
        when(encoder.encode(anyString())).thenReturn("hash");
        return new AuthService(users, encoder, new TotpService(), new JwtService(props, Clock.systemUTC()),
                new SecretCipher(props), mock(ApplicationEventPublisher.class), Clock.systemUTC(), props);
    }

    AdminUser adminWithTotp() {
        AdminUser u = new AdminUser("admin@evervc.dev", "hash");
        u.prepareTotp("cifrado");
        u.enableTotp();
        when(users.findByEmailIgnoreCase("admin@evervc.dev")).thenReturn(Optional.of(u));
        when(encoder.matches("buena", "hash")).thenReturn(true);
        return u;
    }

    @Test
    void byDefaultAPasswordAloneIsNotEnough() {
        AuthService auth = service(true, false);
        adminWithTotp();
        assertThat(auth.verifyPassword("admin@evervc.dev", "buena", "v")).isInstanceOf(PasswordStep.TotpRequired.class);
    }

    @Test
    void locallyTheSessionIsIssuedAfterThePassword() {
        AuthService auth = service(false, false);
        adminWithTotp();
        assertThat(auth.verifyPassword("admin@evervc.dev", "buena", "v")).isInstanceOf(PasswordStep.Authenticated.class);
    }

    @Test
    void aWrongPasswordIsStillRejectedWithoutMfa() {
        AuthService auth = service(false, false);
        adminWithTotp();
        assertThat(auth.verifyPassword("admin@evervc.dev", "mala", "v")).isInstanceOf(PasswordStep.Rejected.class);
    }

    @Test
    void disablingMfaWithSecureCookiesRefusesToStart() {
        assertThatThrownBy(() -> service(false, true))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("solo se permite en local");
    }
}
