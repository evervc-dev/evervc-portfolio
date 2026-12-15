package com.evervc.devfolio.portfolio.domain;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SkillRepository extends JpaRepository<Skill, UUID> {
    List<Skill> findAllByOrderByDisplayOrderAsc();
    boolean existsByCategoryId(UUID categoryId);
}
