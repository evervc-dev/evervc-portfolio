package com.evervc.devfolio.portfolio.application;

import com.evervc.devfolio.portfolio.ProfileContentChanged.Section;
import com.evervc.devfolio.portfolio.domain.*;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * Convierte el perfil, la trayectoria, las certificaciones y el stack en documentos Markdown para el asistente IA.
 * Funciones puras (sin BD) para poder probarlas. Se indexa en español, el idioma base del contenido.
 */
final class ProfileDocuments {

    static final String LOCALE = "es";
    private static final DateTimeFormatter MONTH = DateTimeFormatter.ofPattern("MMMM 'de' yyyy", Locale.forLanguageTag("es"));
    private static final Map<String, String> SOCIAL_LABELS = Map.of("linkedin", "LinkedIn", "github", "GitHub", "x", "X",
            "youtube", "YouTube", "instagram", "Instagram", "facebook", "Facebook");

    private ProfileDocuments() {}

    static List<Section> build(Profile p, List<Experience> experiences, List<Education> education, List<Certification> certifications,
                               List<SkillCategory> categories, List<Skill> skills, List<Recommendation> recommendations) {
        String name = p == null ? "" : p.getFullName();
        return List.of(
                section("PROFILE", "about", "Sobre " + name, "/es#about", profile(p)),
                section("EXPERIENCE", "experience", "Trayectoria de " + name, "/es#experience", experience(experiences)),
                section("EDUCATION", "education", "Formación de " + name, "/es#education", education(education)),
                section("RECOMMENDATION", "recommendations", "Recomendaciones sobre " + name, "/es#recommendations", recommendations(recommendations)),
                section("CERTIFICATION", "certifications", "Certificaciones de " + name, "/es#certifications", certifications(certifications)),
                section("SKILLS", "stack", "Stack tecnológico de " + name, "/es#stack", stack(categories, skills)));
    }

    static UUID idFor(String key) {
        return UUID.nameUUIDFromBytes(("portfolio-profile:" + key).getBytes(StandardCharsets.UTF_8));
    }

    private static Section section(String type, String key, String title, String url, String text) {
        return new Section(idFor(key), type, key, title, url, text);
    }

    static String profile(Profile p) {
        if (p == null) return "";
        StringBuilder sb = new StringBuilder("# ").append(p.getFullName()).append("\n\n");
        line(sb, "Puesto", Localized.pick(p.getRole(), LOCALE));
        line(sb, "Titular", Localized.pick(p.getHeadline(), LOCALE));
        line(sb, "Ubicación", p.getLocation());
        sb.append("Disponibilidad: ").append(p.isAvailableForWork()
                ? "disponible para nuevas oportunidades laborales" : "no está buscando oportunidades por ahora").append("\n");
        line(sb, "Correo de contacto", p.getContactEmail());
        if (p.getSocials() != null && !p.getSocials().isEmpty()) {
            String socials = p.getSocials().entrySet().stream().filter(e -> e.getValue() != null && !e.getValue().isBlank())
                    .map(e -> SOCIAL_LABELS.getOrDefault(e.getKey(), e.getKey()) + ": " + e.getValue()).collect(Collectors.joining(" · "));
            line(sb, "Redes", socials);
        }
        if (p.getLanguages() != null && !p.getLanguages().isEmpty())
            line(sb, "Idiomas", p.getLanguages().stream()
                    .map(l -> l.level() == null || l.level().isBlank() ? l.name() : l.name() + " (" + l.level() + ")")
                    .collect(Collectors.joining(", ")));
        if (p.getCvUrls() != null && p.getCvUrls().values().stream().anyMatch(v -> v != null && !v.isBlank()))
            sb.append("CV: se puede descargar desde el sitio (botón «Descargar CV»).\n");
        block(sb, "Resumen", Localized.pick(p.getBio(), LOCALE));
        block(sb, "Sobre mí", Localized.pick(p.getAbout(), LOCALE));
        String highlights = Localized.pick(p.getHighlights(), LOCALE).lines().map(String::strip).filter(l -> !l.isEmpty())
                .map(l -> {
                    String[] parts = l.split("\\|", 2);
                    return "- " + (parts.length == 2 ? parts[0].strip() + " " + parts[1].strip() : l);
                }).collect(Collectors.joining("\n"));
        block(sb, "Datos destacados", highlights);
        return sb.toString().strip();
    }

    static String experience(List<Experience> list) {
        if (list == null || list.isEmpty()) return "";
        StringBuilder sb = new StringBuilder();
        for (Experience e : list) {
            sb.append("## ").append(Localized.pick(e.getRole(), LOCALE)).append(" en ").append(e.getCompany()).append("\n");
            sb.append("Periodo: ").append(month(e.getStartDate())).append(" – ")
                    .append(e.getEndDate() == null ? "actualidad (puesto actual)" : month(e.getEndDate())).append("\n");
            line(sb, "Tipo", kind(e.getKind()));
            line(sb, "Ubicación", e.getLocation());
            if (e.getTech() != null && !e.getTech().isEmpty()) line(sb, "Tecnologías", String.join(", ", e.getTech()));
            String d = Localized.pick(e.getDescription(), LOCALE);
            if (!d.isBlank()) sb.append(d.strip()).append("\n");
            sb.append("\n");
        }
        return sb.toString().strip();
    }

