-- Tabla gestionada por Spring AI PgVectorStore (initialize-schema=false: la crea Flyway).
-- 768 dimensiones: gemini-embedding-001 con output_dimensionality=768 (HNSW admite hasta 2000).
create table document_embeddings (
    id        uuid primary key default gen_random_uuid(),
    content   text,
    metadata  json,
    embedding vector(768)
);
create index idx_embeddings_hnsw on document_embeddings using hnsw (embedding vector_cosine_ops);
create index idx_embeddings_source on document_embeddings ((metadata ->> 'sourceId'));
