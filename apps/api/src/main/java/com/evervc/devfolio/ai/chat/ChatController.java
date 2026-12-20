package com.evervc.devfolio.ai.chat;

import com.evervc.devfolio.ai.guard.ChatGuard;
import com.evervc.devfolio.shared.security.TurnstileVerifier;
import com.evervc.devfolio.shared.security.VisitorHasher;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.time.Duration;
import java.util.List;
import org.springframework.boot.autoconfigure.condition.ConditionalOnBooleanProperty;
import org.springframework.http.MediaType;
import org.springframework.http.codec.ServerSentEvent;
import org.springframework.web.bind.annotation.*;
import reactor.core.publisher.Flux;

/**
 * POST /api/v1/public/ai/chat → text/event-stream con eventos:
 * {@code sources} (JSON con las fuentes), {@code token} (texto incremental), {@code done} y {@code error}.
 */
@ConditionalOnBooleanProperty("app.ai.enabled")
@RestController
@RequestMapping("/api/v1/public/ai")
class ChatController {

    record ChatRequest(@NotBlank @Size(max = 500) String question, @Size(max = 64) String sessionId,
                       String locale, @Size(max = 12) List<RagChatService.Turn> history) {}

    private final RagChatService rag;
    private final ChatGuard guard;
    private final TurnstileVerifier turnstile;
    private final VisitorHasher hasher;

    ChatController(RagChatService rag, ChatGuard guard, TurnstileVerifier turnstile, VisitorHasher hasher) {
        this.rag = rag;
        this.guard = guard;
        this.turnstile = turnstile;
        this.hasher = hasher;
    }

    @PostMapping(value = "/chat", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    Flux<ServerSentEvent<Object>> chat(@Valid @RequestBody ChatRequest body, HttpServletRequest req,
                                       @RequestHeader(value = "X-Turnstile-Token", required = false) String token) {
        String visitor = hasher.hash(req);
        guard.check(visitor);
        turnstile.verify(token, VisitorHasher.clientIp(req));
        String locale = "en".equals(body.locale()) ? "en" : "es";
        String session = body.sessionId() == null ? visitor.substring(0, 16) : body.sessionId();

        RagChatService.Prepared prepared = rag.ask(session, locale, body.question().trim(), body.history());
        Flux<ServerSentEvent<Object>> sources = Flux.just(ServerSentEvent.builder((Object) prepared.sources()).event("sources").build());
        Flux<ServerSentEvent<Object>> tokens = prepared.tokens()
                .map(t -> ServerSentEvent.builder((Object) t).event("token").build())
                .timeout(Duration.ofSeconds(60))
                .onErrorResume(e -> Flux.just(ServerSentEvent.builder((Object) "El asistente no está disponible ahora mismo.").event("error").build()));
        return Flux.concat(sources, tokens, Flux.just(ServerSentEvent.builder((Object) "").event("done").build()));
    }
}
