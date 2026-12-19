package com.evervc.devfolio.portfolio.domain;

import com.evervc.devfolio.portfolio.ContentStatus;
import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "projects")
public class Project {

    @Id private UUID id;
    @Column(nullable = false, unique = true) private String slug;
    @JdbcTypeCode(SqlTypes.JSON) @Column(nullable = false) private Map<String, String> title;
    @JdbcTypeCode(SqlTypes.JSON) @Column(nullable = false) private Map<String, String> summary;
    @JdbcTypeCode(SqlTypes.JSON) @Column(name = "architecture_md") private Map<String, String> architectureMd;
    @JdbcTypeCode(SqlTypes.JSON) @Column(name = "challenges_md") private Map<String, String> challengesMd;
    @JdbcTypeCode(SqlTypes.JSON) @Column(nullable = false) private List<ProjectLink> repositories = new ArrayList<>();
    @JdbcTypeCode(SqlTypes.JSON) @Column(nullable = false) private List<ProjectImage> gallery = new ArrayList<>();
    @Column(name = "live_url") private String liveUrl;
    @Column(name = "health_url") private String healthUrl;
    @Column(name = "cover_image_url") private String coverImageUrl;
    @JdbcTypeCode(SqlTypes.JSON) @Column(name = "tech_stack", nullable = false) private List<String> techStack = new ArrayList<>();
    @Column(nullable = false) private String category;
    @Column(nullable = false) private boolean featured;
    @Column(name = "display_order", nullable = false) private int displayOrder;
    @Enumerated(EnumType.STRING) @Column(nullable = false) private ContentStatus status = ContentStatus.DRAFT;
    /** Tu papel en el proyecto (p. ej. "Backend developer · líder técnico"). */
    @JdbcTypeCode(SqlTypes.JSON) @Column(name = "my_role", nullable = false) private Map<String, String> myRole = Map.of();
    /** Markdown: qué hiciste tú y qué se logró (clave en proyectos de equipo). */
    @JdbcTypeCode(SqlTypes.JSON) @Column(name = "contribution_md", nullable = false) private Map<String, String> contributionMd = Map.of();
    @Column(name = "team_size") private Short teamSize;
    @Column(name = "started_on") private LocalDate startedOn;
    @Column(name = "ended_on") private LocalDate endedOn;
    @Enumerated(EnumType.STRING) private ProjectStage stage;
    @Column(name = "created_at", nullable = false) private Instant createdAt;
    @Column(name = "updated_at", nullable = false) private Instant updatedAt;

    protected Project() {}

    public Project(String slug, Instant now) {
        this.id = UUID.randomUUID();
        this.slug = slug;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public void update(String slug, Map<String, String> title, Map<String, String> summary, Map<String, String> architectureMd,
                       Map<String, String> challengesMd, List<ProjectLink> repositories, List<ProjectImage> gallery, String liveUrl, String healthUrl, String coverImageUrl,
                       List<String> techStack, String category, boolean featured, int displayOrder, ContentStatus status, Instant now) {
        this.slug = slug;
        this.title = title;
        this.summary = summary;
        this.architectureMd = architectureMd;
        this.challengesMd = challengesMd;
        this.repositories = repositories == null ? new ArrayList<>() : new ArrayList<>(repositories);
        this.gallery = gallery == null ? new ArrayList<>() : new ArrayList<>(gallery);
        this.liveUrl = liveUrl;
        this.healthUrl = healthUrl;
        this.coverImageUrl = coverImageUrl;
        this.techStack = techStack == null ? new ArrayList<>() : new ArrayList<>(techStack);
        this.category = category;
        this.featured = featured;
        this.displayOrder = displayOrder;
        this.status = status;
        this.updatedAt = now;
    }

    /** Contexto de tu participación. teamSize null = no se indica; endedOn null = sigue en curso. */
    public void updateContext(Map<String, String> myRole, Map<String, String> contributionMd, Integer teamSize,
                              LocalDate startedOn, LocalDate endedOn, ProjectStage stage) {
        this.myRole = myRole == null ? Map.of() : myRole;
        this.contributionMd = contributionMd == null ? Map.of() : contributionMd;
        this.teamSize = teamSize == null ? null : teamSize.shortValue();
        this.startedOn = startedOn;
        this.endedOn = endedOn;
        this.stage = stage;
    }

    /** Texto completo (ambos idiomas) para el índice vectorial. */
    public String searchableText() {
        StringBuilder sb = new StringBuilder();
        for (String loc : List.of("es", "en")) {
            sb.append("# ").append(Localized.pick(title, loc)).append("\n\n")
              .append(Localized.pick(summary, loc)).append("\n\n")
              .append(Localized.pick(architectureMd, loc)).append("\n\n")
              .append(Localized.pick(challengesMd, loc)).append("\n\n");
        }
        String role = Localized.pick(myRole, "es");
        if (!role.isBlank()) sb.append("Rol del autor del portafolio en el proyecto: ").append(role).append("\n");
        if (teamSize != null) sb.append(teamSize == 1 ? "Proyecto individual\n" : "Equipo de " + teamSize + " personas\n");
        if (startedOn != null) sb.append("Periodo: ").append(startedOn).append(" – ").append(endedOn == null ? "actualidad" : endedOn).append("\n");
        if (stage != null) sb.append("Estado: ").append(switch (stage) {
            case IN_PROGRESS -> "en desarrollo"; case COMPLETED -> "terminado"; case MAINTAINED -> "en mantenimiento"; case PAUSED -> "pausado";
        }).append("\n");
        String contribution = Localized.pick(contributionMd, "es");
        if (!contribution.isBlank()) sb.append("\n## Aporte personal del autor\n").append(contribution).append("\n\n");
        sb.append("Stack: ").append(String.join(", ", techStack));
        return sb.toString();
    }

    public UUID getId() { return id; }
    public String getSlug() { return slug; }
    public Map<String, String> getTitle() { return title; }
    public Map<String, String> getSummary() { return summary; }
    public Map<String, String> getArchitectureMd() { return architectureMd; }
    public Map<String, String> getChallengesMd() { return challengesMd; }
    public List<ProjectLink> getRepositories() { return repositories; }
    public List<ProjectImage> getGallery() { return gallery; }
    public String getLiveUrl() { return liveUrl; }
    public String getHealthUrl() { return healthUrl; }
    public String getCoverImageUrl() { return coverImageUrl; }
    public List<String> getTechStack() { return techStack; }
    public String getCategory() { return category; }
    public boolean isFeatured() { return featured; }
    public int getDisplayOrder() { return displayOrder; }
    public ContentStatus getStatus() { return status; }
    public Instant getUpdatedAt() { return updatedAt; }
    public Map<String, String> getMyRole() { return myRole; }
    public Map<String, String> getContributionMd() { return contributionMd; }
    public Integer getTeamSize() { return teamSize == null ? null : teamSize.intValue(); }
    public LocalDate getStartedOn() { return startedOn; }
    public LocalDate getEndedOn() { return endedOn; }
    public ProjectStage getStage() { return stage; }
}
