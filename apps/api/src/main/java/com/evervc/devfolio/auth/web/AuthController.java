package com.evervc.devfolio.auth.web;

import com.evervc.devfolio.auth.application.AuthService;
import com.evervc.devfolio.auth.application.AuthService.PasswordStep;
import com.evervc.devfolio.auth.application.JwtService;
import com.evervc.devfolio.shared.AppProperties;
import com.evervc.devfolio.shared.security.VisitorHasher;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import java.security.Principal;
import java.time.Duration;
import java.util.Map;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/auth")
class AuthController {

    record LoginRequest(@NotBlank @Email String email, @NotBlank String password) {}
    record TotpRequest(@NotBlank String challenge, @Pattern(regexp = "\\d{6}") String code) {}

    private final AuthService auth;
    private final JwtService jwt;
    private final VisitorHasher hasher;
    private final AppProperties props;

    AuthController(AuthService auth, JwtService jwt, VisitorHasher hasher, AppProperties props) {
        this.auth = auth;
        this.jwt = jwt;
        this.hasher = hasher;
        this.props = props;
    }

    @PostMapping("/login")
    ResponseEntity<Map<String, Object>> login(@Valid @RequestBody LoginRequest body, HttpServletRequest req) {
        PasswordStep step = auth.verifyPassword(body.email(), body.password(), hasher.hash(req));
        return switch (step) {
            case PasswordStep.Rejected r -> ResponseEntity.status(401).body(Map.of("error", r.reason()));
            case PasswordStep.TotpRequired t -> ResponseEntity.ok(Map.of("step", "TOTP", "challenge", t.challenge()));
            case PasswordStep.TotpSetup s -> ResponseEntity.ok(Map.of(
                    "step", "TOTP_SETUP", "challenge", s.challenge(), "otpauthUri", s.otpauthUri(), "secret", s.secret()));
            case PasswordStep.Authenticated a -> ResponseEntity.ok()
                    .header(HttpHeaders.SET_COOKIE, cookie(a.sessionToken(), jwt.sessionTtl()).toString())
                    .<Map<String, Object>>body(Map.of("step", "DONE"));
        };
    }

    @PostMapping("/totp")
    ResponseEntity<Map<String, Object>> totp(@Valid @RequestBody TotpRequest body, HttpServletRequest req) {
        return auth.verifyTotp(body.challenge(), body.code(), hasher.hash(req))
                .map(token -> ResponseEntity.ok()
                        .header(HttpHeaders.SET_COOKIE, cookie(token, jwt.sessionTtl()).toString())
                        .<Map<String, Object>>body(Map.of("ok", true)))
                .orElseGet(() -> ResponseEntity.status(401).body(Map.of("error", "Código inválido o expirado")));
    }

    @PostMapping("/logout")
    ResponseEntity<Void> logout() {
        return ResponseEntity.noContent().header(HttpHeaders.SET_COOKIE, cookie("", Duration.ZERO).toString()).build();
    }

    @GetMapping("/me")
    Map<String, Object> me(Principal principal) {
        return Map.of("email", principal.getName(), "role", "ADMIN");
    }

    private ResponseCookie cookie(String value, Duration maxAge) {
        return ResponseCookie.from(props.security().cookieName(), value)
                .httpOnly(true)
                .secure(props.security().cookieSecure())
                .sameSite("Strict")
                .path("/")
                .maxAge(maxAge)
                .build();
    }
}
