package com.evervc.devfolio.blog;

import static org.assertj.core.api.Assertions.assertThat;

import com.evervc.devfolio.blog.domain.Post;
import java.time.Instant;
import java.util.Set;
import org.junit.jupiter.api.Test;

class PostLifecycleTest {

    final Instant t0 = Instant.parse("2026-12-10T10:00:00Z");

    @Test
    void firstPublicationFixesPublishedAt() {
        Post p = new Post("es", null, t0);
        p.edit("hola", "Hola", "e", null, "contenido", null, Set.of(), t0);
        assertThat(p.getPublishedAt()).isNull();

        p.transitionTo(PostStatus.PUBLISHED, t0.plusSeconds(60));
        assertThat(p.getPublishedAt()).isEqualTo(t0.plusSeconds(60));

        p.transitionTo(PostStatus.DRAFT, t0.plusSeconds(120));
        p.transitionTo(PostStatus.PUBLISHED, t0.plusSeconds(180));
        assertThat(p.getPublishedAt()).as("republicar no cambia la fecha original").isEqualTo(t0.plusSeconds(60));
    }

    @Test
    void readingTimeIsComputedOnEdit() {
        Post p = new Post("en", null, t0);
        p.edit("x", "X", "e", null, "word ".repeat(700), null, Set.of(), t0);
        assertThat(p.getReadingTimeMin()).isEqualTo(4);
    }
}
