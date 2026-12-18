-- 0.2.0: datos que busca un reclutador (tipo de experiencia, formación, idiomas, tu papel en cada proyecto, recomendaciones)
-- y limpieza de columnas obsoletas.

alter table experiences add column kind varchar(20) not null default 'JOB'
    check (kind in ('JOB', 'INTERNSHIP', 'FREELANCE', 'ACADEMIC', 'VOLUNTEER'));

create table education (
    id            uuid primary key,
    institution   varchar(160) not null,
    degree        jsonb        not null,
    description   jsonb        not null default '{}',
    start_date    date         not null,
    end_date      date,
    location      varchar(120),
    display_order int          not null default 0
);

alter table profile add column languages jsonb not null default '[]';

alter table projects
    add column my_role         jsonb not null default '{}',
    add column contribution_md jsonb not null default '{}',
    add column team_size       smallint check (team_size between 1 and 500),
    add column started_on      date,
    add column ended_on        date,
    add column stage           varchar(20) check (stage in ('IN_PROGRESS', 'COMPLETED', 'MAINTAINED', 'PAUSED'));

create table recommendations (
    id            uuid primary key,
    author_name   varchar(120) not null,
    author_title  varchar(160),
    author_org    varchar(160),
    relationship  varchar(20)  not null default 'OTHER'
        check (relationship in ('TEACHER', 'MANAGER', 'COLLEAGUE', 'CLASSMATE', 'CLIENT', 'OTHER')),
    quote         jsonb        not null,
    avatar_url    varchar(500),
    source_url    varchar(500),
    given_on      date,
    visible       boolean      not null default true,
    display_order int          not null default 0
);

-- repo_url: sin uso desde V11 (api 0.1.6), sus datos ya están en repositories.
alter table projects drop column repo_url;

-- skills.level: deja de usarse. Se conserva con valor por defecto para que una vuelta atrás a la 0.1.x siga funcionando
-- (expand → contract); se eliminará en una versión posterior.
alter table skills alter column level set default 3;
comment on column skills.level is 'OBSOLETA desde V12: ya no se usa. Se eliminará.';
