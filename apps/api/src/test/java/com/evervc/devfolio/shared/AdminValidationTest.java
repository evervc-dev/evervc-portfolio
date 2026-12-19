package com.evervc.devfolio.shared;

import static org.assertj.core.api.Assertions.assertThat;

import com.evervc.devfolio.blog.application.BlogService.PostCommand;
import com.evervc.devfolio.portfolio.application.PortfolioService.CertificationCommand;
import com.evervc.devfolio.portfolio.application.PortfolioService.EducationCommand;
import com.evervc.devfolio.portfolio.application.PortfolioService.RecommendationCommand;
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
        var e = errors(new ExperienceCommand(" ", Map.of("en", "Dev"), null, null, null, null, null, -1, null));
        assertThat(e).containsOnlyKeys("company", "role", "startDate", "displayOrder");
        assertThat(e.get("role")).isEqualTo("Escribe el rol");
        assertThat(e.get("displayOrder")).isEqualTo("No puede ser negativo");
    }

    @Test
    void experienciaValidaNormalizaListasYTextosVacios() {
        var c = new ExperienceCommand("ACME", Map.of("es", "Dev"), null, LocalDate.of(2024, 1, 1), null, null, null, 0, null);
        assertThat(errors(c)).isEmpty();
        assertThat(c.description()).isEmpty();
        assertThat(c.tech()).isEmpty();
        assertThat(c.kind()).isEqualTo(com.evervc.devfolio.portfolio.domain.Experience.Kind.JOB);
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
    void tecnologiaSoloPideNombreYCategoria() {
        assertThat(errors(new SkillCommand("Java", UUID.randomUUID(), null, 0))).isEmpty();
        assertThat(errors(new SkillCommand(" ", null, null, 0))).containsOnlyKeys("name", "categoryId");
    }

    @Test
    void formacionYRecomendacionValidanSusCampos() {
        assertThat(errors(new EducationCommand(" ", Map.of(), null, null, null, null, 0))).containsOnlyKeys("institution", "degree", "startDate");
        assertThat(errors(new EducationCommand("UES", Map.of("es", "Ingeniería en Sistemas"), null, LocalDate.of(2020, 2, 1), null, null, 0))).isEmpty();
        assertThat(errors(new RecommendationCommand("", null, null, null, Map.of(), "ftp://x", null, null, true, 0)))
                .containsOnlyKeys("authorName", "quote", "avatarUrl");
        var r = new RecommendationCommand("Ana", "  ", " UES ", null, Map.of("es", "Muy buen compañero"), "", null, null, true, 0);
        assertThat(errors(r)).isEmpty();
        assertThat(r.authorTitle()).isNull();
        assertThat(r.authorOrg()).isEqualTo("UES");
        assertThat(r.avatarUrl()).isNull();
    }

    @Test
    void articuloSinTituloYConEtiquetaLarga() {
        var e = errors(new PostCommand(null, "es", null, "", null, null, "", null, List.of("x".repeat(61))));
        assertThat(e).containsKeys("title", "tags[0].<list element>");
    }
}
