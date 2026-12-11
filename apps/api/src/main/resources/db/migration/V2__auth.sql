create table admin_users (
    id              uuid primary key,
    email           varchar(254) not null unique,
    password_hash   varchar(255) not null,
    totp_secret     varchar(512),               -- AES-256-GCM, nunca en claro
    totp_enabled    boolean      not null default false,
    failed_attempts int          not null default 0,
    locked_until    timestamptz,
    last_login_at   timestamptz
);
