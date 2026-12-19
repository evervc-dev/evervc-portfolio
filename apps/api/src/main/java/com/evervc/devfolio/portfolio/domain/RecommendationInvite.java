package com.evervc.devfolio.portfolio.domain;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

/** Enlace privado y de un solo uso para que alguien escriba una recomendación. Del token solo se guarda el hash. */
@Entity
@Table(name = "recommendation_invites")
public class RecommendationInvite {

    public enum State { ACTIVE, USED, EXPIRED }

    @Id private UUID id;
    @Column(name = "token_hash", nullable = false, unique = true) private String tokenHash;
    @Column(name = "recipient_name", nullable = false) private String recipientName;
    private String message;
    @Column(name = "created_at", nullable = false) private Instant createdAt;
    @Column(name = "expires_at", nullable = false) private Instant expiresAt;
    @Column(name = "used_at") private Instant usedAt;
    @Column(name = "recommendation_id") private UUID recommendationId;

    protected RecommendationInvite() {}

    public RecommendationInvite(String tokenHash, String recipientName, String message, Instant now, Instant expiresAt) {
        this.id = UUID.randomUUID();
        this.tokenHash = tokenHash;
        this.recipientName = recipientName;
        this.message = message;
        this.createdAt = now;
        this.expiresAt = expiresAt;
    }

    public State state(Instant now) {
        if (usedAt != null) return State.USED;
        return now.isAfter(expiresAt) ? State.EXPIRED : State.ACTIVE;
    }

    public void use(UUID recommendationId, Instant now) {
        this.usedAt = now;
        this.recommendationId = recommendationId;
    }

    public UUID getId() { return id; }
    public String getRecipientName() { return recipientName; }
    public String getMessage() { return message; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getExpiresAt() { return expiresAt; }
    public Instant getUsedAt() { return usedAt; }
    public UUID getRecommendationId() { return recommendationId; }
}
