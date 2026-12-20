package com.evervc.devfolio.ai.ingestion;

import com.evervc.devfolio.blog.PostPublished;
import com.evervc.devfolio.blog.PostUnpublished;
import com.evervc.devfolio.portfolio.ProfileContentChanged;
import com.evervc.devfolio.portfolio.ProjectPublished;
import com.evervc.devfolio.portfolio.ProjectUnpublished;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnBooleanProperty;
import org.springframework.ai.document.Document;
import org.springframework.ai.transformer.splitter.TokenTextSplitter;
import org.springframework.ai.vectorstore.VectorStore;
import org.springframework.modulith.events.ApplicationModuleListener;
import org.springframework.stereotype.Component;

/**
 * Pipeline de embeddings. Los listeners de Modulith corren asíncronos y DESPUÉS del commit;
 * el registro de publicaciones (tabla event_publication) reintenta los que fallen (p. ej. Gemini caído).
 */
@ConditionalOnBooleanProperty("app.ai.enabled")
@Component
class ContentIngestionListener {

    private static final Logger log = LoggerFactory.getLogger(ContentIngestionListener.class);
    private final VectorStore store;
    private final TokenTextSplitter splitter = TokenTextSplitter.builder()
            .withChunkSize(450).withMinChunkSizeChars(200).withMinChunkLengthToEmbed(20).withMaxNumChunks(400).withKeepSeparator(true).build();

    /** Hash del último texto indexado por sección de perfil: evita volver a pedir embeddings si no cambió. */
    private final Map<UUID, Integer> indexedProfile = new ConcurrentHashMap<>();

    ContentIngestionListener(VectorStore store) {
        this.store = store;
    }

    @ApplicationModuleListener
    void on(PostPublished e) {
        String header = "# " + e.title() + "\n\n" + e.excerpt() + "\n\nEtiquetas: " + String.join(", ", e.tags()) + "\n\n";
        upsert("POST", e.id(), e.slug(), e.locale(), e.title(), "/" + e.locale() + "/blog/" + e.slug(), header + e.contentMd());
    }

    @ApplicationModuleListener
    void on(PostUnpublished e) {
        remove(e.id());
    }

    @ApplicationModuleListener
    void on(ProjectPublished e) {
        upsert("PROJECT", e.id(), e.slug(), "es", e.title(), "/es/projects/" + e.slug(), e.searchableText());
    }

    @ApplicationModuleListener
    void on(ProjectUnpublished e) {
        remove(e.id());
    }

    @ApplicationModuleListener
    void on(ProfileContentChanged e) {
        for (ProfileContentChanged.Section s : e.sections()) {
            String text = s.text() == null ? "" : s.text().strip();
            Integer hash = text.hashCode();
            if (!e.force() && hash.equals(indexedProfile.get(s.id()))) continue;
            if (text.isEmpty()) remove(s.id());
            else upsert(s.type(), s.id(), s.key(), "es", s.title(), s.url(), text);
            indexedProfile.put(s.id(), hash);
        }
    }

    void upsert(String type, UUID sourceId, String slug, String locale, String title, String url, String text) {
        remove(sourceId);
        Map<String, Object> meta = Map.of("sourceType", type, "sourceId", sourceId.toString(), "slug", slug,
                "locale", locale, "title", title, "url", url);
        List<Document> chunks = new ArrayList<>();
        for (Document d : splitter.apply(List.of(new Document(text, meta)))) {
            // El título va dentro de cada fragmento: mejora mucho la recuperación de trozos sueltos.
            chunks.add(new Document("[" + title + "]\n" + d.getText(), d.getMetadata()));
        }
        store.add(chunks);
        log.info("Indexado {} {} en {} fragmentos", type, slug, chunks.size());
    }

    void remove(UUID sourceId) {
        store.delete("sourceId == '" + sourceId + "'");
    }
}
