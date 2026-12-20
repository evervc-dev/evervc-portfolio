package com.evervc.devfolio.portfolio.web;

import com.evervc.devfolio.portfolio.application.ProjectHealthMonitor;
import com.evervc.devfolio.portfolio.domain.*;
import com.evervc.devfolio.translation.Translations.Reader;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/** DTOs públicos ya localizados: el frontend no conoce la forma bilingüe de la BD. */
final class PortfolioViews {
    private PortfolioViews() {}

    /** repoUrl: el primer repositorio (la tarjeta solo tiene un icono de GitHub; el detalle los muestra todos). */
    record ProjectCard(String slug, String title, String summary, String coverImageUrl, List<String> techStack,
                       String category, boolean featured, String repoUrl, String liveUrl, ProjectHealthMonitor.Health health) {}

    record ProjectDetail(String slug, String title, String summary, String architectureMd, String challengesMd,
                         String coverImageUrl, List<ProjectImage> gallery, List<String> techStack, String category,
                         List<ProjectLink> repositories, String liveUrl, ProjectHealthMonitor.Health health, String updatedAt,
                         String myRole, String contributionMd, Integer teamSize, LocalDate startedOn, LocalDate endedOn, ProjectStage stage) {}

    record SkillView(String name, String category, String icon) {}
    record ExperienceView(String company, String role, String description, LocalDate startDate, LocalDate endDate, String location,
                          List<String> tech, Experience.Kind kind) {}
    record EducationView(String institution, String degree, String description, LocalDate startDate, LocalDate endDate, String location) {}
    record RecommendationView(String authorName, String authorTitle, String authorOrg, Recommendation.Relationship relationship,
                              String quote, String avatarUrl, String sourceUrl, LocalDate givenOn, boolean translated) {}
    record CertificationView(String name, String issuer, LocalDate issuedOn, String credentialUrl, String credentialId) {}
    record ProfileView(String fullName, String headline, String bio, String location, String contactEmail, String avatarUrl,
                       String cvUrl, Map<String, String> socials, boolean availableForWork,
                       String role, String about, List<Highlight> highlights, List<Language> languages) {}

    /** Dato destacado de "Sobre mí" (p. ej. value="20", label="personas coordinadas"). */
    record Highlight(String value, String label) {}

    record PortfolioView(ProfileView profile, List<SkillView> skills, List<ExperienceView> experience,
                         List<CertificationView> certifications, List<ProjectCard> featuredProjects,
                         List<EducationView> education, List<RecommendationView> recommendations) {}

    static ProjectCard card(Project p, Reader tr, ProjectHealthMonitor monitor) {
        return new ProjectCard(p.getSlug(), es(p.getTitle(), tr), es(p.getSummary(), tr),
                p.getCoverImageUrl(), p.getTechStack(), tr.text(p.getCategory()), p.isFeatured(), firstRepo(p), p.getLiveUrl(),
                monitor.healthOf(p.getSlug()));
    }

    static String firstRepo(Project p) {
        return p.getRepositories().isEmpty() ? null : p.getRepositories().getFirst().url();
    }

    static ProjectDetail detail(Project p, Reader tr, ProjectHealthMonitor monitor) {
        return new ProjectDetail(p.getSlug(), es(p.getTitle(), tr), es(p.getSummary(), tr),
                es(p.getArchitectureMd(), tr), es(p.getChallengesMd(), tr), p.getCoverImageUrl(),
                p.getGallery().stream().map(i -> new ProjectImage(i.url(), tr.text(i.caption()))).toList(), p.getTechStack(), tr.text(p.getCategory()), p.getRepositories().stream().map(r -> new ProjectLink(tr.text(r.label()), r.url())).toList(), p.getLiveUrl(), monitor.healthOf(p.getSlug()),
                p.getUpdatedAt().toString(), es(p.getMyRole(), tr), es(p.getContributionMd(), tr),
                p.getTeamSize(), p.getStartedOn(), p.getEndedOn(), p.getStage());
    }

