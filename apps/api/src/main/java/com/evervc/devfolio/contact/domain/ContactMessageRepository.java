package com.evervc.devfolio.contact.domain;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface ContactMessageRepository extends JpaRepository<ContactMessage, UUID> {
    List<ContactMessage> findAllByOrderByCreatedAtDesc();
    long countByReadAtIsNull();

    @Modifying
    @Query("delete from ContactMessage m where m.createdAt < :before")
    int deleteOlderThan(Instant before);
}
