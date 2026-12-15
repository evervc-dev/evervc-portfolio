package com.evervc.devfolio.portfolio.application;

import com.evervc.devfolio.portfolio.ContentStatus;
import com.evervc.devfolio.portfolio.PortfolioChanged;
import com.evervc.devfolio.portfolio.ProjectPublished;
import com.evervc.devfolio.portfolio.ProjectUnpublished;
import com.evervc.devfolio.portfolio.domain.*;
import com.evervc.devfolio.shared.text.Slugs;
import com.evervc.devfolio.shared.web.ConflictException;
import com.evervc.devfolio.shared.web.NotFoundException;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class PortfolioService {

    public record ProjectCommand(String slug, Map<String, String> title, Map<String, String> summary,
                                 Map<String, String> architectureMd, Map<String, String> challengesMd,
                                 String repoUrl, String liveUrl, String healthUrl, String coverImageUrl,
                                 List<String> techStack, String category, boolean featured, int displayOrder,
                                 ContentStatus status) {}

    public record SkillCommand(String name, Skill.Category category, int level, String icon, int displayOrder) {}

    public record ExperienceCommand(String company, Map<String, String> role, Map<String, String> description,
                                    LocalDate startDate, LocalDate endDate, String location, List<String> tech, int displayOrder) {}

    public record CertificationCommand(String name, String issuer, LocalDate issuedOn, String credentialUrl, int displayOrder) {}

    public record ProfileCommand(String fullName, Map<String, String> headline, Map<String, String> bio, String location,
                                 String contactEmail, String avatarUrl, Map<String, String> cvUrls,
                                 Map<String, String> socials, boolean availableForWork,
                                 Map<String, String> role, Map<String, String> about, Map<String, String> highlights) {}

    private final ProjectRepository projects;
    private final SkillRepository skills;
    private final ExperienceRepository experiences;
    private final CertificationRepository certifications;
    private final ProfileRepository profiles;
    private final ApplicationEventPublisher events;
    private final Clock clock;

    public PortfolioService(ProjectRepository projects, SkillRepository skills, ExperienceRepository experiences,
                            CertificationRepository certifications, ProfileRepository profiles,
                            ApplicationEventPublisher events, Clock clock) {
        this.projects = projects;
        this.skills = skills;
        this.experiences = experiences;
        this.certifications = certifications;
        this.profiles = profiles;
        this.events = events;
        this.clock = clock;
    }

    // ---------- Proyectos ----------

    public Project createProject(ProjectCommand cmd) {
        String slug = slugFor(cmd);
        if (projects.existsBySlug(slug)) throw new ConflictException("Ya existe un proyecto con slug " + slug);
        Project p = new Project(slug, clock.instant());
        apply(p, cmd, slug, null);
        return projects.save(p);
    }

    public Project updateProject(UUID id, ProjectCommand cmd) {
        Project p = projects.findById(id).orElseThrow(() -> new NotFoundException("Proyecto no encontrado"));
        String slug = slugFor(cmd);
        if (projects.existsBySlugAndIdNot(slug, id)) throw new ConflictException("Ya existe un proyecto con slug " + slug);
        ContentStatus before = p.getStatus();
        apply(p, cmd, slug, before);
        return p;
    }

    public void deleteProject(UUID id) {
        Project p = projects.findById(id).orElseThrow(() -> new NotFoundException("Proyecto no encontrado"));
        projects.delete(p);
        events.publishEvent(new ProjectUnpublished(p.getId(), p.getSlug()));
        events.publishEvent(new PortfolioChanged("/projects/" + p.getSlug()));
    }

    private void apply(Project p, ProjectCommand c, String slug, ContentStatus before) {
        p.update(slug, c.title(), c.summary(), c.architectureMd(), c.challengesMd(), c.repoUrl(), c.liveUrl(), c.healthUrl(),
                c.coverImageUrl(), c.techStack(), c.category(), c.featured(), c.displayOrder(), c.status(), clock.instant());
        if (p.getStatus() == ContentStatus.PUBLISHED) {
            events.publishEvent(new ProjectPublished(p.getId(), slug, Localized.pick(p.getTitle(), "es"), p.searchableText()));
        } else if (before == ContentStatus.PUBLISHED) {
            events.publishEvent(new ProjectUnpublished(p.getId(), slug));
        }
        events.publishEvent(new PortfolioChanged("/projects/" + slug));
    }

    private static String slugFor(ProjectCommand c) {
        String s = c.slug() != null && !c.slug().isBlank() ? c.slug() : Localized.pick(c.title(), "es");
        return Slugs.of(s);
    }

    @Transactional(readOnly = true)
    public List<Project> allProjects() {
        return projects.findAllByOrderByDisplayOrderAsc();
    }

    @Transactional(readOnly = true)
    public List<Project> publishedProjects() {
        return projects.findByStatusOrderByDisplayOrderAsc(ContentStatus.PUBLISHED);
    }

    @Transactional(readOnly = true)
    public Project publishedProject(String slug) {
        return projects.findBySlugAndStatus(slug, ContentStatus.PUBLISHED).orElseThrow(() -> new NotFoundException("Proyecto no encontrado"));
    }

    // ---------- Skills / experiencia / certificaciones / perfil ----------

    public Skill saveSkill(UUID id, SkillCommand c) {
        Skill s = id == null ? new Skill(c.name(), c.category(), c.level(), c.icon(), c.displayOrder())
                : skills.findById(id).orElseThrow(() -> new NotFoundException("Skill no encontrada"));
        if (id != null) s.update(c.name(), c.category(), c.level(), c.icon(), c.displayOrder());
        changed();
        return skills.save(s);
    }

    public Experience saveExperience(UUID id, ExperienceCommand c) {
        Experience e = id == null ? new Experience(UUID.randomUUID())
                : experiences.findById(id).orElseThrow(() -> new NotFoundException("Experiencia no encontrada"));
        e.update(c.company(), c.role(), c.description(), c.startDate(), c.endDate(), c.location(), c.tech(), c.displayOrder());
        changed();
        return experiences.save(e);
    }

    public Certification saveCertification(UUID id, CertificationCommand c) {
        Certification e = id == null ? new Certification(UUID.randomUUID())
                : certifications.findById(id).orElseThrow(() -> new NotFoundException("Certificación no encontrada"));
        e.update(c.name(), c.issuer(), c.issuedOn(), c.credentialUrl(), c.displayOrder());
        changed();
        return certifications.save(e);
    }

    public void deleteSkill(UUID id) { skills.deleteById(id); changed(); }
    public void deleteExperience(UUID id) { experiences.deleteById(id); changed(); }
    public void deleteCertification(UUID id) { certifications.deleteById(id); changed(); }

    public Profile saveProfile(ProfileCommand c) {
        Profile p = profiles.findById((short) 1).orElseThrow(() -> new NotFoundException("Perfil no inicializado"));
        p.update(c.fullName(), c.headline(), c.bio(), c.location(), c.contactEmail(), c.avatarUrl(), c.cvUrls(), c.socials(), c.availableForWork(),
                c.role(), c.about(), c.highlights());
        changed();
        return p;
    }

    @Transactional(readOnly = true) public List<Skill> skills() { return skills.findAllByOrderByDisplayOrderAsc(); }
    @Transactional(readOnly = true) public List<Experience> experiences() { return experiences.findAllByOrderByDisplayOrderAsc(); }
    @Transactional(readOnly = true) public List<Certification> certifications() { return certifications.findAllByOrderByDisplayOrderAsc(); }
    @Transactional(readOnly = true) public Profile profile() {
        return profiles.findById((short) 1).orElseThrow(() -> new NotFoundException("Perfil no inicializado"));
    }

    private void changed() {
        events.publishEvent(new PortfolioChanged("/"));
    }
}
