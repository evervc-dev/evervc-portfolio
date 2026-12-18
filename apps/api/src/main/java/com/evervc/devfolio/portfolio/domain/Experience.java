package com.evervc.devfolio.portfolio.domain;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

@Entity
@Table(name = "experiences")
public class Experience {

    public enum Kind { JOB, INTERNSHIP, FREELANCE, ACADEMIC, VOLUNTEER }

    @Id private UUID id;
    @Column(nullable = false) private String company;
    @JdbcTypeCode(SqlTypes.JSON) @Column(nullable = false) private Map<String, String> role;
    @JdbcTypeCode(SqlTypes.JSON) @Column(nullable = false) private Map<String, String> description;
    @Column(name = "start_date", nullable = false) private LocalDate startDate;
    @Column(name = "end_date") private LocalDate endDate;
    private String location;
    @JdbcTypeCode(SqlTypes.JSON) @Column(nullable = false) private List<String> tech = new ArrayList<>();
    @Column(name = "display_order", nullable = false) private int displayOrder;
    @Enumerated(EnumType.STRING) @Column(nullable = false) private Kind kind = Kind.JOB;

    protected Experience() {}

    public Experience(UUID id) { this.id = id; }

    public void update(String company, Map<String, String> role, Map<String, String> description, LocalDate startDate,
                       LocalDate endDate, String location, List<String> tech, int displayOrder, Kind kind) {
        this.company = company;
        this.role = role;
        this.description = description;
        this.startDate = startDate;
        this.endDate = endDate;
        this.location = location;
        this.tech = tech == null ? new ArrayList<>() : new ArrayList<>(tech);
        this.displayOrder = displayOrder;
        this.kind = kind == null ? Kind.JOB : kind;
    }

    public UUID getId() { return id; }
    public String getCompany() { return company; }
    public Map<String, String> getRole() { return role; }
    public Map<String, String> getDescription() { return description; }
    public LocalDate getStartDate() { return startDate; }
    public LocalDate getEndDate() { return endDate; }
    public String getLocation() { return location; }
    public List<String> getTech() { return tech; }
    public int getDisplayOrder() { return displayOrder; }
    public Kind getKind() { return kind; }
}
