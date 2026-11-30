-- =====================================================================
-- MecaBox — cambios 9: la notificación desaparece si se deshace la acción
-- (quitar "me sirvió", dejar de seguir, borrar respuesta, desmarcar solución)
-- actor_real es interno: no aparece en ninguna vista, así no se revela quién fue.
-- =====================================================================
alter table public.notificaciones add column if not exists actor_real uuid;
alter table public.notificaciones add column if not exists comentario_id bigint references public.comentarios(id) on delete cascade;

-- Recrear los avisos guardando quién y en qué respuesta
create or replace function public.notificar_respuesta() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_autor uuid;
begin
  select autor_id into v_autor from publicaciones where id = new.publicacion_id;
  if v_autor is not null and v_autor <> new.autor_id then
    insert into notificaciones (usuario_id, tipo, actor_id, actor_real, publicacion_id, comentario_id)
    values (v_autor, 'respuesta', case when new.anonimo then null else new.autor_id end, new.autor_id, new.publicacion_id, new.id);
  end if;
  return new;
end $$;

create or replace function public.notificar_solucion() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.es_solucion and not old.es_solucion and new.autor_id is not null and new.autor_id <> auth.uid() then
    insert into notificaciones (usuario_id, tipo, actor_id, actor_real, publicacion_id, comentario_id)
    values (new.autor_id, 'solucion', null, auth.uid(), new.publicacion_id, new.id);
  elsif old.es_solucion and not new.es_solucion then
    delete from notificaciones where tipo = 'solucion' and comentario_id = new.id;
  end if;
  return new;
end $$;

create or replace function public.notificar_voto_publicacion() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_autor uuid;
begin
  select autor_id into v_autor from publicaciones where id = new.publicacion_id;
  if v_autor is not null and v_autor <> new.usuario_id then
    insert into notificaciones (usuario_id, tipo, actor_id, actor_real, publicacion_id)
    values (v_autor, 'voto_publicacion', null, new.usuario_id, new.publicacion_id);
  end if;
  return new;
end $$;

create or replace function public.notificar_voto_respuesta() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_autor uuid; v_pub bigint;
begin
  select autor_id, publicacion_id into v_autor, v_pub from comentarios where id = new.comentario_id;
  if v_autor is not null and v_autor <> new.usuario_id then
    insert into notificaciones (usuario_id, tipo, actor_id, actor_real, publicacion_id, comentario_id)
    values (v_autor, 'voto_respuesta', null, new.usuario_id, v_pub, new.comentario_id);
  end if;
  return new;
end $$;

create or replace function public.notificar_seguidor() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into notificaciones (usuario_id, tipo, actor_id, actor_real) values (new.seguido_id, 'seguidor', new.seguidor_id, new.seguidor_id);
  return new;
end $$;

-- Quitar el aviso cuando se deshace la acción
create or replace function public.quitar_notificacion() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_table_name = 'votos' then
    delete from notificaciones where tipo = 'voto_publicacion' and publicacion_id = old.publicacion_id and actor_real = old.usuario_id;
  elsif tg_table_name = 'votos_comentarios' then
    delete from notificaciones where tipo = 'voto_respuesta' and comentario_id = old.comentario_id and actor_real = old.usuario_id;
  elsif tg_table_name = 'seguidores' then
    delete from notificaciones where tipo = 'seguidor' and usuario_id = old.seguido_id and actor_real = old.seguidor_id;
  end if;
  return old;
end $$;

create trigger al_quitar_voto_notif after delete on public.votos for each row execute function public.quitar_notificacion();
create trigger al_quitar_voto_resp_notif after delete on public.votos_comentarios for each row execute function public.quitar_notificacion();
create trigger al_dejar_de_seguir_notif after delete on public.seguidores for each row execute function public.quitar_notificacion();
-- Si se borra una respuesta, sus avisos se borran solos (comentario_id ... on delete cascade)
