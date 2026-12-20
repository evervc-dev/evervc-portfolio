package com.evervc.devfolio.ai.ingestion;

import com.evervc.devfolio.shared.AppProperties;
import com.evervc.devfolio.shared.events.ReindexRequested;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.context.event.EventListener;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Mantiene el índice coherente con AI_ENABLED. Apagada, nadie lo actualiza: se vacía, para que al encenderla de nuevo el
 * asistente no cite algo que se despublicó o se retiró entretanto. Encendida y vacío, se reconstruye solo.
 */
@Component
class IndexLifecycle {

    private static final Logger log = LoggerFactory.getLogger(IndexLifecycle.class);
    private final boolean enabled;
    private final JdbcClient jdbc;
    private final ApplicationEventPublisher events;

    IndexLifecycle(AppProperties props, JdbcClient jdbc, ApplicationEventPublisher events) {
        this.enabled = props.ai().enabled();
        this.jdbc = jdbc;
        this.events = events;
    }

    @EventListener(ApplicationReadyEvent.class)
    @Transactional
    void onStartup() {
        if (!enabled) {
            int n = jdbc.sql("delete from document_embeddings").update();
            log.info("IA desactivada (AI_ENABLED=false): sin chat, traducción automática ni copiloto. Índice vaciado ({} fragmentos)", n);
        } else if (jdbc.sql("select not exists (select 1 from document_embeddings)").query(Boolean.class).single()) {
            log.info("El índice del asistente está vacío: se reconstruye");
            events.publishEvent(new ReindexRequested("inicio"));
        }
    }
}
