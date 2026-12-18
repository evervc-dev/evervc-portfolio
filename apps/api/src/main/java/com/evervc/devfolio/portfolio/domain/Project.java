package com.evervc.devfolio.portfolio.domain;

import com.evervc.devfolio.portfolio.ContentStatus;
import jakarta.persistence.*;
import java.time.Instant;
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

    /** Texto completo (ambos idiomas) para el índice vectorial. */
    public String searchableText() {
        StringBuilder sb = new StringBuilder();
        for (String loc : List.of("es", "en")) {
            sb.append("# ").append(Localized.pick(title, loc)).append("\n\n")
              .append(Localized.pick(summary, loc)).append("\n\n")
              .append(Localized.pick(architectureMd, loc)).append("\n\n")
              .append(Localized.pick(challengesMd, loc)).append("\n\n");
        }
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
}
