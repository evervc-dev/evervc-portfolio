create table profile (
    id                 smallint primary key check (id = 1),
    full_name          varchar(120) not null,
    headline           jsonb        not null,
    bio                jsonb        not null,
    location           varchar(120),
    contact_email      varchar(254),
    avatar_url         varchar(500),
    cv_urls            jsonb        not null default '{}'::jsonb,
    socials            jsonb        not null default '{}'::jsonb,
    available_for_work boolean      not null default true
);

create table projects (
    id              uuid primary key,
    slug            varchar(140) not null unique,
    title           jsonb        not null,
    summary         jsonb        not null,
    architecture_md jsonb,
    challenges_md   jsonb,
    repo_url        varchar(500),
    live_url        varchar(500),
    health_url      varchar(500),
    cover_image_url varchar(500),
    tech_stack      jsonb        not null default '[]'::jsonb,
    category        varchar(40)  not null,
    featured        boolean      not null default false,
    display_order   int          not null default 0,
    status          varchar(16)  not null default 'DRAFT' check (status in ('DRAFT','PUBLISHED','ARCHIVED')),
    created_at      timestamptz  not null,
    updated_at      timestamptz  not null
);
create index idx_projects_status_order on projects (status, display_order);

create table skills (
    id            uuid primary key,
    name          varchar(80) not null,
    category      varchar(20) not null check (category in ('BACKEND','CLOUD_DEVOPS','SECURITY','FRONTEND','DATA','AI')),
    level         int         not null check (level between 1 and 5),
    icon          varchar(80),
    display_order int         not null default 0
);

create table experiences (
    id            uuid primary key,
    company       varchar(120) not null,
    role          jsonb        not null,
    description   jsonb        not null,
    start_date    date         not null,
    end_date      date,
    location      varchar(120),
    tech          jsonb        not null default '[]'::jsonb,
    display_order int          not null default 0
);

create table certifications (
    id             uuid primary key,
    name           varchar(160) not null,
    issuer         varchar(120) not null,
    issued_on      date,
    credential_url varchar(500),
    display_order  int          not null default 0
);
