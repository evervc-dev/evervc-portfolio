package com.evervc.devfolio.portfolio.web;

import static org.assertj.core.api.Assertions.assertThat;

import com.evervc.devfolio.portfolio.domain.Skill;
import com.evervc.devfolio.portfolio.domain.SkillCategory;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class SkillGroupingTest {

    private static SkillCategory cat(String name, int order) {
        SkillCategory c = new SkillCategory(UUID.randomUUID());
        c.update(name, order);
        return c;
    }

    @Test
    void ordenaPorCategoriaYLuegoPorSkillYUsaElNombreDeLaCategoria() {
        SkillCategory lenguajes = cat("lenguajes", 1), frameworks = cat("frameworks", 2);
        List<Skill> skills = List.of(
                new Skill("Spring Boot", frameworks.getId(), null, 1),
                new Skill("Python", lenguajes.getId(), null, 2),
                new Skill("Java", lenguajes.getId(), null, 1));

        var views = PortfolioViews.skills(List.of(lenguajes, frameworks), skills, s -> s);

        assertThat(views).extracting(PortfolioViews.SkillView::name).containsExactly("Java", "Python", "Spring Boot");
        assertThat(views).extracting(PortfolioViews.SkillView::category).containsExactly("lenguajes", "lenguajes", "frameworks");
    }

    @Test
    void omiteSkillsDeCategoriasInexistentes() {
        var views = PortfolioViews.skills(List.of(), List.of(new Skill("Go", UUID.randomUUID(), null, 0)), s -> s);
        assertThat(views).isEmpty();
    }
}
