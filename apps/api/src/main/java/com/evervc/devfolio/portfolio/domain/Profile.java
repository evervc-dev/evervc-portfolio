package com.evervc.devfolio.portfolio.domain;

import jakarta.persistence.*;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** Perfil único (fila id=1): hero, "Sobre mí", CV y redes. Todo editable desde el panel. */
@Entity
@Table(name = "profile")
public class Profile {
    @Id private Short id = 1;
    @Column(name = "full_name", nullable = false) private String fullName;
    @JdbcTypeCode(SqlTypes.JSON) @Column(nullable = false) private Map<String, String> headline;
    @JdbcTypeCode(SqlTypes.JSON) @Column(nullable = false) private Map<String, String> bio;
    private String location;
    @Column(name = "contact_email") private String contactEmail;
    @Column(name = "avatar_url") private String avatarUrl;
    @JdbcTypeCode(SqlTypes.JSON) @Column(name = "cv_urls", nullable = false) private Map<String, String> cvUrls;
    @JdbcTypeCode(SqlTypes.JSON) @Column(nullable = false) private Map<String, String> socials;
    @Column(name = "available_for_work", nullable = false) private boolean availableForWork;
    /** Puesto corto (p. ej. "Desarrollador Full Stack & DevOps Jr"). */
    @JdbcTypeCode(SqlTypes.JSON) @Column(nullable = false) private Map<String, String> role = Map.of();
    /** Texto de "Sobre mí": párrafos separados por una línea en blanco. */
    @JdbcTypeCode(SqlTypes.JSON) @Column(nullable = false) private Map<String, String> about = Map.of();
    /** Datos destacados, una línea por dato: "valor | etiqueta". */
    @JdbcTypeCode(SqlTypes.JSON) @Column(nullable = false) private Map<String, String> highlights = Map.of();

    @JdbcTypeCode(SqlTypes.JSON) @Column(nullable = false) private List<Language> languages = new ArrayList<>();

    protected Profile() {}

    public void update(String fullName, Map<String, String> headline, Map<String, String> bio, String location, String contactEmail,
                       String avatarUrl, Map<String, String> cvUrls, Map<String, String> socials, boolean availableForWork,
                       Map<String, String> role, Map<String, String> about, Map<String, String> highlights,
                       List<Language> languages) {
        this.fullName = fullName;
        this.headline = headline;
        this.bio = bio;
        this.location = location;
        this.contactEmail = contactEmail;
        this.avatarUrl = avatarUrl;
        this.cvUrls = cvUrls;
        this.socials = socials;
        this.availableForWork = availableForWork;
        this.role = role == null ? Map.of() : role;
        this.about = about == null ? Map.of() : about;
        this.highlights = highlights == null ? Map.of() : highlights;
        this.languages = languages == null ? new ArrayList<>() : new ArrayList<>(languages);
    }

    public String getFullName() { return fullName; }
    public Map<String, String> getHeadline() { return headline; }
    public Map<String, String> getBio() { return bio; }
    public String getLocation() { return location; }
    public String getContactEmail() { return contactEmail; }
    public String getAvatarUrl() { return avatarUrl; }
    public Map<String, String> getCvUrls() { return cvUrls; }
    public Map<String, String> getSocials() { return socials; }
    public boolean isAvailableForWork() { return availableForWork; }
    public Map<String, String> getRole() { return role; }
    public Map<String, String> getAbout() { return about; }
    public Map<String, String> getHighlights() { return highlights; }
    public List<Language> getLanguages() { return languages; }
}
