package com.evervc.devfolio.blog.domain;

import com.evervc.devfolio.blog.PostStatus;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PostRepository extends JpaRepository<Post, UUID> {

    @EntityGraph(attributePaths = "tags")
    Page<Post> findByStatusAndLocale(PostStatus status, String locale, Pageable pageable);

    @EntityGraph(attributePaths = "tags")
    @Query("select distinct p from Post p join p.tags t where p.status = :status and p.locale = :locale and t.slug = :tag")
    Page<Post> findByStatusAndLocaleAndTag(@Param("status") PostStatus status, @Param("locale") String locale,
                                           @Param("tag") String tag, Pageable pageable);

    @EntityGraph(attributePaths = "tags")
    Optional<Post> findBySlugAndLocaleAndStatus(String slug, String locale, PostStatus status);

    Optional<Post> findBySlugAndLocale(String slug, String locale);

    List<Post> findByTranslationKeyAndStatus(UUID translationKey, PostStatus status);

    boolean existsBySlugAndLocaleAndIdNot(String slug, String locale, UUID id);

    @EntityGraph(attributePaths = "tags")
    List<Post> findAllByOrderByUpdatedAtDesc();

    @EntityGraph(attributePaths = "tags")
    List<Post> findByStatus(PostStatus status);

    @EntityGraph(attributePaths = "tags")
    Optional<Post> findWithTagsById(UUID id);

    long countByStatus(PostStatus status);

    /** Relacionados: comparten etiquetas, mismo idioma, ordenados por coincidencias. */
    @Query("""
        select p from Post p join p.tags t
        where p.status = com.evervc.devfolio.blog.PostStatus.PUBLISHED and p.locale = :locale and p.id <> :id
          and t.id in (select t2.id from Post p2 join p2.tags t2 where p2.id = :id)
        group by p order by count(t) desc, p.publishedAt desc""")
    List<Post> findRelated(@Param("id") UUID id, @Param("locale") String locale, Pageable pageable);
}
