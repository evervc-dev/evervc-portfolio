package com.evervc.devfolio.portfolio.domain;

import jakarta.persistence.*;
import java.util.Map;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** Perfil único (fila id=1): hero, bio, CV y redes. */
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

    protected Profile() {}

    public void update(String fullName, Map<String, String> headline, Map<String, String> bio, String location, String contactEmail,
                       String avatarUrl, Map<String, String> cvUrls, Map<String, String> socials, boolean availableForWork) {
        this.fullName = fullName;
        this.headline = headline;
        this.bio = bio;
        this.location = location;
        this.contactEmail = contactEmail;
        this.avatarUrl = avatarUrl;
        this.cvUrls = cvUrls;
        this.socials = socials;
        this.availableForWork = availableForWork;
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
}
