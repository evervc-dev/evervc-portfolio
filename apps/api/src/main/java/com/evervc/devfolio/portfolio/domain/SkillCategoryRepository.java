package com.evervc.devfolio.portfolio.domain;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SkillCategoryRepository extends JpaRepository<SkillCategory, UUID> {
    List<SkillCategory> findAllByOrderByDisplayOrderAscNameAsc();
    boolean existsByNameIgnoreCaseAndIdNot(String name, UUID id);
}
