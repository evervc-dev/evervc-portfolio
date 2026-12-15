package com.evervc.devfolio.portfolio.domain;

import jakarta.persistence.*;
import java.util.UUID;

/** Grupo del stack ("lenguajes", "frameworks"…): su nombre es la clave en stack.json y su orden, el de los grupos. */
@Entity
@Table(name = "skill_categories")
public class SkillCategory {
    @Id private UUID id;
    @Column(nullable = false) private String name;
    @Column(name = "display_order", nullable = false) private int displayOrder;

    protected SkillCategory() {}

    public SkillCategory(UUID id) { this.id = id; }

    public void update(String name, int displayOrder) {
        this.name = name.strip();
        this.displayOrder = displayOrder;
    }

    public UUID getId() { return id; }
    public String getName() { return name; }
    public int getDisplayOrder() { return displayOrder; }
}
