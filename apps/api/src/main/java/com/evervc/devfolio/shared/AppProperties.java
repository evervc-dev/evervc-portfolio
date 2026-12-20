package com.evervc.devfolio.shared;

import jakarta.validation.constraints.NotBlank;
import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;
import org.springframework.validation.annotation.Validated;

/** Configuración propia de la aplicación (prefijo {@code app}). Todo llega por variables de entorno. */
@Validated
@ConfigurationProperties(prefix = "app")
public record AppProperties(
        Security security,
        Cors cors,
        Storage storage,
        Ai ai,
        Web web) {

    public record Security(
            @NotBlank String jwtSecret,
            @NotBlank String encryptionKey,
            String cookieName,
            boolean cookieSecure,
            long sessionMinutes,
            String hashSalt,
            String adminEmail,
            String adminPassword,
            /** 2FA obligatorio. Solo puede ser false en local: con cookie-secure=true la API no arranca (ver AuthService). */
            @DefaultValue("true") boolean mfaRequired) {}

    public record Cors(List<String> allowedOrigins) {}

    public record Storage(String endpoint, String accessKey, String secretKey, String bucket, String publicUrl) {}

    public record Ai(
            /** AI_ENABLED: apagado, no hay chat, traducción automática, copiloto ni índice. */
            @DefaultValue("true") boolean enabled,
            int chatRequestsPerMinute,
            int chatRequestsPerDay,
            int topK,
            double similarityThreshold,
            String turnstileSecret) {}

    public record Web(String revalidateUrl, String revalidateSecret) {}
}
