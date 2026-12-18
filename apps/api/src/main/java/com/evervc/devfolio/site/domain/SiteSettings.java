package com.evervc.devfolio.site.domain;

import jakarta.persistence.*;
import java.time.Instant;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** Fila única (id = 1) con los ajustes del sitio. */
@Entity
@Table(name = "site_settings")
public class SiteSettings {
    @Id private Short id = 1;
    @JdbcTypeCode(SqlTypes.JSON) @Column(nullable = false) private SiteSettingsData data;
    @Column(name = "updated_at", nullable = false) private Instant updatedAt;

    protected SiteSettings() {}

    public SiteSettingsData getData() { return data == null ? SiteSettingsData.empty() : data; }
    public Instant getUpdatedAt() { return updatedAt; }

    public void update(SiteSettingsData data, Instant now) {
        this.data = data;
        this.updatedAt = now;
    }
}
