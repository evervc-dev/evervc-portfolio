package com.evervc.devfolio.shared.security;

import com.evervc.devfolio.shared.AppProperties;
import com.evervc.devfolio.shared.web.BadRequestException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;

/** Cloudflare Turnstile: prueba invisible de "humano" antes de gastar tokens. Desactivado si no hay secreto (dev). */
@Component
public class TurnstileVerifier {

    private static final Logger log = LoggerFactory.getLogger(TurnstileVerifier.class);
    private static final String URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
    private final String secret;
    private final RestClient http = RestClient.create();

    public TurnstileVerifier(AppProperties props) {
        this.secret = props.ai().turnstileSecret();
    }

    record Result(boolean success) {}

    public void verify(String token, String ip) {
        if (secret == null || secret.isBlank()) return;
        if (token == null || token.isBlank()) throw new BadRequestException("Falta la verificación anti-bots");
        MultiValueMap<String, String> form = new LinkedMultiValueMap<>();
        form.add("secret", secret);
        form.add("response", token);
        form.add("remoteip", ip);
        try {
            Result r = http.post().uri(URL).contentType(MediaType.APPLICATION_FORM_URLENCODED).body(form).retrieve().body(Result.class);
            if (r == null || !r.success()) throw new BadRequestException("Verificación anti-bots fallida");
        } catch (BadRequestException e) {
            throw e;
        } catch (Exception e) {
            // Si Cloudflare no responde, se degrada a los límites por visitante en vez de tumbar el formulario.
            log.warn("Turnstile no disponible: {}", e.getMessage());
        }
    }
}
