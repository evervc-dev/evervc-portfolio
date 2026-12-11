package com.evervc.devfolio.ai.copilot;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.ai.chat.client.ChatClient;
import org.springframework.stereotype.Service;

/** Asistencia IA para el editor del admin. Respuestas estructuradas (records) salvo revisión y traducción. */
@Service
public class CopilotService {

    public record SeoSuggestion(String excerpt, String metaDescription) {}
    public record TagSuggestion(List<String> tags, List<String> alternativeTitles) {}

    private static final Pattern CODE_BLOCK = Pattern.compile("(?s)```.*?```|`[^`\\n]+`");
    private final ChatClient chat;

    public CopilotService(ChatClient.Builder builder) {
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

    /**
     * Traduce manteniendo el código INTACTO: los bloques se sustituyen por marcadores antes de enviar
     * al modelo y se restauran al final, así ni siquiera el modelo puede alterarlos.
     */
    public String translate(String markdown, String targetLocale) {
        List<String> blocks = new ArrayList<>();
        Matcher m = CODE_BLOCK.matcher(markdown);
        StringBuilder masked = new StringBuilder();
        while (m.find()) {
            blocks.add(m.group());
            m.appendReplacement(masked, Matcher.quoteReplacement("⟦CODE_" + (blocks.size() - 1) + "⟧"));
        }
        m.appendTail(masked);

        String target = "en".equals(targetLocale) ? "inglés" : "español";
        String translated = chat.prompt().user(u -> u.text("""
                Traduce este artículo Markdown al {target} técnico natural (no literal).
                Conserva EXACTAMENTE los marcadores ⟦CODE_n⟧, la estructura Markdown, enlaces y nombres de tecnologías.
                Devuelve solo el Markdown traducido.

                {body}""").param("target", target).param("body", masked.toString())).call().content();
        return restore(translated == null ? "" : translated, blocks);
    }

    static String restore(String text, List<String> blocks) {
        String out = text;
        for (int i = 0; i < blocks.size(); i++) out = out.replace("⟦CODE_" + i + "⟧", blocks.get(i));
        return out;
    }

    private static String cap(String s) {
        return s == null ? "" : s.length() > 24_000 ? s.substring(0, 24_000) : s;
    }
}
