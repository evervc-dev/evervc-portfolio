package com.evervc.devfolio.blog.domain;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface TagRepository extends JpaRepository<Tag, UUID> {
    Optional<Tag> findBySlug(String slug);

    interface TagCount { String getSlug(); String getName(); long getPosts(); }

    @Query("""
        select t.slug as slug, t.name as name, count(p) as posts from Post p join p.tags t
        where p.status = com.evervc.devfolio.blog.PostStatus.PUBLISHED and p.locale = :locale
        group by t.slug, t.name order by count(p) desc""")
    List<TagCount> countPublished(@Param("locale") String locale);
}
