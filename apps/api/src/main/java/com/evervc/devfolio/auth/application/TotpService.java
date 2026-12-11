package com.evervc.devfolio.auth.application;

import dev.samstevens.totp.code.CodeVerifier;
import dev.samstevens.totp.code.DefaultCodeGenerator;
import dev.samstevens.totp.code.DefaultCodeVerifier;
import dev.samstevens.totp.code.HashingAlgorithm;
import dev.samstevens.totp.secret.DefaultSecretGenerator;
import dev.samstevens.totp.time.SystemTimeProvider;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import org.springframework.stereotype.Service;

/** TOTP RFC 6238 compatible con Google Authenticator / Aegis / 1Password (SHA1, 6 dígitos, 30 s). */
@Service
public class TotpService {

    private final DefaultSecretGenerator secrets = new DefaultSecretGenerator(32);
    private final CodeVerifier verifier;

    public TotpService() {
        DefaultCodeVerifier v = new DefaultCodeVerifier(new DefaultCodeGenerator(HashingAlgorithm.SHA1, 6), new SystemTimeProvider());
        v.setAllowedTimePeriodDiscrepancy(1);
        this.verifier = v;
    }

    public String newSecret() {
        return secrets.generate();
    }

    public boolean verify(String secret, String code) {
        return code != null && code.matches("\\d{6}") && verifier.isValidCode(secret, code);
    }

    public String otpauthUri(String secret, String email) {
        String label = URLEncoder.encode("evervc.dev:" + email, StandardCharsets.UTF_8);
        return "otpauth://totp/" + label + "?secret=" + secret + "&issuer=evervc.dev&algorithm=SHA1&digits=6&period=30";
    }
}
