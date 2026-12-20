package com.evervc.devfolio.ai.copilot;

import com.evervc.devfolio.shared.events.ReindexRequested;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import java.security.Principal;
import java.util.Map;
import org.springframework.boot.autoconfigure.condition.ConditionalOnBooleanProperty;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@ConditionalOnBooleanProperty("app.ai.enabled")
@RestController
@RequestMapping("/api/v1/admin/ai")
class CopilotController {

    record DraftRequest(String title, @NotBlank String markdown) {}

    private final CopilotService copilot;
    private final ApplicationEventPublisher events;

    CopilotController(CopilotService copilot, ApplicationEventPublisher events) {
        this.copilot = copilot;
        this.events = events;
    }

    @PostMapping("/seo") CopilotService.SeoSuggestion seo(@RequestBody DraftRequest r) { return copilot.seo(r.title(), r.markdown()); }
    @PostMapping("/tags") CopilotService.TagSuggestion tags(@RequestBody DraftRequest r) { return copilot.tags(r.title(), r.markdown()); }
    @PostMapping("/review") Map<String, String> review(@RequestBody DraftRequest r) { return Map.of("markdown", copilot.review(r.markdown())); }

    @PostMapping("/translate")
    CopilotService.Article translate(@Valid @RequestBody CopilotService.Article a) { return copilot.translate(a); }

    @PostMapping("/reindex")
    @ResponseStatus(HttpStatus.ACCEPTED)
    @org.springframework.transaction.annotation.Transactional
    Map<String, String> reindex(Principal principal) {
        events.publishEvent(new ReindexRequested(principal.getName()));
        return Map.of("status", "queued");
    }
}
