package com.evervc.devfolio.translation.domain;

import java.sql.Timestamp;
import java.time.Instant;
import java.util.Collection;
import java.util.HashMap;
import java.util.Map;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class TranslationRepository {

    public record Translation(String hash, String text, boolean edited) {}

    private final JdbcClient jdbc;

    public TranslationRepository(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    public Map<String, Translation> all() {
        Map<String, Translation> out = new HashMap<>();
        jdbc.sql("select source_hash, text, edited from translations")
                .query((rs, i) -> new Translation(rs.getString(1), rs.getString(2), rs.getBoolean(3))).list()
                .forEach(t -> out.put(t.hash(), t));
        return out;
    }

    /** Lo que genera la IA nunca pisa una corrección hecha a mano mientras se traducía. */
    public void saveGenerated(String hash, String text, Instant now) {
        jdbc.sql("""
                insert into translations (source_hash, text, edited, updated_at) values (?, ?, false, ?)
                on conflict (source_hash) do update set text = excluded.text, updated_at = excluded.updated_at
                where not translations.edited""").params(hash, text, Timestamp.from(now)).update();
    }

    public void saveEdited(String hash, String text, Instant now) {
        jdbc.sql("""
                insert into translations (source_hash, text, edited, updated_at) values (?, ?, true, ?)
                on conflict (source_hash) do update set text = excluded.text, edited = true, updated_at = excluded.updated_at""")
                .params(hash, text, Timestamp.from(now)).update();
    }

    public void delete(Collection<String> hashes) {
        if (!hashes.isEmpty()) jdbc.sql("delete from translations where source_hash in (:h)").param("h", hashes).update();
    }
}
