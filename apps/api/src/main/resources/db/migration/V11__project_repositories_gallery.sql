-- Proyectos con varios repositorios (p. ej. «Repositorio Backend», «Repositorio Frontend») y galería de imágenes.
--   repositories: [{"label": "Repositorio Backend", "url": "https://github.com/…"}]  (label vacío = «Código»)
--   gallery:      [{"url": "https://…/captura.png", "caption": "Panel de administración"}]  (además de la portada)
alter table projects add column repositories jsonb not null default '[]'::jsonb;
alter table projects add column gallery      jsonb not null default '[]'::jsonb;

update projects
   set repositories = jsonb_build_array(jsonb_build_object('label', '', 'url', repo_url))
 where repo_url is not null and btrim(repo_url) <> '';

-- repo_url queda sin uso (expand/contract): se conserva para poder volver a la versión anterior sin perder datos.
-- Se eliminará en una migración futura.
comment on column projects.repo_url is 'OBSOLETA desde V11: usar repositories. Se eliminará.';
