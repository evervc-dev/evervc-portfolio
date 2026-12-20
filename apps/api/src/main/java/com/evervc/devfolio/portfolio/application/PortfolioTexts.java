package com.evervc.devfolio.portfolio.application;

import com.evervc.devfolio.portfolio.ContentStatus;
import com.evervc.devfolio.portfolio.domain.*;
import com.evervc.devfolio.translation.TranslationSource;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/** Textos del portafolio que se traducen. Deben ser los mismos que PortfolioViews pasa por el lector de traducciones. */
@Component
class PortfolioTexts implements TranslationSource {

    private final PortfolioService portfolio;

    PortfolioTexts(PortfolioService portfolio) {
        this.portfolio = portfolio;
    }

    @Override
    @Transactional(readOnly = true)
    public List<Segment> segments() {
        List<Segment> out = new ArrayList<>();
        Profile p = portfolio.profile();
        add(out, "Perfil", "Puesto", p.getRole());
        add(out, "Perfil", "Titular", p.getHeadline());
        out.add(new Segment("Perfil", "Ubicación", p.getLocation(), true, false));
        add(out, "Perfil", "Bio corta", p.getBio());
        add(out, "Perfil", "Sobre mí", p.getAbout());
        add(out, "Perfil", "Datos destacados", p.getHighlights());
        for (Language l : p.getLanguages()) {
            out.add(new Segment("Perfil", "Idioma", l.name(), true, false));
            out.add(new Segment("Perfil", "Nivel de idioma", l.level(), true, false));
        }
        for (Project pr : portfolio.allProjects()) {
            String g = "Proyecto · " + Localized.pick(pr.getTitle(), "es");
            boolean live = pr.getStatus() == ContentStatus.PUBLISHED;
            add(out, g, "Título", pr.getTitle(), live);
            add(out, g, "Resumen", pr.getSummary(), live);
            out.add(new Segment(g, "Categoría", pr.getCategory(), live, false));
            add(out, g, "Tu rol", pr.getMyRole(), live);
            add(out, g, "Tu aporte", pr.getContributionMd(), live);
            add(out, g, "Arquitectura", pr.getArchitectureMd(), live);
            add(out, g, "Retos", pr.getChallengesMd(), live);
            pr.getRepositories().forEach(r -> out.add(new Segment(g, "Repositorio", r.label(), live, false)));
            pr.getGallery().forEach(i -> out.add(new Segment(g, "Pie de imagen", i.caption(), live, false)));
        }
        for (Experience e : portfolio.experiences()) {
            add(out, "Experiencia · " + e.getCompany(), "Rol", e.getRole());
            add(out, "Experiencia · " + e.getCompany(), "Descripción", e.getDescription());
        }
        for (Education e : portfolio.education()) {
            add(out, "Formación · " + e.getInstitution(), "Título", e.getDegree());
            add(out, "Formación · " + e.getInstitution(), "Descripción", e.getDescription());
        }
        portfolio.skillCategories().forEach(c -> out.add(new Segment("Stack", "Categoría", c.getName(), true, false)));
        for (Recommendation r : portfolio.recommendations()) {
            String g = "Recomendación · " + r.getAuthorName();
            out.add(new Segment(g, "Cargo", r.getAuthorTitle(), r.isPublic(), false));
            out.add(new Segment(g, "Cita", Localized.pick(r.getQuote(), "es"), r.isPublic(), true));
        }
        return out;
    }

    private static void add(List<Segment> out, String group, String label, Map<String, String> text) {
        add(out, group, label, text, true);
    }

    private static void add(List<Segment> out, String group, String label, Map<String, String> text, boolean live) {
        out.add(new Segment(group, label, Localized.pick(text, "es"), live, false));
    }
}
