package com.evervc.devfolio.portfolio.application;

import com.evervc.devfolio.portfolio.ContentStatus;
import com.evervc.devfolio.portfolio.PortfolioChanged;
import com.evervc.devfolio.portfolio.ProjectPublished;
import com.evervc.devfolio.portfolio.ProjectUnpublished;
import com.evervc.devfolio.portfolio.domain.*;
import com.evervc.devfolio.shared.text.Slugs;
import com.evervc.devfolio.translation.SourceTextChanged;
import com.evervc.devfolio.shared.web.Constraints;
import com.evervc.devfolio.shared.web.FieldErrorsException;
import com.evervc.devfolio.shared.web.LocalizedRequired;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import com.evervc.devfolio.shared.web.ConflictException;
import com.evervc.devfolio.shared.web.NotFoundException;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class PortfolioService {

    public record ProjectCommand(String slug, Map<String, String> title, Map<String, String> summary,
                                 Map<String, String> architectureMd, Map<String, String> challengesMd,
                                 List<ProjectLink> repositories, List<ProjectImage> gallery,
                                 String liveUrl, String healthUrl, String coverImageUrl,
                                 List<String> techStack, String category, boolean featured, int displayOrder,
                                 ContentStatus status, Map<String, String> myRole, Map<String, String> contributionMd,
                                 Integer teamSize, LocalDate startedOn, LocalDate endedOn, ProjectStage stage) {}

    public record SkillCommand(
            @NotBlank(message = "Escribe el nombre") @Size(max = 80, message = "Máximo 80 caracteres") String name,
            @NotNull(message = "Elige una categoría") UUID categoryId,
            @Size(max = 80, message = "Máximo 80 caracteres") String icon,
            @Min(value = 0, message = "No puede ser negativo") int displayOrder) {}

    public record SkillCategoryCommand(
            @NotBlank(message = "Escribe el nombre") @Size(max = 40, message = "Máximo 40 caracteres") String name,
            @Min(value = 0, message = "No puede ser negativo") int displayOrder) {}

    public record ExperienceCommand(
            @NotBlank(message = "Escribe la empresa") @Size(max = 120, message = "Máximo 120 caracteres") String company,
            @LocalizedRequired(message = "Escribe el rol") Map<String, String> role,
            Map<String, String> description,
            @NotNull(message = "Elige la fecha de inicio") LocalDate startDate,
            LocalDate endDate,
            @Size(max = 120, message = "Máximo 120 caracteres") String location,
            List<String> tech,
            @Min(value = 0, message = "No puede ser negativo") int displayOrder,
            Experience.Kind kind) {
        public ExperienceCommand {
            description = description == null ? Map.of() : description;
            tech = tech == null ? List.of() : tech;
            kind = kind == null ? Experience.Kind.JOB : kind;
        }
    }

    public record EducationCommand(
            @NotBlank(message = "Escribe la institución") @Size(max = 160, message = "Máximo 160 caracteres") String institution,
            @LocalizedRequired(message = "Escribe el título o la carrera") Map<String, String> degree,
            Map<String, String> description,
            @NotNull(message = "Elige la fecha de inicio") LocalDate startDate,
            LocalDate endDate,
            @Size(max = 120, message = "Máximo 120 caracteres") String location,
            @Min(value = 0, message = "No puede ser negativo") int displayOrder) {
        public EducationCommand {
            description = description == null ? Map.of() : description;
        }
    }

    public record RecommendationCommand(
            @NotBlank(message = "Escribe el nombre") @Size(max = 120, message = "Máximo 120 caracteres") String authorName,
            @Size(max = 160, message = "Máximo 160 caracteres") String authorTitle,
            @Size(max = 160, message = "Máximo 160 caracteres") String authorOrg,
            Recommendation.Relationship relationship,
            @LocalizedRequired(message = "Escribe la recomendación") Map<String, String> quote,
            @Size(max = 500, message = "Máximo 500 caracteres") @Pattern(regexp = Constraints.HTTP_URL, message = Constraints.HTTP_URL_MSG) String avatarUrl,
            @Size(max = 500, message = "Máximo 500 caracteres") @Pattern(regexp = Constraints.HTTP_URL, message = Constraints.HTTP_URL_MSG) String sourceUrl,
            LocalDate givenOn,
            boolean visible,
            @Min(value = 0, message = "No puede ser negativo") int displayOrder) {
        public RecommendationCommand {
            authorTitle = blankToNull(authorTitle);
            authorOrg = blankToNull(authorOrg);
            avatarUrl = blankToNull(avatarUrl);
            sourceUrl = blankToNull(sourceUrl);
        }
    }

    private static String blankToNull(String s) {
        return s == null || s.isBlank() ? null : s.strip();
    }

    public record CertificationCommand(
            @NotBlank(message = "Escribe el nombre") @Size(max = 160, message = "Máximo 160 caracteres") String name,
            @NotBlank(message = "Escribe el emisor") @Size(max = 120, message = "Máximo 120 caracteres") String issuer,
            LocalDate issuedOn,
            @Size(max = 500, message = "Máximo 500 caracteres") @Pattern(regexp = Constraints.HTTP_URL, message = Constraints.HTTP_URL_MSG) String credentialUrl,
            @Size(max = 120, message = "Máximo 120 caracteres") String credentialId,
            @Min(value = 0, message = "No puede ser negativo") int displayOrder) {
        public CertificationCommand {
            credentialId = credentialId == null || credentialId.isBlank() ? null : credentialId.strip();
        }
    }

    public record ProfileCommand(
            @NotBlank(message = "Escribe tu nombre") @Size(max = 120, message = "Máximo 120 caracteres") String fullName,
            @LocalizedRequired(message = "Escribe el titular") Map<String, String> headline,
            Map<String, String> bio,
            @Size(max = 120, message = "Máximo 120 caracteres") String location,
            @Email(message = "Correo no válido") @Size(max = 254, message = "Máximo 254 caracteres") String contactEmail,
            @Size(max = 500, message = "Máximo 500 caracteres") @Pattern(regexp = Constraints.HTTP_URL, message = Constraints.HTTP_URL_MSG) String avatarUrl,
            Map<String, String> cvUrls, Map<String, String> socials, boolean availableForWork,
            Map<String, String> role, Map<String, String> about, Map<String, String> highlights,
            @Size(max = 8, message = "Máximo 8 idiomas") List<@jakarta.validation.Valid Language> languages) {
        public ProfileCommand {
            languages = languages == null ? List.of() : languages;
            bio = bio == null ? Map.of() : bio;
            cvUrls = cvUrls == null ? Map.of() : cvUrls;
            socials = socials == null ? Map.of() : socials;
            role = role == null ? Map.of() : role;
            about = about == null ? Map.of() : about;
            highlights = highlights == null ? Map.of() : highlights;
        }
    }

    private final ProjectRepository projects;
    private final SkillRepository skills;
    private final SkillCategoryRepository skillCategories;
    private final ExperienceRepository experiences;
    private final CertificationRepository certifications;
    private final ProfileRepository profiles;
    private final EducationRepository education;
    private final RecommendationRepository recommendations;
    private final ApplicationEventPublisher events;
    private final Clock clock;

    public PortfolioService(ProjectRepository projects, SkillRepository skills, SkillCategoryRepository skillCategories, ExperienceRepository experiences,
                            CertificationRepository certifications, ProfileRepository profiles,
                            EducationRepository education, RecommendationRepository recommendations,
                            ApplicationEventPublisher events, Clock clock) {
        this.education = education;
        this.recommendations = recommendations;
        this.projects = projects;
        this.skills = skills;
        this.skillCategories = skillCategories;
        this.experiences = experiences;
        this.certifications = certifications;
        this.profiles = profiles;
        this.events = events;
        this.clock = clock;
    }

    // ---------- Proyectos ----------

    public Project createProject(ProjectCommand cmd) {
        String slug = slugFor(cmd);
        if (projects.existsBySlug(slug)) throw FieldErrorsException.of("slug", "Ya existe un proyecto con el slug «" + slug + "»");
        Project p = new Project(slug, clock.instant());
        apply(p, cmd, slug, null);
        return projects.save(p);
    }

    public Project updateProject(UUID id, ProjectCommand cmd) {
        Project p = projects.findById(id).orElseThrow(() -> new NotFoundException("Proyecto no encontrado"));
        String slug = slugFor(cmd);
        if (projects.existsBySlugAndIdNot(slug, id)) throw FieldErrorsException.of("slug", "Ya existe un proyecto con el slug «" + slug + "»");
        ContentStatus before = p.getStatus();
        apply(p, cmd, slug, before);
        return p;
    }

    public void deleteProject(UUID id) {
        Project p = projects.findById(id).orElseThrow(() -> new NotFoundException("Proyecto no encontrado"));
        projects.delete(p);
        events.publishEvent(new ProjectUnpublished(p.getId(), p.getSlug()));
        changed("/projects/" + p.getSlug());
    }

    private void apply(Project p, ProjectCommand c, String slug, ContentStatus before) {
        p.update(slug, c.title(), c.summary(), c.architectureMd(), c.challengesMd(), c.repositories(), c.gallery(), c.liveUrl(), c.healthUrl(),
                c.coverImageUrl(), c.techStack(), c.category(), c.featured(), c.displayOrder(), c.status(), clock.instant());
        if (c.startedOn() != null && c.endedOn() != null && c.endedOn().isBefore(c.startedOn()))
            throw FieldErrorsException.of("endedOn", "No puede ser anterior a la fecha de inicio");
        p.updateContext(c.myRole(), c.contributionMd(), c.teamSize(), c.startedOn(), c.endedOn(), c.stage());
        if (p.getStatus() == ContentStatus.PUBLISHED) {
            events.publishEvent(new ProjectPublished(p.getId(), slug, Localized.pick(p.getTitle(), "es"), p.searchableText()));
        } else if (before == ContentStatus.PUBLISHED) {
            events.publishEvent(new ProjectUnpublished(p.getId(), slug));
        }
        changed("/projects/" + slug);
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
        if (c.categoryId() == null || !skillCategories.existsById(c.categoryId())) throw FieldErrorsException.of("categoryId", "Elige una categoría existente");
        Skill s = id == null ? new Skill(c.name(), c.categoryId(), c.icon(), c.displayOrder())
                : skills.findById(id).orElseThrow(() -> new NotFoundException("Skill no encontrada"));
        if (id != null) s.update(c.name(), c.categoryId(), c.icon(), c.displayOrder());
        changed();
        return skills.save(s);
    }

    public Experience saveExperience(UUID id, ExperienceCommand c) {
        if (c.endDate() != null && c.startDate() != null && c.endDate().isBefore(c.startDate()))
            throw FieldErrorsException.of("endDate", "No puede ser anterior a la fecha de inicio");
        Experience e = id == null ? new Experience(UUID.randomUUID())
                : experiences.findById(id).orElseThrow(() -> new NotFoundException("Experiencia no encontrada"));
        e.update(c.company(), c.role(), c.description(), c.startDate(), c.endDate(), c.location(), c.tech(), c.displayOrder(), c.kind());
        changed();
        return experiences.save(e);
    }

    public Education saveEducation(UUID id, EducationCommand c) {
        if (c.endDate() != null && c.startDate() != null && c.endDate().isBefore(c.startDate()))
            throw FieldErrorsException.of("endDate", "No puede ser anterior a la fecha de inicio");
        Education e = id == null ? new Education(UUID.randomUUID())
                : education.findById(id).orElseThrow(() -> new NotFoundException("Formación no encontrada"));
        e.update(c.institution(), c.degree(), c.description(), c.startDate(), c.endDate(), c.location(), c.displayOrder());
        changed();
        return education.save(e);
    }

    public Recommendation saveRecommendation(UUID id, RecommendationCommand c) {
        Recommendation r = id == null ? new Recommendation(UUID.randomUUID())
                : recommendations.findById(id).orElseThrow(() -> new NotFoundException("Recomendación no encontrada"));
        // Las palabras de quien la escribió desde una invitación no se editan: solo se publican o no
        boolean authored = r.getOrigin() == Recommendation.Origin.INVITE;
        if (authored && (!c.authorName().strip().equals(r.getAuthorName()) || !Objects.equals(es(c.quote()), es(r.getQuote()))))
            throw FieldErrorsException.of("quote", "La escribió su autor: no puedes cambiar su nombre ni su texto");
        // Pendiente: se guarda oculta hasta aprobarla desde la bandeja
        boolean visible = c.visible() && r.getStatus() == Recommendation.Status.APPROVED;
        r.update(c.authorName().strip(), c.authorTitle(), c.authorOrg(), c.relationship(), authored ? r.getQuote() : c.quote(), c.avatarUrl(), c.sourceUrl(),
                c.givenOn(), visible, c.displayOrder());
        changed();
        return recommendations.save(r);
    }

    public Certification saveCertification(UUID id, CertificationCommand c) {
        Certification e = id == null ? new Certification(UUID.randomUUID())
                : certifications.findById(id).orElseThrow(() -> new NotFoundException("Certificación no encontrada"));
        e.update(c.name(), c.issuer(), c.issuedOn(), c.credentialUrl(), c.credentialId(), c.displayOrder());
        changed();
        return certifications.save(e);
    }

    public SkillCategory saveSkillCategory(UUID id, SkillCategoryCommand c) {
        String name = c.name() == null ? "" : c.name().strip();
        if (name.isEmpty() || name.length() > 40) throw FieldErrorsException.of("name", "Debe tener entre 1 y 40 caracteres");
        if (skillCategories.existsByNameIgnoreCaseAndIdNot(name, id == null ? new UUID(0, 0) : id))
            throw FieldErrorsException.of("name", "Ya existe una categoría «" + name + "»");
        SkillCategory cat = id == null ? new SkillCategory(UUID.randomUUID())
                : skillCategories.findById(id).orElseThrow(() -> new NotFoundException("Categoría no encontrada"));
        cat.update(name, c.displayOrder());
        changed();
        return skillCategories.save(cat);
    }

    /** No se borra una categoría con skills: primero hay que moverlas (evita perder tecnologías sin querer). */
    public void deleteSkillCategory(UUID id) {
        if (skills.existsByCategoryId(id)) throw new ConflictException("La categoría tiene tecnologías: muévelas a otra antes de eliminarla");
        skillCategories.deleteById(id);
        changed();
    }

    public void deleteSkill(UUID id) { skills.deleteById(id); changed(); }
    public void deleteExperience(UUID id) { experiences.deleteById(id); changed(); }
    public void deleteCertification(UUID id) { certifications.deleteById(id); changed(); }
    public void deleteEducation(UUID id) { education.deleteById(id); changed(); }
    public void deleteRecommendation(UUID id) { recommendations.deleteById(id); changed(); }

    public Profile saveProfile(ProfileCommand c) {
        Profile p = profiles.findById((short) 1).orElseThrow(() -> new NotFoundException("Perfil no inicializado"));
        p.update(c.fullName(), c.headline(), c.bio(), c.location(), c.contactEmail(), c.avatarUrl(), c.cvUrls(), c.socials(), c.availableForWork(),
                c.role(), c.about(), c.highlights(), c.languages());
        changed();
        return p;
    }

    @Transactional(readOnly = true) public List<Skill> skills() { return skills.findAllByOrderByDisplayOrderAsc(); }
    @Transactional(readOnly = true) public List<SkillCategory> skillCategories() { return skillCategories.findAllByOrderByDisplayOrderAscNameAsc(); }
    @Transactional(readOnly = true) public List<Experience> experiences() { return experiences.findAllByOrderByDisplayOrderAsc(); }
    @Transactional(readOnly = true) public List<Certification> certifications() { return certifications.findAllByOrderByDisplayOrderAsc(); }
    @Transactional(readOnly = true) public List<Education> education() { return education.findAllByOrderByDisplayOrderAsc(); }
    @Transactional(readOnly = true) public List<Recommendation> recommendations() { return recommendations.findAllByOrderByDisplayOrderAsc(); }
    @Transactional(readOnly = true) public List<Recommendation> visibleRecommendations() {
        return recommendations.findByVisibleTrueAndStatusOrderByDisplayOrderAsc(Recommendation.Status.APPROVED);
    }
    @Transactional(readOnly = true) public Profile profile() {
        return profiles.findById((short) 1).orElseThrow(() -> new NotFoundException("Perfil no inicializado"));
    }

    private static String es(Map<String, String> m) {
        return m == null ? null : m.get("es");
    }

    public Recommendation approveRecommendation(UUID id) {
        Recommendation r = recommendations.findById(id).orElseThrow(() -> new NotFoundException("Recomendación no encontrada"));
        r.approve();
        changed();
        return r;
    }

    private void changed() {
        changed("/");
    }

    private void changed(String path) {
        events.publishEvent(new PortfolioChanged(path));
        events.publishEvent(new SourceTextChanged());
    }
}
