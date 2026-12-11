create table blog_posts (
    id               uuid primary key,
    slug             varchar(140) not null,
    locale           varchar(2)   not null check (locale in ('es','en')),
    translation_key  uuid         not null,
    title            varchar(200) not null,
    excerpt          varchar(400) not null,
    seo_description  varchar(170),
    content_md       text         not null,
    cover_image_url  varchar(500),
    status           varchar(16)  not null default 'DRAFT' check (status in ('DRAFT','PUBLISHED','ARCHIVED')),
    reading_time_min int          not null default 1,
    published_at     timestamptz,
    created_at       timestamptz  not null,
    updated_at       timestamptz  not null,
    unique (slug, locale),
    unique (translation_key, locale)
);
create index idx_posts_public on blog_posts (status, locale, published_at desc);

create table tags (
    id   uuid primary key,
    slug varchar(60) not null unique,
    name varchar(60) not null
);

create table post_tags (
    post_id uuid not null references blog_posts (id) on delete cascade,
    tag_id  uuid not null references tags (id) on delete cascade,
    primary key (post_id, tag_id)
);

-- Visitas únicas por día: hash(salt diaria + IP + UA). Sin cookies, sin IP en claro.
create table post_views (
    post_id      uuid        not null references blog_posts (id) on delete cascade,
    visitor_hash char(64)    not null,
    day          date        not null,
    primary key (post_id, visitor_hash, day)
);
create index idx_post_views_day on post_views (day);

create table post_reactions (
    post_id      uuid        not null references blog_posts (id) on delete cascade,
    kind         varchar(16) not null check (kind in ('LIKE','INSIGHTFUL','MIND_BLOWN')),
    visitor_hash char(64)    not null,
    created_at   timestamptz not null default now(),
    primary key (post_id, kind, visitor_hash)
);
