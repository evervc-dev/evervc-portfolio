-- skills.level quedó sin uso en V12 (la 0.2.0 ya no la lee ni la escribe). Volver a la 0.1.x deja de ser posible.
alter table skills drop column level;
