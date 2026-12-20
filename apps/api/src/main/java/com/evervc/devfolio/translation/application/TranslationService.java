package com.evervc.devfolio.translation.application;

import com.evervc.devfolio.shared.security.SecretCipher;
import com.evervc.devfolio.shared.web.ConflictException;
import com.evervc.devfolio.shared.web.FieldErrorsException;
import com.evervc.devfolio.shared.web.NotFoundException;
import com.evervc.devfolio.translation.SourceTextChanged;
import com.evervc.devfolio.translation.TextTranslator;
import com.evervc.devfolio.translation.TranslationSource;
import com.evervc.devfolio.translation.TranslationSource.Segment;
import com.evervc.devfolio.translation.Translations;
import com.evervc.devfolio.translation.TranslationsChanged;
import com.evervc.devfolio.translation.domain.TranslationRepository;
import com.evervc.devfolio.translation.domain.TranslationRepository.Translation;
import java.time.Clock;
import java.util.HashSet;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class TranslationService implements Translations {

    /**
     * Un texto publicado con su traducción ({@code text} null = pendiente).
     * {@code authored}: palabras de otra persona; con IA el dueño no puede reescribirlas, sin IA las traduce él.
     */
    public record Item(String id, String group, String label, String source, String text, boolean edited, boolean authored) {}

    private final TranslationRepository repo;
    private final List<TranslationSource> sources;
    private final ApplicationEventPublisher events;
    private final Clock clock;
    private final boolean auto;

    public TranslationService(TranslationRepository repo, List<TranslationSource> sources, ApplicationEventPublisher events, Clock clock,
                              ObjectProvider<TextTranslator> translator) {
        this.auto = translator.getIfAvailable() != null;
        this.repo = repo;
        this.sources = sources;
        this.events = events;
        this.clock = clock;
    }

    @Override
    @Transactional(readOnly = true)
    public Reader reader(String locale) {
        if (!"en".equals(locale)) return s -> s;
        Map<String, Translation> all = repo.all();
        return s -> {
            if (s == null || s.isBlank()) return s;
            Translation t = all.get(hash(s));
            return t == null ? s : t.text();
        };
    }

    /** Textos publicados, sin repetir: el mismo texto en dos sitios comparte traducción. */
    @Transactional(readOnly = true)
    public List<Item> items() {
        Map<String, Translation> all = repo.all();
        Map<String, Item> out = new LinkedHashMap<>();
        for (Segment s : segments()) {
            if (!s.live()) continue;
            String id = hash(s.text());
            Translation t = all.get(id);
            out.merge(id, new Item(id, s.group(), s.label(), s.text(), t == null ? null : t.text(), t != null && t.edited(), s.locked()),
                    (a, b) -> b.authored() && !a.authored() ? new Item(a.id(), a.group(), a.label(), a.source(), a.text(), a.edited(), true) : a);
        }
        return List.copyOf(out.values());
    }

    /** ¿Traduce la IA? Si no, lo pendiente se escribe a mano. */
    public boolean auto() { return auto; }

    public void edit(String id, String text) {
        Item item = find(id);
        if (auto && item.authored()) throw FieldErrorsException.of("text", "Son palabras de otra persona: puedes volver a traducirlas, pero no reescribirlas");
        for (String mark : List.of("{name}", "{email}")) {
            if (item.source().contains(mark) && !text.contains(mark)) throw FieldErrorsException.of("text", "Falta " + mark + ", que está en el original");
        }
        repo.saveEdited(id, text.strip(), clock.instant());
        events.publishEvent(new TranslationsChanged());
    }

    /** Descarta la traducción actual y pide otra. */
    public void redo(String id) {
        requireAuto();
        find(id);
        repo.delete(List.of(id));
        events.publishEvent(new SourceTextChanged());
    }

    public void request() {
        requireAuto();
        events.publishEvent(new SourceTextChanged());
    }

    /** Borra lo que ya no corresponde a ningún texto (p. ej. una recomendación retirada) y devuelve lo que falta traducir. */
    List<String> prunePending() {
        Set<String> orphans = new HashSet<>(repo.all().keySet());
        segments().forEach(s -> orphans.remove(hash(s.text())));
        repo.delete(orphans);
        return items().stream().filter(i -> i.text() == null).map(Item::source).toList();
    }

    void saveGenerated(Map<String, String> bySource) {
        bySource.forEach((source, text) -> repo.saveGenerated(hash(source), text.strip(), clock.instant()));
        events.publishEvent(new TranslationsChanged());
    }

    private void requireAuto() {
        if (!auto) throw new ConflictException("La IA está desactivada: escribe la traducción a mano");
    }

    private Item find(String id) {
        return items().stream().filter(i -> i.id().equals(id)).findFirst().orElseThrow(() -> new NotFoundException("Ese texto ya no existe"));
    }

    private List<Segment> segments() {
        return sources.stream().flatMap(s -> s.segments().stream()).filter(s -> s.text() != null && !s.text().isBlank()).toList();
    }

    static String hash(String s) {
        return HexFormat.of().formatHex(SecretCipher.sha256(s.replace("\r\n", "\n").strip()));
    }
}
