package com.evervc.devfolio.portfolio.domain;

import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;

public interface RecommendationInviteRepository extends JpaRepository<RecommendationInvite, UUID> {
    List<RecommendationInvite> findAllByOrderByCreatedAtDesc();
    Optional<RecommendationInvite> findByTokenHash(String tokenHash);

    /** Bloquea la fila: dos envíos simultáneos con el mismo enlace no pueden crear dos recomendaciones. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<RecommendationInvite> findForUpdateByTokenHash(String tokenHash);
}
