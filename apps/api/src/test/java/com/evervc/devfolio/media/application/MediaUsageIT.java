package com.evervc.devfolio.media.application;

import static org.assertj.core.api.Assertions.assertThat;

import com.evervc.devfolio.support.IntegrationTest;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.jdbc.core.simple.JdbcClient;

/** La detección de uso busca la clave en cualquier columna de texto de las tablas de contenido. */
@IntegrationTest
class MediaUsageIT {

    @Autowired MediaUsage usage;
    @Autowired JdbcClient jdbc;

    @Test
    void findsKeysInContentTablesButNotInCopies() {
        String base = "public/test-" + UUID.randomUUID().toString().substring(0, 8) + "/";
        String cover = base + "portada.png", inline = base + "pegada.png", copy = base + "solo-en-ia.png", unused = base + "nada.png";
        String slug = "media-usage-" + UUID.randomUUID().toString().substring(0, 8);
        jdbc.sql("""
                insert into projects (id, slug, title, summary, cover_image_url, tech_stack, category, status, featured, display_order, created_at, updated_at)
                values (?, ?, '{"es":"P"}'::jsonb, ?::jsonb, ?, '[]'::jsonb, 'WEB', 'DRAFT', false, 0, now(), now())""")
                .params(UUID.randomUUID(), slug, "{\"es\":\"![x](http://minio/devfolio-media/" + inline + ")\"}", "http://minio/devfolio-media/" + cover)
                .update();
        jdbc.sql("insert into document_embeddings (id, content, metadata) values (?, ?, '{}'::json)")
                .params(UUID.randomUUID(), "http://minio/devfolio-media/" + copy).update();
        try {
            Map<String, List<String>> used = usage.find(List.of(cover, inline, copy, unused));
            assertThat(used.get(cover)).containsExactly("Proyecto «" + slug + "» · portada");
            assertThat(used.get(inline)).containsExactly("Proyecto «" + slug + "» · resumen");
            assertThat(used).doesNotContainKeys(copy, unused);
        } finally {
            jdbc.sql("delete from projects where slug = ?").param(slug).update();
            jdbc.sql("delete from document_embeddings where content like ?").param("%" + copy).update();
        }
    }
}
