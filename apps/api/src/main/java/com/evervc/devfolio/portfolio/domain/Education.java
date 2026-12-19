package com.evervc.devfolio.portfolio.domain;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.util.Map;
import java.util.UUID;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

/** Formación académica: carrera, técnico, bootcamp… (los cursos cortos van en certificaciones). Sin fin = en curso. */
@Entity
@Table(name = "education")
public class Education {
    @Id private UUID id;
    @Column(nullable = false) private String institution;
    @JdbcTypeCode(SqlTypes.JSON) @Column(nullable = false) private Map<String, String> degree;
    @JdbcTypeCode(SqlTypes.JSON) @Column(nullable = false) private Map<String, String> description = Map.of();
    @Column(name = "start_date", nullable = false) private LocalDate startDate;
    @Column(name = "end_date") private LocalDate endDate;
    private String location;
    @Column(name = "display_order", nullable = false) private int displayOrder;

    protected Education() {}

    public Education(UUID id) { this.id = id; }

    public void update(String institution, Map<String, String> degree, Map<String, String> description, LocalDate startDate,
                       LocalDate endDate, String location, int displayOrder) {
        this.institution = institution;
        this.degree = degree;
        this.description = description == null ? Map.of() : description;
        this.startDate = startDate;
        this.endDate = endDate;
        this.location = location;
        this.displayOrder = displayOrder;
    }

    public UUID getId() { return id; }
    public String getInstitution() { return institution; }
    public Map<String, String> getDegree() { return degree; }
    public Map<String, String> getDescription() { return description; }
    public LocalDate getStartDate() { return startDate; }
    public LocalDate getEndDate() { return endDate; }
    public String getLocation() { return location; }
    public int getDisplayOrder() { return displayOrder; }
}
