package com.evervc.devfolio.portfolio;

import java.util.List;
import java.util.UUID;

/**
 * El contenido "sobre la persona" (perfil, trayectoria, certificaciones, stack) cambió.
 * Lleva TODAS las secciones: una sección con {@code text} vacío significa "ya no hay nada que indexar".
 * {@code force}: reindexar aunque el texto no haya cambiado (botón «Reindexar IA»).
 */
public record ProfileContentChanged(List<Section> sections, boolean force) {

    /** Un documento indexable. {@code id} es estable (derivado de {@code key}) para reemplazar la versión anterior. */
    public record Section(UUID id, String type, String key, String title, String url, String text) {}
}
