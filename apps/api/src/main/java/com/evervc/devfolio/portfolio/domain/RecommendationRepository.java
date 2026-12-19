package com.evervc.devfolio.portfolio.domain;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RecommendationRepository extends JpaRepository<Recommendation, UUID> {
    List<Recommendation> findAllByOrderByDisplayOrderAsc();
    List<Recommendation> findByVisibleTrueAndStatusOrderByDisplayOrderAsc(Recommendation.Status status);
}
