-- Contenido inicial editable desde /admin. Todo lo marcado [EDITAR] es un marcador, no un dato real.
insert into profile (id, full_name, headline, bio, location, contact_email, cv_urls, socials, available_for_work)
values (1, 'Ever',
  '{"es":"Backend & Cloud Developer. Construyo APIs seguras y las despliego yo mismo.","en":"Backend & Cloud Developer. I build secure APIs and ship them myself."}',
  '{"es":"[EDITAR] Desarrollador enfocado en Java/Spring, infraestructura self-hosted y seguridad de aplicaciones.","en":"[EDIT] Developer focused on Java/Spring, self-hosted infrastructure and application security."}',
  '[EDITAR] Ciudad, País', null, '{}', '{"github":"https://github.com/evervc-dev"}', true);

insert into skills (id, name, category, level, icon, display_order) values
  (gen_random_uuid(), 'Java',            'BACKEND',      4, 'java', 1),
  (gen_random_uuid(), 'Spring Boot',     'BACKEND',      4, 'spring', 2),
  (gen_random_uuid(), 'REST APIs',       'BACKEND',      4, 'api', 3),
  (gen_random_uuid(), 'Docker',          'CLOUD_DEVOPS', 4, 'docker', 10),
  (gen_random_uuid(), 'Coolify',         'CLOUD_DEVOPS', 3, 'server', 11),
  (gen_random_uuid(), 'Cloudflare',      'CLOUD_DEVOPS', 3, 'cloud', 12),
  (gen_random_uuid(), 'GitHub Actions',  'CLOUD_DEVOPS', 3, 'git', 13),
  (gen_random_uuid(), 'Spring Security', 'SECURITY',     4, 'shield', 20),
  (gen_random_uuid(), 'JWT / 2FA',       'SECURITY',     3, 'key', 21),
  (gen_random_uuid(), 'PostgreSQL',      'DATA',         4, 'database', 30),
  (gen_random_uuid(), 'pgvector',        'DATA',         3, 'vector', 31),
  (gen_random_uuid(), 'MinIO / S3',      'DATA',         3, 'bucket', 32),
  (gen_random_uuid(), 'Next.js',         'FRONTEND',     3, 'next', 40),
  (gen_random_uuid(), 'TypeScript',      'FRONTEND',     3, 'ts', 41),
  (gen_random_uuid(), 'Tailwind CSS',    'FRONTEND',     3, 'tailwind', 42),
  (gen_random_uuid(), 'Spring AI / RAG', 'AI',           3, 'sparkles', 50);

insert into projects (id, slug, title, summary, architecture_md, challenges_md, repo_url, live_url, health_url,
                      tech_stack, category, featured, display_order, status, created_at, updated_at)
values (gen_random_uuid(), 'evervc-dev',
  '{"es":"evervc.dev — Portafolio con asistente RAG","en":"evervc.dev — Portfolio with a RAG assistant"}',
  '{"es":"Este mismo sitio: monolito modular en Spring Boot 4 + Next.js, con blog bilingüe, panel admin con 2FA y un asistente IA que responde citando fuentes.","en":"This very site: a Spring Boot 4 modular monolith + Next.js, with a bilingual blog, a 2FA admin panel and an AI assistant that answers with citations."}',
  '{"es":"Dos contenedores (API y web) en Coolify detrás de Cloudflare Tunnel. PostgreSQL 18 con pgvector guarda datos y embeddings; MinIO guarda imágenes. Los módulos se comunican por eventos persistentes (Spring Modulith).","en":"Two containers (API and web) on Coolify behind Cloudflare Tunnel. PostgreSQL 18 with pgvector stores data and embeddings; MinIO stores media. Modules talk through persistent events (Spring Modulith)."}',
  '{"es":"Correr todo en un servidor modesto: embeddings por API, límites de memoria explícitos y caché ISR con revalidación por eventos.","en":"Running everything on a modest server: embeddings via API, explicit memory limits and ISR caching with event-driven revalidation."}',
  'https://github.com/evervc-dev/evervc-portfolio', 'https://evervc.dev', 'https://api.evervc.dev/actuator/health',
  '["Java 25","Spring Boot 4","Spring AI","PostgreSQL","pgvector","Next.js","Tailwind","Docker"]',
  'Full-stack', true, 1, 'PUBLISHED', now(), now());
