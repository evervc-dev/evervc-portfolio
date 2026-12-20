package com.evervc.devfolio.translation.web;

import com.evervc.devfolio.translation.application.TranslationRunner;
import com.evervc.devfolio.translation.application.TranslationService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/admin/translations")
class TranslationController {

    /** {@code auto}: la IA traduce lo pendiente; si no, se escribe a mano. */
    record Overview(boolean auto, boolean running, String error, List<TranslationService.Item> items) {}
    record EditRequest(@NotBlank(message = "Escribe la traducción") @Size(max = 40_000, message = "Máximo 40 000 caracteres") String text) {}

    private final TranslationService service;
    private final TranslationRunner runner;

    TranslationController(TranslationService service, TranslationRunner runner) {
        this.service = service;
        this.runner = runner;
    }

    @GetMapping
    Overview list() {
        // El estado primero: si termina entre medias, la interfaz vuelve a preguntar en vez de quedarse con datos a medias
        TranslationRunner.Status s = runner.status();
        return new Overview(service.auto(), s.running(), s.error(), service.items());
    }

    @PostMapping("/run") @ResponseStatus(HttpStatus.ACCEPTED)
    void run() { runner.requesting(service::request); }

    @PutMapping("/{id}") @ResponseStatus(HttpStatus.NO_CONTENT)
    void edit(@PathVariable String id, @Valid @RequestBody EditRequest r) { service.edit(id, r.text()); }

    @PostMapping("/{id}/redo") @ResponseStatus(HttpStatus.ACCEPTED)
    void redo(@PathVariable String id) { runner.requesting(() -> service.redo(id)); }
}
