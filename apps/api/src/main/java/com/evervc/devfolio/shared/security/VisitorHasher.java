package com.evervc.devfolio.shared.security;

import com.evervc.devfolio.shared.AppProperties;
import jakarta.servlet.http.HttpServletRequest;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.HexFormat;
import org.springframework.stereotype.Component;

/**
 * Identificador anónimo de visitante: SHA-256(salt + fecha + IP + User-Agent).
 * La sal rota cada día, así que el hash no permite seguir a nadie entre días ni revertirse a la IP.
 */
@Component
public class VisitorHasher {

    private final String salt;

    public VisitorHasher(AppProperties props) {
        this.salt = props.security().hashSalt();
    }

    public String hash(HttpServletRequest request) {
        return hash(clientIp(request), request.getHeader("User-Agent"), LocalDate.now(ZoneOffset.UTC));
    }

    public String hash(String ip, String userAgent, LocalDate day) {
        String raw = salt + "|" + day + "|" + ip + "|" + (userAgent == null ? "" : userAgent);
        return HexFormat.of().formatHex(SecretCipher.sha256(raw));
    }

    /** Cloudflare Tunnel entrega la IP real en CF-Connecting-IP. */
    public static String clientIp(HttpServletRequest request) {
        String cf = request.getHeader("CF-Connecting-IP");
        if (cf != null && !cf.isBlank()) return cf.trim();
        String xff = request.getHeader("X-Forwarded-For");
        if (xff != null && !xff.isBlank()) return xff.split(",")[0].trim();
        return request.getRemoteAddr();
    }
}
