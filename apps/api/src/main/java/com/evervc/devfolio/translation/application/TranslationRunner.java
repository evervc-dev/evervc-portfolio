package com.evervc.devfolio.translation.application;

import com.evervc.devfolio.translation.SourceTextChanged;
import com.evervc.devfolio.translation.TextTranslator;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.locks.ReentrantLock;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

/**
 * Traduce en segundo plano lo que falte. No usa @ApplicationModuleListener porque abriría una transacción (y ocuparía
 * una conexión) durante toda la llamada a la IA: cada lote se guarda en la suya.
 */
@Component
public class TranslationRunner {

    public record Status(boolean running, String error) {}

    private static final Logger log = LoggerFactory.getLogger(TranslationRunner.class);
    static final int MAX_ITEMS = 20;
    static final int MAX_CHARS = 6_000;

    private final TranslationService service;
    /** null = IA desactivada (AI_ENABLED=false): solo se limpia lo que ya no existe. */
    private final TextTranslator translator;
    /** De una en una: guardar varias veces seguidas no debe pedir dos veces lo mismo. */
    private final ReentrantLock lock = new ReentrantLock();
    private volatile boolean queued;
    private volatile String error;

    TranslationRunner(TranslationService service, ObjectProvider<TextTranslator> translator) {
        this.service = service;
        this.translator = translator.getIfAvailable();
    }

    public Status status() {
        return new Status(queued || lock.isLocked(), error);
    }

    /** Desde el panel: marca «en curso» ya, para que la interfaz no vea un hueco antes de empezar. */
    public void requesting(Runnable request) {
        queued = true;
        try {
            request.run();
        } catch (RuntimeException e) {
            queued = false;
            throw e;
        }
    }

    @Async
    @TransactionalEventListener
    void on(SourceTextChanged e) {
        lock.lock();
        try {
            queued = false;
            error = null;
            int failed = 0;
            List<String> pending = service.prunePending();
            if (translator == null) return;
            for (List<String> batch : batches(pending)) failed += translate(batch);
            if (failed > 0) error = failed == 1 ? "Un texto no se pudo traducir bien" : failed + " textos no se pudieron traducir bien";
        } catch (RuntimeException ex) {
            // No se relanza: lo pendiente sigue pendiente y se reintenta con el próximo cambio o desde el panel
            log.warn("Traducción interrumpida: {}", ex.toString());
            error = "El servicio de IA no respondió";
        } finally {
            lock.unlock();
        }
    }

    private int translate(List<String> batch) {
        List<String> out = translator.toEnglish(batch);
        Map<String, String> ok = new LinkedHashMap<>();
        for (int i = 0; i < batch.size(); i++) if (out.get(i) != null) ok.put(batch.get(i), out.get(i));
        if (!ok.isEmpty()) service.saveGenerated(ok);
        return batch.size() - ok.size();
    }

    /** Lotes pequeños: si uno falla se pierde poco, y un texto largo va solo. */
    static List<List<String>> batches(List<String> texts) {
        List<List<String>> out = new ArrayList<>();
        List<String> current = new ArrayList<>();
        int chars = 0;
        for (String t : texts) {
            if (!current.isEmpty() && (current.size() == MAX_ITEMS || chars + t.length() > MAX_CHARS)) {
                out.add(current);
                current = new ArrayList<>();
                chars = 0;
            }
            current.add(t);
            chars += t.length();
        }
        if (!current.isEmpty()) out.add(current);
        return out;
    }
}
