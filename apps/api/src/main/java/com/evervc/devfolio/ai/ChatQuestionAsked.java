package com.evervc.devfolio.ai;

import java.time.Instant;
import java.util.List;

/** Pregunta hecha al asistente RAG. analytics la guarda para "preguntas más frecuentes". */
public record ChatQuestionAsked(String sessionId, String locale, String question, List<Source> sources, boolean answered, Instant at) {
    public record Source(String type, String slug, String title, String url) {}
}
