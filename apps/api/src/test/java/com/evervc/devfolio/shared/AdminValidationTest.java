package com.evervc.devfolio.shared;

import static org.assertj.core.api.Assertions.assertThat;

import com.evervc.devfolio.blog.application.BlogService.PostCommand;
import com.evervc.devfolio.portfolio.application.PortfolioService.CertificationCommand;
import com.evervc.devfolio.portfolio.application.PortfolioService.ExperienceCommand;
import com.evervc.devfolio.portfolio.application.PortfolioService.SkillCommand;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;
import org.junit.jupiter.api.Test;

/** Los formularios del panel devuelven errores por campo (con mensaje en español) en vez de un 500 de la base de datos. */
class AdminValidationTest {

    private final Validator validator = Validation.buildDefaultValidatorFactory().getValidator();

    private Map<String, String> errors(Object o) {
        Set<ConstraintViolation<Object>> v = validator.validate(o);
        return v.stream().collect(Collectors.toMap(c -> c.getPropertyPath().toString(), ConstraintViolation::getMessage, (a, b) -> a));
    }

    @Test
    void experienciaSinEmpresaRolNiInicioMarcaCadaCampo() {
        var e = errors(new ExperienceCommand(" ", Map.of("en", "Dev"), null, null, null, null, null, -1));
        assertThat(e).containsOnlyKeys("company", "role", "startDate", "displayOrder");
        assertThat(e.get("role")).isEqualTo("Escribe el rol");
        assertThat(e.get("displayOrder")).isEqualTo("No puede ser negativo");
    }

    @Test
    void experienciaValidaNormalizaListasYTextosVacios() {
        var c = new ExperienceCommand("ACME", Map.of("es", "Dev"), null, LocalDate.of(2024, 1, 1), null, null, null, 0);
        assertThat(errors(c)).isEmpty();
        assertThat(c.description()).isEmpty();
        assertThat(c.tech()).isEmpty();
    }

    @Test
    void urlsDebenSerHttpCompletas() {
        assertThat(errors(new CertificationCommand("AWS", "Amazon", null, "javascript:alert(1)", null, 0))).containsKey("credentialUrl");
        assertThat(errors(new CertificationCommand("AWS", "Amazon", null, "https://aws.amazon.com/v/1", "ABC-123", 0))).isEmpty();
        assertThat(errors(new CertificationCommand("AWS", "Amazon", null, null, null, 0))).isEmpty();
        assertThat(errors(new CertificationCommand("AWS", "Amazon", null, null, "x".repeat(121), 0))).containsKey("credentialId");
        assertThat(new CertificationCommand("AWS", "Amazon", null, null, "  ABC-123 ", 0).credentialId()).isEqualTo("ABC-123");
        assertThat(new CertificationCommand("AWS", "Amazon", null, null, "   ", 0).credentialId()).isNull();
    }

    @Test
    void nivelDeTecnologiaEntreUnoYCinco() {
        assertThat(errors(new SkillCommand("Java", UUID.randomUUID(), 6, null, 0))).containsOnlyKeys("level");
        assertThat(errors(new SkillCommand("Java", UUID.randomUUID(), 5, null, 0))).isEmpty();
    }

    @Test
    void articuloSinTituloYConEtiquetaLarga() {
        var e = errors(new PostCommand(null, "es", null, "", null, null, "", null, List.of("x".repeat(61))));
        assertThat(e).containsKeys("title", "tags[0].<list element>");
    }
}
