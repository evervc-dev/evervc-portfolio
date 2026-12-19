-- 0.2.0: formulario de contacto, invitaciones privadas para recomendaciones y bandeja de entrada.

-- Mensajes del formulario de contacto. Sin IP ni datos de navegación: solo lo que la persona escribió.
create table contact_messages (
    id         uuid primary key,
    name       varchar(120)  not null,
    email      varchar(254)  not null,
    reason     varchar(16)   not null check (reason in ('JOB', 'FREELANCE', 'COLLAB', 'OTHER')),
    message    varchar(4000) not null,
    locale     varchar(2)    not null,
    created_at timestamptz   not null,
    read_at    timestamptz
);
create index contact_messages_created_idx on contact_messages (created_at desc);

-- Origen y estado de cada recomendación: las que llegan por invitación entran PENDING y el dueño las aprueba.
alter table recommendations
    add column origin       varchar(8)   not null default 'MANUAL' check (origin in ('MANUAL', 'INVITE')),
    add column status       varchar(8)   not null default 'APPROVED' check (status in ('PENDING', 'APPROVED')),
    add column author_email varchar(254),
    add column consented_at timestamptz,
    add column submitted_at timestamptz;
comment on column recommendations.author_email is 'Privado: solo para verificar con el autor. Nunca se publica.';

-- Enlaces privados de un solo uso. Del token solo se guarda su SHA-256: el enlace se muestra una vez al crearlo.
create table recommendation_invites (
    id                uuid primary key,
    token_hash        varchar(64)  not null unique,
    recipient_name    varchar(120) not null,
    message           varchar(500),
    created_at        timestamptz  not null,
    expires_at        timestamptz  not null,
    used_at           timestamptz,
    recommendation_id uuid references recommendations (id) on delete set null
);
