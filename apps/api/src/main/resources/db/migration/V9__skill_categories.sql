-- Categorías del stack editables desde el panel (antes: enum fijo BACKEND/CLOUD_DEVOPS/…).
-- El nombre es la clave que se muestra en stack.json, así que se guarda tal cual se escribe.
create table skill_categories (
    id            uuid primary key,
    name          varchar(40) not null,
    display_order int         not null default 0
);
create unique index ux_skill_categories_name on skill_categories (lower(name));

insert into skill_categories (id, name, display_order) values
  (gen_random_uuid(), 'backend',      1),
  (gen_random_uuid(), 'cloud_devops', 2),
  (gen_random_uuid(), 'security',     3),
  (gen_random_uuid(), 'data',         4),
  (gen_random_uuid(), 'ai',           5),
  (gen_random_uuid(), 'frontend',     6);

alter table skills add column category_id uuid references skill_categories (id);
update skills s set category_id = c.id from skill_categories c where c.name = lower(s.category);
alter table skills alter column category_id set not null;
alter table skills drop column category;
create index idx_skills_category on skills (category_id);

-- Las categorías que no usa ninguna skill sobran
delete from skill_categories c where not exists (select 1 from skills s where s.category_id = c.id);
