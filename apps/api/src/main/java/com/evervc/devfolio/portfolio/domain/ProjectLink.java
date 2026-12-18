package com.evervc.devfolio.portfolio.domain;

import com.evervc.devfolio.shared.web.Constraints;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Repositorio de un proyecto. label vacío = la web muestra «Código». */
public record ProjectLink(
        @Size(max = 40, message = "Máximo 40 caracteres") String label,
        @NotBlank(message = "Escribe la URL del repositorio") @Size(max = 500, message = "Máximo 500 caracteres")
        @Pattern(regexp = Constraints.HTTP_URL, message = Constraints.HTTP_URL_MSG) String url) {

    public ProjectLink {
        label = label == null ? "" : label.strip();
        url = url == null ? null : url.strip();
    }
}
