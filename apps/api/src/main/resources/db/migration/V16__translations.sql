-- Memoria de traducción al inglés. La clave es el SHA-256 del texto en español: si el texto cambia, cambia la clave,
-- así que nunca se puede servir una traducción de una versión anterior.
create table translations (
    source_hash varchar(64) primary key,
    text        text        not null,
    edited      boolean     not null default false,
    updated_at  timestamptz not null
);
comment on column translations.edited is 'Corregida a mano en el panel';
