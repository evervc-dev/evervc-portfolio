package com.evervc.devfolio.shared.events;

/**
 * El admin pidió reconstruir el índice vectorial (p. ej. tras cambiar de modelo de embeddings).
 * Vive en shared para que blog/portfolio reaccionen sin depender del módulo ai (evita ciclos).
 */
public record ReindexRequested(String requestedBy) {}
