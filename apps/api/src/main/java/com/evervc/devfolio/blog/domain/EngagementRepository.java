package com.evervc.devfolio.blog.domain;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

/**
 * Vistas únicas y reacciones. SQL directo (JdbcClient) porque son inserts idempotentes
 * de alto volumen: ON CONFLICT DO NOTHING evita contar dos veces al mismo visitante en el día.
 */
@Repository
public class EngagementRepository {

    private final JdbcClient jdbc;

    public EngagementRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public boolean registerView(UUID postId, String visitorHash, LocalDate day) {
        return jdbc.sql("insert into post_views(post_id, visitor_hash, day) values (?, ?, ?) on conflict do nothing")
                .params(postId, visitorHash, day).update() > 0;
    }

    public long views(UUID postId) {
        return jdbc.sql("select count(*) from post_views where post_id = ?").param(postId).query(Long.class).single();
    }

    /** Alterna la reacción: si ya existía la borra. Devuelve true si quedó activa. */
    public boolean toggleReaction(UUID postId, String kind, String visitorHash) {
        int deleted = jdbc.sql("delete from post_reactions where post_id = ? and kind = ? and visitor_hash = ?")
                .params(postId, kind, visitorHash).update();
        if (deleted > 0) return false;
        jdbc.sql("insert into post_reactions(post_id, kind, visitor_hash) values (?, ?, ?) on conflict do nothing")
                .params(postId, kind, visitorHash).update();
        return true;
    }

    public Map<String, Long> reactionCounts(UUID postId) {
        Map<String, Long> out = new java.util.LinkedHashMap<>();
        jdbc.sql("select kind, count(*) c from post_reactions where post_id = ? group by kind").param(postId)
                .query((rs, i) -> Map.entry(rs.getString("kind"), rs.getLong("c"))).list()
                .forEach(e -> out.put(e.getKey(), e.getValue()));
        return out;
    }

    public List<String> myReactions(UUID postId, String visitorHash) {
        return jdbc.sql("select kind from post_reactions where post_id = ? and visitor_hash = ?")
                .params(postId, visitorHash).query(String.class).list();
    }

    public record Row(String slug, String locale, String title, long views) {}

    public List<Row> top(Instant since, int limit) {
        return jdbc.sql("""
                select p.slug, p.locale, p.title, count(v.*) as views from post_views v join blog_posts p on p.id = v.post_id
                where v.day >= cast(? as date) group by p.slug, p.locale, p.title order by views desc limit ?""")
                .params(java.sql.Timestamp.from(since), limit)
                .query((rs, i) -> new Row(rs.getString(1), rs.getString(2), rs.getString(3), rs.getLong(4))).list();
    }

    public long total(Instant since) {
        return jdbc.sql("select count(*) from post_views where day >= cast(? as date)")
                .param(java.sql.Timestamp.from(since)).query(Long.class).single();
    }
}
