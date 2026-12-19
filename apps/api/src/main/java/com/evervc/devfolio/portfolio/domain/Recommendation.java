package com.evervc.devfolio.portfolio.domain;

import jakarta.persistence.*;
import java.time.Instant;
import java.time.LocalDate;
import java.util.Map;
import java.util.UUID;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/**
 * Recomendación de un docente, jefe, compañero o cliente. Se publica si está aprobada y visible.
 * Origen INVITE: la escribió su autor desde un enlace privado; entra PENDING y el dueño no puede cambiar el texto.
 */
@Entity
@Table(name = "recommendations")
public class Recommendation {

    public enum Relationship { TEACHER, MANAGER, COLLEAGUE, CLASSMATE, CLIENT, OTHER }
    public enum Origin { MANUAL, INVITE }
    public enum Status { PENDING, APPROVED }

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
    @Enumerated(EnumType.STRING) @Column(nullable = false) private Origin origin = Origin.MANUAL;
    @Enumerated(EnumType.STRING) @Column(nullable = false) private Status status = Status.APPROVED;
    @Column(name = "author_email") private String authorEmail;
    @Column(name = "consented_at") private Instant consentedAt;
    @Column(name = "submitted_at") private Instant submittedAt;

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

    /** Recomendación enviada por su autor desde una invitación: pendiente y oculta hasta que el dueño la apruebe. */
    public static Recommendation fromInvite(String authorName, String authorTitle, String authorOrg, Relationship relationship, String quote,
                                            String authorEmail, String sourceUrl, Instant now) {
        Recommendation r = new Recommendation(UUID.randomUUID());
        r.update(authorName, authorTitle, authorOrg, relationship, Map.of("es", quote), null, sourceUrl, now.atZone(java.time.ZoneOffset.UTC).toLocalDate(), false, 0);
        r.origin = Origin.INVITE;
        r.status = Status.PENDING;
        r.authorEmail = authorEmail;
        r.consentedAt = now;
        r.submittedAt = now;
        return r;
    }

    /** Aprobar: pasa a publicada y visible (el dueño puede ocultarla luego). */
    public void approve() {
        this.status = Status.APPROVED;
        this.visible = true;
    }

    public boolean isPublic() { return visible && status == Status.APPROVED; }

    public UUID getId() { return id; }
    public Origin getOrigin() { return origin; }
    public Status getStatus() { return status; }
    public String getAuthorEmail() { return authorEmail; }
    public Instant getConsentedAt() { return consentedAt; }
    public Instant getSubmittedAt() { return submittedAt; }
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
