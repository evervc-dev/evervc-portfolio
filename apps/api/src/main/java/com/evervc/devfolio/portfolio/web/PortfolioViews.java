package com.evervc.devfolio.portfolio.web;

import com.evervc.devfolio.portfolio.application.ProjectHealthMonitor;
import com.evervc.devfolio.portfolio.domain.*;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/** DTOs públicos ya localizados: el frontend no conoce la forma bilingüe de la BD. */
final class PortfolioViews {
    private PortfolioViews() {}

    record ProjectCard(String slug, String title, String summary, String coverImageUrl, List<String> techStack,
                       String category, boolean featured, String repoUrl, String liveUrl, ProjectHealthMonitor.Health health) {}

    record ProjectDetail(String slug, String title, String summary, String architectureMd, String challengesMd,
                         String coverImageUrl, List<String> techStack, String category, String repoUrl, String liveUrl,
                         ProjectHealthMonitor.Health health, String updatedAt) {}

    record SkillView(String name, String category, int level, String icon) {}
    record ExperienceView(String company, String role, String description, LocalDate startDate, LocalDate endDate, String location, List<String> tech) {}
    record CertificationView(String name, String issuer, LocalDate issuedOn, String credentialUrl) {}
    record ProfileView(String fullName, String headline, String bio, String location, String contactEmail, String avatarUrl,
                       String cvUrl, Map<String, String> socials, boolean availableForWork,
                       String role, String about, List<Highlight> highlights) {}

    /** Dato destacado de "Sobre mí" (p. ej. value="20", label="personas coordinadas"). */
    record Highlight(String value, String label) {}

    record PortfolioView(ProfileView profile, List<SkillView> skills, List<ExperienceView> experience,
                         List<CertificationView> certifications, List<ProjectCard> featuredProjects) {}

    static ProjectCard card(Project p, String loc, ProjectHealthMonitor monitor) {
        return new ProjectCard(p.getSlug(), Localized.pick(p.getTitle(), loc), Localized.pick(p.getSummary(), loc),
                p.getCoverImageUrl(), p.getTechStack(), p.getCategory(), p.isFeatured(), p.getRepoUrl(), p.getLiveUrl(),
                monitor.healthOf(p.getSlug()));
    }

    static ProjectDetail detail(Project p, String loc, ProjectHealthMonitor monitor) {
        return new ProjectDetail(p.getSlug(), Localized.pick(p.getTitle(), loc), Localized.pick(p.getSummary(), loc),
                Localized.pick(p.getArchitectureMd(), loc), Localized.pick(p.getChallengesMd(), loc), p.getCoverImageUrl(),
                p.getTechStack(), p.getCategory(), p.getRepoUrl(), p.getLiveUrl(), monitor.healthOf(p.getSlug()),
                p.getUpdatedAt().toString());
    }

    static SkillView skill(Skill s) {
        return new SkillView(s.getName(), s.getCategory().name(), s.getLevel(), s.getIcon());
    }

    static ExperienceView experience(Experience e, String loc) {
        return new ExperienceView(e.getCompany(), Localized.pick(e.getRole(), loc), Localized.pick(e.getDescription(), loc),
                e.getStartDate(), e.getEndDate(), e.getLocation(), e.getTech());
    }

    static CertificationView certification(Certification c) {
        return new CertificationView(c.getName(), c.getIssuer(), c.getIssuedOn(), c.getCredentialUrl());
    }

    static ProfileView profile(Profile p, String loc) {
        return new ProfileView(p.getFullName(), Localized.pick(p.getHeadline(), loc), Localized.pick(p.getBio(), loc),
                p.getLocation(), p.getContactEmail(), p.getAvatarUrl(), Localized.pick(p.getCvUrls(), loc), p.getSocials(),
                p.isAvailableForWork(), Localized.pick(p.getRole(), loc), Localized.pick(p.getAbout(), loc),
                highlights(Localized.pick(p.getHighlights(), loc)));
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
