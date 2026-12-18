-- 0.2.0: ajustes del sitio editables desde el panel (textos, secciones, SEO, pie, asistente, privacidad).
-- Una sola fila (id = 1) con un documento JSON: los campos vacíos usan los textos por defecto de la web.
create table site_settings (
    id         smallint primary key check (id = 1),
    data       jsonb       not null default '{}',
    updated_at timestamptz not null default now()
);
insert into site_settings (id) values (1);
