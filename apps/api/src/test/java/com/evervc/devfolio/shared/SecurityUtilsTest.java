package com.evervc.devfolio.shared;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.evervc.devfolio.shared.security.SecretCipher;
import com.evervc.devfolio.shared.security.VisitorHasher;
import com.evervc.devfolio.support.TestProps;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;

class SecurityUtilsTest {

    final SecretCipher cipher = new SecretCipher(TestProps.defaults());
    final VisitorHasher hasher = new VisitorHasher(TestProps.defaults());

    @Test
    void cipherRoundTripUsesRandomIv() {
        String a = cipher.encrypt("JBSWY3DPEHPK3PXP");
        String b = cipher.encrypt("JBSWY3DPEHPK3PXP");
        assertThat(a).isNotEqualTo(b);
        assertThat(cipher.decrypt(a)).isEqualTo("JBSWY3DPEHPK3PXP");
    }

    @Test
    void tamperedCiphertextIsRejected() {
        String enc = cipher.encrypt("secreto");
        char[] chars = enc.toCharArray();
        chars[chars.length / 2] = chars[chars.length / 2] == 'A' ? 'B' : 'A';
        assertThatThrownBy(() -> cipher.decrypt(new String(chars))).isInstanceOf(IllegalStateException.class);
    }

    @Test
    void visitorHashRotatesDailyAndHidesIp() {
        LocalDate d = LocalDate.of(2026, 12, 10);
        String h1 = hasher.hash("1.2.3.4", "UA", d);
        assertThat(h1).hasSize(64).doesNotContain("1.2.3.4");
        assertThat(hasher.hash("1.2.3.4", "UA", d)).isEqualTo(h1);
        assertThat(hasher.hash("1.2.3.4", "UA", d.plusDays(1))).isNotEqualTo(h1);
    }

    @Test
    void clientIpPrefersCloudflareHeader() {
        MockHttpServletRequest req = new MockHttpServletRequest();
        req.setRemoteAddr("10.0.0.1");
        req.addHeader("X-Forwarded-For", "9.9.9.9, 10.0.0.1");
        assertThat(VisitorHasher.clientIp(req)).isEqualTo("9.9.9.9");
        req.addHeader("CF-Connecting-IP", "8.8.8.8");
        assertThat(VisitorHasher.clientIp(req)).isEqualTo("8.8.8.8");
    }
}
