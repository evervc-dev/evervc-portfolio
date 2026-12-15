-- Sección "Sobre mí" editable desde el panel: puesto, texto largo y datos destacados (todo bilingüe como el resto).
alter table profile add column role       jsonb not null default '{}'::jsonb;
alter table profile add column about      jsonb not null default '{}'::jsonb;
-- Una línea por dato: "valor | etiqueta" (p. ej. "20 | personas coordinadas en un equipo"). Se parsea al servir.
alter table profile add column highlights jsonb not null default '{}'::jsonb;

-- El texto semilla del proyecto mencionaba el blog bilingüe (traducción en pausa, ADR-0011). Solo si no se editó.
update projects
   set summary = jsonb_set(summary, '{es}', to_jsonb(replace(summary->>'es', 'con blog bilingüe, ', 'con blog, ')))
 where slug = 'evervc-dev' and summary->>'es' like '%con blog bilingüe, %';
