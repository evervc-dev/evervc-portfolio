package com.evervc.devfolio.portfolio.domain;

import jakarta.persistence.*;
import java.util.UUID;

@Entity
@Table(name = "skills")
public class Skill {
    public enum Category { BACKEND, CLOUD_DEVOPS, SECURITY, FRONTEND, DATA, AI }

    @Id private UUID id;
    @Column(nullable = false) private String name;
    @Enumerated(EnumType.STRING) @Column(nullable = false) private Category category;
    /** 1–5: autoevaluación de dominio. */
    @Column(nullable = false) private int level;
    private String icon;
    @Column(name = "display_order", nullable = false) private int displayOrder;

    protected Skill() {}

    public Skill(String name, Category category, int level, String icon, int displayOrder) {
        this.id = UUID.randomUUID();
        update(name, category, level, icon, displayOrder);
    }

    public void update(String name, Category category, int level, String icon, int displayOrder) {
        this.name = name;
        this.category = category;
        this.level = Math.max(1, Math.min(5, level));
        this.icon = icon;
        this.displayOrder = displayOrder;
    }

    public UUID getId() { return id; }
    public String getName() { return name; }
    public Category getCategory() { return category; }
    public int getLevel() { return level; }
    public String getIcon() { return icon; }
    public int getDisplayOrder() { return displayOrder; }
}
