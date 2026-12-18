package com.evervc.devfolio.portfolio.domain;

import jakarta.persistence.*;
import java.util.UUID;

@Entity
@Table(name = "skills")
public class Skill {
    @Id private UUID id;
    @Column(nullable = false) private String name;
    @Column(name = "category_id", nullable = false) private UUID categoryId;
    private String icon;
    @Column(name = "display_order", nullable = false) private int displayOrder;

    protected Skill() {}

    public Skill(String name, UUID categoryId, String icon, int displayOrder) {
        this.id = UUID.randomUUID();
        update(name, categoryId, icon, displayOrder);
    }

    public void update(String name, UUID categoryId, String icon, int displayOrder) {
        this.name = name;
        this.categoryId = categoryId;
        this.icon = icon;
        this.displayOrder = displayOrder;
    }

    public UUID getId() { return id; }
    public String getName() { return name; }
    public UUID getCategoryId() { return categoryId; }
    public String getIcon() { return icon; }
    public int getDisplayOrder() { return displayOrder; }
}
