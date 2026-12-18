-- ID de la credencial: muchos emisores no dan un enlace directo, sino una página de
-- verificación donde hay que escribir el ID. Se muestra junto a «Ver credencial» con un botón para copiarlo.
alter table certifications add column credential_id varchar(120);
