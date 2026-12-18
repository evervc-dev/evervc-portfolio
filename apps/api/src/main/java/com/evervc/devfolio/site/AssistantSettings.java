package com.evervc.devfolio.site;

/** Lo que el asistente IA necesita de los ajustes. API pública del módulo site. */
public interface AssistantSettings {

    Assistant assistant();

    /** {@code tone}: descripción del tono en español; {@code instructions}: indicaciones extra (puede estar vacío). */
    record Assistant(String tone, String instructions) {}
}
