create table chat_audit_logs (
    id                  uuid primary key,
    session_id          varchar(64)  not null,
    locale              varchar(2)   not null,
    question            varchar(500) not null,
    question_normalized varchar(500) not null,
    sources_used        jsonb        not null default '[]'::jsonb,
    answered            boolean      not null,
    created_at          timestamptz  not null
);
create index idx_chat_audit_created on chat_audit_logs (created_at);

create table login_audits (
    id           uuid primary key,
    email        varchar(254) not null,
    success      boolean      not null,
    stage        varchar(16)  not null,
    reason       varchar(40)  not null,
    visitor_hash char(64),
    created_at   timestamptz  not null
);
create index idx_login_audits_created on login_audits (created_at desc);
