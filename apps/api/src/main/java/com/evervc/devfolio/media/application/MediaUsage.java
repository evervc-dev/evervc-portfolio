package com.evervc.devfolio.media.application;

import java.sql.ResultSet;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;

/**
 * Averigua qué archivos de MinIO se usan, buscando su clave en TODAS las columnas de texto
 * (varchar, text, json, jsonb, arrays) de las tablas de contenido. Así un campo nuevo que guarde
 * una URL (o una imagen pegada en Markdown) queda cubierto sin tocar este código.
 *
 * <p>Se excluyen solo tablas que copian contenido (índice de la IA, eventos ya publicados)
 * o registros técnicos: una URL antigua guardada ahí no significa que el sitio la use.
 */
@Component
public class MediaUsage {

    static final Set<String> EXCLUDED_TABLES = Set.of(
            "admin_users", "chat_audit_logs", "document_embeddings", "event_publication",
            "flyway_schema_history", "login_audits", "post_reactions");

    private static final List<String> LABEL_COLUMNS = List.of("slug", "full_name", "name", "company", "institution", "author_name", "title");
    private static final Map<String, String> TABLES = Map.of(
            "profile", "Perfil", "projects", "Proyecto", "blog_posts", "Artículo", "experiences", "Experiencia",
            "certifications", "Certificación", "skills", "Tecnología", "skill_categories", "Categoría", "tags", "Etiqueta");
    private static final Map<String, String> COLUMNS = Map.ofEntries(
            Map.entry("avatar_url", "foto"), Map.entry("cv_urls", "CV"), Map.entry("cover_image_url", "portada"),
            Map.entry("content_md", "contenido"), Map.entry("about", "Sobre mí"), Map.entry("bio", "bio"),
            Map.entry("architecture_md", "arquitectura"), Map.entry("challenges_md", "retos"),
            Map.entry("summary", "resumen"), Map.entry("description", "descripción"), Map.entry("icon", "icono"),
            Map.entry("credential_url", "URL de la credencial"), Map.entry("excerpt", "extracto"));

    private final JdbcClient jdbc;

    public MediaUsage(JdbcClient jdbc) {
        this.jdbc = jdbc;
    }

    /** Para cada clave, dónde se usa ("Proyecto «devfolio» · portada"). Una clave sin entrada no se usa. */
    public Map<String, List<String>> find(Collection<String> keys) {
        Map<String, List<String>> used = new LinkedHashMap<>();
        if (keys.isEmpty()) return used;
        Map<String, List<String>> columns = new LinkedHashMap<>();
        jdbc.sql("""
                select table_name, column_name from information_schema.columns
                where table_schema = current_schema()
                  and data_type in ('text', 'character varying', 'json', 'jsonb', 'ARRAY')
                order by table_name, ordinal_position""")
                .query((rs, i) -> new String[] {rs.getString(1), rs.getString(2)}).list()
                .forEach(c -> columns.computeIfAbsent(c[0], t -> new ArrayList<>()).add(c[1]));

        columns.forEach((table, cols) -> {
            if (EXCLUDED_TABLES.contains(table)) return;
            String label = LABEL_COLUMNS.stream().filter(cols::contains).findFirst().orElse(null);
            String select = "select " + (label == null ? "null" : q(label) + "::text") + " as _label, "
                    + String.join(", ", cols.stream().map(c -> q(c) + "::text").toList()) + " from " + q(table);
            jdbc.sql(select).query((ResultSet rs) -> {
                String row = rs.getString(1);
                for (int i = 0; i < cols.size(); i++) {
                    String text = rs.getString(i + 2);
                    if (text == null || !text.contains("public/")) continue;
                    for (String key : keys) {
                        if (text.contains(key)) used.computeIfAbsent(key, k -> new ArrayList<>()).add(where(table, row, cols.get(i)));
                    }
                }
            });
        });
        return used;
    }

    private static String where(String table, String row, String column) {
        String t = TABLES.getOrDefault(table, table);
        String c = COLUMNS.getOrDefault(column, column);
        return row == null || row.isBlank() || "profile".equals(table) ? t + " · " + c : t + " «" + row + "» · " + c;
    }

    /** Identificador SQL entre comillas (los nombres vienen de information_schema, no del usuario). */
    private static String q(String identifier) {
        return '"' + identifier.replace("\"", "\"\"") + '"';
    }
}
