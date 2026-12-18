package com.evervc.devfolio.portfolio.domain;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.util.Map;
import java.util.UUID;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** Recomendación de un docente, jefe, compañero o cliente. Solo las visibles se publican. */
@Entity
@Table(name = "recommendations")
public class Recommendation {

    public enum Relationship { TEACHER, MANAGER, COLLEAGUE, CLASSMATE, CLIENT, OTHER }

    @Id private UUID id;
    @Column(name = "author_name", nullable = false) private String authorName;
    @Column(name = "author_title") private String authorTitle;
    @Column(name = "author_org") private String authorOrg;
    @Enumerated(EnumType.STRING) @Column(nullable = false) private Relationship relationship = Relationship.OTHER;
    @JdbcTypeCode(SqlTypes.JSON) @Column(nullable = false) private Map<String, String> quote;
    @Column(name = "avatar_url") private String avatarUrl;
    @Column(name = "source_url") private String sourceUrl;
    @Column(name = "given_on") private LocalDate givenOn;
    @Column(nullable = false) private boolean visible = true;
    @Column(name = "display_order", nullable = false) private int displayOrder;

    protected Recommendation() {}

    public Recommendation(UUID id) { this.id = id; }

    public void update(String authorName, String authorTitle, String authorOrg, Relationship relationship, Map<String, String> quote,
                       String avatarUrl, String sourceUrl, LocalDate givenOn, boolean visible, int displayOrder) {
        this.authorName = authorName;
        this.authorTitle = authorTitle;
        this.authorOrg = authorOrg;
        this.relationship = relationship == null ? Relationship.OTHER : relationship;
        this.quote = quote;
        this.avatarUrl = avatarUrl;
        this.sourceUrl = sourceUrl;
        this.givenOn = givenOn;
        this.visible = visible;
        this.displayOrder = displayOrder;
    }

    public UUID getId() { return id; }
    public String getAuthorName() { return authorName; }
    public String getAuthorTitle() { return authorTitle; }
    public String getAuthorOrg() { return authorOrg; }
    public Relationship getRelationship() { return relationship; }
    public Map<String, String> getQuote() { return quote; }
    public String getAvatarUrl() { return avatarUrl; }
    public String getSourceUrl() { return sourceUrl; }
    public LocalDate getGivenOn() { return givenOn; }
    public boolean isVisible() { return visible; }
    public int getDisplayOrder() { return displayOrder; }
}
