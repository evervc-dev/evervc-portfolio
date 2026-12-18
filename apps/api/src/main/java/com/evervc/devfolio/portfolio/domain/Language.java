package com.evervc.devfolio.portfolio.domain;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Idioma del perfil, p. ej. ("Inglés", "B1 · Intermedio"). Se guarda como lista JSON en profile.languages. */
public record Language(
        @NotBlank(message = "Escribe el idioma") @Size(max = 40, message = "Máximo 40 caracteres") String name,
        @Size(max = 60, message = "Máximo 60 caracteres") String level) {
    public Language {
        name = name == null ? null : name.strip();
        level = level == null ? "" : level.strip();
    }
}
