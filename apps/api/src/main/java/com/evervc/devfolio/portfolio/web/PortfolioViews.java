package com.evervc.devfolio.portfolio.web;

import com.evervc.devfolio.portfolio.application.ProjectHealthMonitor;
import com.evervc.devfolio.portfolio.domain.*;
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
                              String quote, String avatarUrl, String sourceUrl, LocalDate givenOn) {}
    record CertificationView(String name, String issuer, LocalDate issuedOn, String credentialUrl, String credentialId) {}
    record ProfileView(String fullName, String headline, String bio, String location, String contactEmail, String avatarUrl,
                       String cvUrl, Map<String, String> socials, boolean availableForWork,
                       String role, String about, List<Highlight> highlights, List<Language> languages) {}

    /** Dato destacado de "Sobre mí" (p. ej. value="20", label="personas coordinadas"). */
    record Highlight(String value, String label) {}

    record PortfolioView(ProfileView profile, List<SkillView> skills, List<ExperienceView> experience,
                         List<CertificationView> certifications, List<ProjectCard> featuredProjects,
                         List<EducationView> education, List<RecommendationView> recommendations) {}

    static ProjectCard card(Project p, String loc, ProjectHealthMonitor monitor) {
        return new ProjectCard(p.getSlug(), Localized.pick(p.getTitle(), loc), Localized.pick(p.getSummary(), loc),
                p.getCoverImageUrl(), p.getTechStack(), p.getCategory(), p.isFeatured(), firstRepo(p), p.getLiveUrl(),
                monitor.healthOf(p.getSlug()));
    }

    static String firstRepo(Project p) {
        return p.getRepositories().isEmpty() ? null : p.getRepositories().getFirst().url();
    }

    static ProjectDetail detail(Project p, String loc, ProjectHealthMonitor monitor) {
        return new ProjectDetail(p.getSlug(), Localized.pick(p.getTitle(), loc), Localized.pick(p.getSummary(), loc),
                Localized.pick(p.getArchitectureMd(), loc), Localized.pick(p.getChallengesMd(), loc), p.getCoverImageUrl(),
                p.getGallery(), p.getTechStack(), p.getCategory(), p.getRepositories(), p.getLiveUrl(), monitor.healthOf(p.getSlug()),
                p.getUpdatedAt().toString(), Localized.pick(p.getMyRole(), loc), Localized.pick(p.getContributionMd(), loc),
                p.getTeamSize(), p.getStartedOn(), p.getEndedOn(), p.getStage());
    }

    /**
     * Skills agrupadas: primero por el orden de su categoría y luego por el suyo. Cada una lleva el nombre de la
     * categoría, que la web usa como clave en stack.json (el orden de aparición es el orden de los grupos).
     */
    static List<SkillView> skills(List<SkillCategory> categories, List<Skill> skills) {
        Map<java.util.UUID, Integer> rank = new java.util.HashMap<>();
        Map<java.util.UUID, String> names = new java.util.HashMap<>();
        for (int i = 0; i < categories.size(); i++) {
            rank.put(categories.get(i).getId(), i);
            names.put(categories.get(i).getId(), categories.get(i).getName());
        }
        return skills.stream()
                .filter(s -> rank.containsKey(s.getCategoryId()))
                .sorted(java.util.Comparator.<Skill>comparingInt(s -> rank.get(s.getCategoryId())).thenComparingInt(Skill::getDisplayOrder))
                .map(s -> new SkillView(s.getName(), names.get(s.getCategoryId()), s.getIcon()))
                .toList();
    }

    static ExperienceView experience(Experience e, String loc) {
        return new ExperienceView(e.getCompany(), Localized.pick(e.getRole(), loc), Localized.pick(e.getDescription(), loc),
                e.getStartDate(), e.getEndDate(), e.getLocation(), e.getTech(), e.getKind());
    }

    static EducationView education(Education e, String loc) {
        return new EducationView(e.getInstitution(), Localized.pick(e.getDegree(), loc), Localized.pick(e.getDescription(), loc),
                e.getStartDate(), e.getEndDate(), e.getLocation());
    }

    static RecommendationView recommendation(Recommendation r, String loc) {
        return new RecommendationView(r.getAuthorName(), r.getAuthorTitle(), r.getAuthorOrg(), r.getRelationship(),
                Localized.pick(r.getQuote(), loc), r.getAvatarUrl(), r.getSourceUrl(), r.getGivenOn());
    }

    static CertificationView certification(Certification c) {
        return new CertificationView(c.getName(), c.getIssuer(), c.getIssuedOn(), c.getCredentialUrl(), c.getCredentialId());
    }

    static ProfileView profile(Profile p, String loc) {
        return new ProfileView(p.getFullName(), Localized.pick(p.getHeadline(), loc), Localized.pick(p.getBio(), loc),
                p.getLocation(), p.getContactEmail(), p.getAvatarUrl(), Localized.pick(p.getCvUrls(), loc), p.getSocials(),
                p.isAvailableForWork(), Localized.pick(p.getRole(), loc), Localized.pick(p.getAbout(), loc),
                highlights(Localized.pick(p.getHighlights(), loc)), p.getLanguages());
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

    static String locale(String raw) {
        return "en".equalsIgnoreCase(raw) ? "en" : "es";
    }
}
