package com.evervc.devfolio.portfolio.domain;

import com.evervc.devfolio.shared.web.Constraints;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** Imagen de la galería de un proyecto (además de la portada). caption: pie y texto alternativo. */
public record ProjectImage(
        @NotBlank(message = "Sube la imagen o pega su URL") @Size(max = 500, message = "Máximo 500 caracteres")
        @Pattern(regexp = Constraints.HTTP_URL, message = Constraints.HTTP_URL_MSG) String url,
        @Size(max = 120, message = "Máximo 120 caracteres") String caption) {

    public ProjectImage {
        url = url == null ? null : url.strip();
        caption = caption == null ? "" : caption.strip();
    }
}
