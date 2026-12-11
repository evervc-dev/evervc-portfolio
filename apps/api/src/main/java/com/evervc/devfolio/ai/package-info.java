/**
 * Módulo de IA: ingesta de embeddings (pgvector), chat RAG público con streaming y copiloto del editor.
 * El proveedor (Gemini por defecto) se abstrae con ChatModel/EmbeddingModel de Spring AI.
 */
@org.springframework.modulith.ApplicationModule(displayName = "AI")
package com.evervc.devfolio.ai;