    /**
     * Skills agrupadas: primero por el orden de su categoría y luego por el suyo. Cada una lleva el nombre de la
     * categoría, que la web usa como clave en stack.json (el orden de aparición es el orden de los grupos).
     */
    static List<SkillView> skills(List<SkillCategory> categories, List<Skill> skills, Reader tr) {
        Map<java.util.UUID, Integer> rank = new java.util.HashMap<>();
        Map<java.util.UUID, String> names = new java.util.HashMap<>();
        for (int i = 0; i < categories.size(); i++) {
            rank.put(categories.get(i).getId(), i);
            names.put(categories.get(i).getId(), tr.text(categories.get(i).getName()));
        }
        return skills.stream()
                .filter(s -> rank.containsKey(s.getCategoryId()))
                .sorted(java.util.Comparator.<Skill>comparingInt(s -> rank.get(s.getCategoryId())).thenComparingInt(Skill::getDisplayOrder))
                .map(s -> new SkillView(s.getName(), names.get(s.getCategoryId()), s.getIcon()))
                .toList();
    }

    static ExperienceView experience(Experience e, Reader tr) {
        return new ExperienceView(e.getCompany(), es(e.getRole(), tr), es(e.getDescription(), tr),
                e.getStartDate(), e.getEndDate(), e.getLocation(), e.getTech(), e.getKind());
    }

    static EducationView education(Education e, Reader tr) {
        return new EducationView(e.getInstitution(), es(e.getDegree(), tr), es(e.getDescription(), tr),
                e.getStartDate(), e.getEndDate(), e.getLocation());
    }

    static RecommendationView recommendation(Recommendation r, Reader tr) {
        String quote = es(r.getQuote(), tr);
        return new RecommendationView(r.getAuthorName(), tr.text(r.getAuthorTitle()), r.getAuthorOrg(), r.getRelationship(),
                quote, r.getAvatarUrl(), r.getSourceUrl(), r.getGivenOn(), !quote.equals(Localized.pick(r.getQuote(), "es")));
    }

    static CertificationView certification(Certification c) {
        return new CertificationView(c.getName(), c.getIssuer(), c.getIssuedOn(), c.getCredentialUrl(), c.getCredentialId());
    }

    static ProfileView profile(Profile p, String loc, Reader tr) {
        return new ProfileView(p.getFullName(), es(p.getHeadline(), tr), es(p.getBio(), tr),
                tr.text(p.getLocation()), p.getContactEmail(), p.getAvatarUrl(), Localized.pick(p.getCvUrls(), loc), p.getSocials(),
                p.isAvailableForWork(), es(p.getRole(), tr), es(p.getAbout(), tr),
                highlights(es(p.getHighlights(), tr)), p.getLanguages().stream().map(l -> new Language(tr.text(l.name()), tr.text(l.level()))).toList());
    }

    /** "valor | etiqueta" por línea; se ignoran líneas vacías o sin separador. Máximo 6 (cabe en la rejilla). */
    static List<Highlight> highlights(String raw) {
        if (raw == null || raw.isBlank()) return List.of();
        return raw.lines()
                .map(String::strip)
                .filter(l -> l.contains("|"))
                .map(l -> new Highlight(l.substring(0, l.indexOf('|')).strip(), l.substring(l.indexOf('|') + 1).strip()))
                .filter(h -> !h.value().isEmpty() && !h.label().isEmpty())
                .limit(6)
                .toList();
    }

    /** El contenido se escribe en español; en inglés se sirve su traducción (o el original si aún no la tiene). */
    private static String es(Map<String, String> value, Reader tr) {
        return tr.text(Localized.pick(value, "es"));
    }

    static String locale(String raw) {
        return "en".equalsIgnoreCase(raw) ? "en" : "es";
    }
}
