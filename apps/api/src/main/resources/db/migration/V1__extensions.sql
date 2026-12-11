-- pgvector para embeddings en la misma instancia de PostgreSQL 18 (ahorra RAM vs. un vector DB aparte)
create extension if not exists vector;