    static String education(List<Education> list) {
        if (list == null || list.isEmpty()) return "";
        StringBuilder sb = new StringBuilder();
        for (Education e : list) {
            sb.append("## ").append(Localized.pick(e.getDegree(), LOCALE)).append(" — ").append(e.getInstitution()).append("\n");
            sb.append("Periodo: ").append(month(e.getStartDate())).append(" – ")
                    .append(e.getEndDate() == null ? "en curso" : month(e.getEndDate())).append("\n");
            line(sb, "Ubicación", e.getLocation());
            String d = Localized.pick(e.getDescription(), LOCALE);
            if (!d.isBlank()) sb.append(d.strip()).append("\n");
            sb.append("\n");
        }
        return sb.toString().strip();
    }

    /** Solo las visibles: lo oculto en el panel tampoco lo cuenta el asistente. */
    static String recommendations(List<Recommendation> list) {
        if (list == null) return "";
        StringBuilder sb = new StringBuilder();
        for (Recommendation r : list) {
            if (!r.isVisible()) continue;
            sb.append("## ").append(r.getAuthorName());
            String who = java.util.stream.Stream.of(r.getAuthorTitle(), r.getAuthorOrg()).filter(x -> x != null && !x.isBlank())
                    .collect(Collectors.joining(", "));
            if (!who.isEmpty()) sb.append(" (").append(who).append(")");
            sb.append("\nRelación: ").append(relationship(r.getRelationship())).append("\n");
            sb.append("«").append(Localized.pick(r.getQuote(), LOCALE).strip()).append("»\n\n");
        }
        return sb.toString().strip();
    }

    static String kind(Experience.Kind k) {
        return k == null ? "" : switch (k) {
            case JOB -> "empleo"; case INTERNSHIP -> "prácticas / pasantía"; case FREELANCE -> "freelance";
            case ACADEMIC -> "proyecto académico"; case VOLUNTEER -> "voluntariado";
        };
    }

    static String relationship(Recommendation.Relationship r) {
        return r == null ? "otra" : switch (r) {
            case TEACHER -> "docente"; case MANAGER -> "jefe o supervisor"; case COLLEAGUE -> "compañero de trabajo";
            case CLASSMATE -> "compañero de estudios"; case CLIENT -> "cliente"; case OTHER -> "otra";
        };
    }

    static String certifications(List<Certification> list) {
        if (list == null || list.isEmpty()) return "";
        StringBuilder sb = new StringBuilder();
        for (Certification c : list) {
            sb.append("- ").append(c.getName()).append(" — emitida por ").append(c.getIssuer());
            if (c.getIssuedOn() != null) sb.append(" (").append(month(c.getIssuedOn())).append(")");
            if (c.getCredentialUrl() != null && !c.getCredentialUrl().isBlank()) sb.append(". Verificación: ").append(c.getCredentialUrl());
            if (c.getCredentialId() != null && !c.getCredentialId().isBlank()) sb.append(". ID de credencial: ").append(c.getCredentialId());
            sb.append("\n");
        }
        return sb.toString().strip();
    }

    static String stack(List<SkillCategory> categories, List<Skill> skills) {
        if (skills == null || skills.isEmpty()) return "";
        Map<UUID, List<String>> byCategory = new LinkedHashMap<>();
        skills.stream().sorted(Comparator.comparingInt(Skill::getDisplayOrder))
                .forEach(s -> byCategory.computeIfAbsent(s.getCategoryId(), k -> new ArrayList<>()).add(s.getName()));
        StringBuilder sb = new StringBuilder();
        List<SkillCategory> cats = categories == null ? List.of() : categories;
        for (SkillCategory c : cats) {
            List<String> names = byCategory.remove(c.getId());
            if (names != null) sb.append("## ").append(c.getName()).append("\n").append(String.join(", ", names)).append("\n\n");
        }
        byCategory.values().forEach(names -> sb.append("## Otras\n").append(String.join(", ", names)).append("\n\n"));
        return sb.toString().strip();
    }

    private static String month(LocalDate d) {
        return d == null ? "" : MONTH.format(d);
    }

    private static void line(StringBuilder sb, String label, String value) {
        if (value != null && !value.isBlank()) sb.append(label).append(": ").append(value.strip()).append("\n");
    }

    private static void block(StringBuilder sb, String title, String text) {
        if (text != null && !text.isBlank()) sb.append("\n## ").append(title).append("\n").append(text.strip()).append("\n");
    }
}
