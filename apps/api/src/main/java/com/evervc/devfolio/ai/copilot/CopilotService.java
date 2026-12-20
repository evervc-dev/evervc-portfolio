package com.evervc.devfolio.ai.copilot;

import com.evervc.devfolio.shared.web.BadRequestException;
import com.evervc.devfolio.translation.TextTranslator;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.ArrayList;
import java.util.Iterator;
import java.util.List;
import org.springframework.boot.autoconfigure.condition.ConditionalOnBooleanProperty;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.stereotype.Service;

/** Asistencia IA para el editor del admin. Respuestas estructuradas (records) salvo la revisión. */
@ConditionalOnBooleanProperty("app.ai.enabled")
@Service
public class CopilotService {

    public record SeoSuggestion(String excerpt, String metaDescription) {}
    public record TagSuggestion(List<String> tags, List<String> alternativeTitles) {}

    public record Article(@NotBlank(message = "El artículo no tiene título") @Size(max = 200) String title,
                          @Size(max = 400) String excerpt, @Size(max = 170) String seoDescription, @Size(max = 60_000) String contentMd,
                          @Size(max = 20) List<@Size(max = 60) String> tags) {
        public Article { tags = tags == null ? List.of() : tags; }
    }

    private final ChatClient chat;
    private final TextTranslator translator;

    public CopilotService(ChatClient.Builder builder, TextTranslator translator) {
        this.translator = translator;
        this.chat = builder.defaultSystem("""
                Eres el copiloto editorial del blog técnico de evervc.dev (backend, cloud, DevOps, seguridad).
                Escribes con precisión técnica, sin relleno ni clichés de marketing. Nunca inventes hechos.""").build();
    }

    public SeoSuggestion seo(String title, String markdown) {
        return chat.prompt().user(u -> u.text("""
                Genera para este artículo:
                - excerpt: resumen atractivo de 1-2 frases (máx. 180 caracteres) para la tarjeta del blog.
                - metaDescription: meta-descripción SEO de 140-155 caracteres con la palabra clave principal al inicio.
                Usa el idioma del artículo.

                TÍTULO: {title}

                ARTÍCULO:
                {body}""").param("title", title).param("body", cap(markdown))).call().entity(SeoSuggestion.class);
    }

    public TagSuggestion tags(String title, String markdown) {
        return chat.prompt().user(u -> u.text("""
                Sugiere entre 3 y 6 etiquetas técnicas cortas (p. ej. "Spring Security", "Docker") y
                3 títulos alternativos más claros o con mejor SEO (máx. 70 caracteres). Idioma del artículo.

                TÍTULO: {title}

                ARTÍCULO:
                {body}""").param("title", title).param("body", cap(markdown))).call().entity(TagSuggestion.class);
    }

    public String review(String markdown) {
        return chat.prompt().user(u -> u.text("""
                Revisa la redacción técnica y la claridad de este artículo. Devuelve Markdown con:
                ## Resumen (2 frases), ## Problemas (lista: cita breve → sugerencia; prioriza errores técnicos),
                ## Estructura (qué reordenar o dividir). No reescribas el artículo completo.

                {body}""").param("body", cap(markdown))).call().content();
    }

    /** Traduce un artículo entero. Todo o nada: si una parte vuelve dañada no se devuelve un artículo a medias. */
    public Article translate(Article a) {
        List<String> parts = new ArrayList<>(List.of(a.title(), nullToEmpty(a.excerpt()), nullToEmpty(a.seoDescription()), nullToEmpty(a.contentMd())));
        parts.addAll(a.tags());
        List<String> filled = parts.stream().filter(p -> !p.isBlank()).toList();
        Iterator<String> out = translator.toEnglish(filled).iterator();
        List<String> en = parts.stream().map(p -> p.isBlank() ? "" : out.next()).toList();
        if (en.contains(null)) throw new BadRequestException("La IA no devolvió una traducción completa. Inténtalo de nuevo.");
        return new Article(cut(en.get(0), 200), cut(en.get(1), 400), cut(en.get(2), 170), en.get(3),
                en.subList(4, en.size()).stream().map(t -> cut(t, 60)).distinct().toList());
    }

    private static String nullToEmpty(String s) { return s == null ? "" : s; }

    /** El inglés puede pasarse del límite de la columna: se corta en una palabra. */
    static String cut(String s, int max) {
        if (s.length() <= max) return s;
        int space = s.lastIndexOf(' ', max - 1);
        return s.substring(0, space > 0 ? space : max - 1) + "…";
    }

    private static String cap(String s) {
        return s == null ? "" : s.length() > 24_000 ? s.substring(0, 24_000) : s;
    }
}
