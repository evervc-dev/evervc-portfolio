package com.evervc.devfolio.portfolio.domain;

import com.evervc.devfolio.portfolio.ContentStatus;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProjectRepository extends JpaRepository<Project, UUID> {
    List<Project> findByStatusOrderByDisplayOrderAsc(ContentStatus status);
    List<Project> findAllByOrderByDisplayOrderAsc();
    Optional<Project> findBySlugAndStatus(String slug, ContentStatus status);
    boolean existsBySlugAndIdNot(String slug, UUID id);
    boolean existsBySlug(String slug);
}
