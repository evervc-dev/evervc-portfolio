package com.evervc.devfolio.contact.domain;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "contact_messages")
public class ContactMessage {

    /** Motivo del mensaje: ayuda a priorizar (una oferta de empleo antes que una consulta general). */
    public enum Reason { JOB, FREELANCE, COLLAB, OTHER }

    @Id private UUID id;
    @Column(nullable = false) private String name;
    @Column(nullable = false) private String email;
    @Enumerated(EnumType.STRING) @Column(nullable = false) private Reason reason;
    @Column(nullable = false) private String message;
    @Column(nullable = false) private String locale;
    @Column(name = "created_at", nullable = false) private Instant createdAt;
    @Column(name = "read_at") private Instant readAt;

    protected ContactMessage() {}

    public ContactMessage(String name, String email, Reason reason, String message, String locale, Instant now) {
        this.id = UUID.randomUUID();
        this.name = name;
        this.email = email;
        this.reason = reason == null ? Reason.OTHER : reason;
        this.message = message;
        this.locale = locale;
        this.createdAt = now;
    }

    public void markRead(Instant now) { if (readAt == null) readAt = now; }
    public void markUnread() { readAt = null; }

    public UUID getId() { return id; }
    public String getName() { return name; }
    public String getEmail() { return email; }
    public Reason getReason() { return reason; }
    public String getMessage() { return message; }
    public String getLocale() { return locale; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getReadAt() { return readAt; }
}
