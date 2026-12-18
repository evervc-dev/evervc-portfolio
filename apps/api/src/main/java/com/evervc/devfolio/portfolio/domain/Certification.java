package com.evervc.devfolio.portfolio.domain;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "certifications")
public class Certification {
    @Id private UUID id;
    @Column(nullable = false) private String name;
    @Column(nullable = false) private String issuer;
    @Column(name = "issued_on") private LocalDate issuedOn;
    @Column(name = "credential_url") private String credentialUrl;
    @Column(name = "credential_id") private String credentialId;
    @Column(name = "display_order", nullable = false) private int displayOrder;

    protected Certification() {}

    public Certification(UUID id) { this.id = id; }

    public void update(String name, String issuer, LocalDate issuedOn, String credentialUrl, String credentialId, int displayOrder) {
        this.name = name;
        this.issuer = issuer;
        this.issuedOn = issuedOn;
        this.credentialUrl = credentialUrl;
        this.credentialId = credentialId;
        this.displayOrder = displayOrder;
    }

    public UUID getId() { return id; }
    public String getName() { return name; }
    public String getIssuer() { return issuer; }
    public LocalDate getIssuedOn() { return issuedOn; }
    public String getCredentialUrl() { return credentialUrl; }
    public String getCredentialId() { return credentialId; }
    public int getDisplayOrder() { return displayOrder; }
}
