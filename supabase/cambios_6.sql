-- =====================================================================
-- MecaBox — cambios 6: notificaciones y "me sirvió" en respuestas
-- Las notificaciones las crean triggers (nadie puede falsificarlas) y
-- nunca revelan a quien actuó de forma anónima.
-- =====================================================================

-- ---------- "Me sirvió" en respuestas ----------
alter table public.comentarios add column if not exists votos int not null default 0;
grant select (votos) on public.comentarios to anon, authenticated;

create table if not exists public.votos_comentarios (
  comentario_id bigint references public.comentarios(id) on delete cascade,
  usuario_id uuid default auth.uid() references public.perfiles(id) on delete cascade,
  primary key (comentario_id, usuario_id)
);
alter table public.votos_comentarios enable row level security;
create policy "ver mis votos de respuestas" on public.votos_comentarios for select to authenticated using (auth.uid() = usuario_id);
create policy "votar respuesta" on public.votos_comentarios for insert to authenticated with check (auth.uid() = usuario_id);
create policy "quitar voto respuesta" on public.votos_comentarios for delete to authenticated using (auth.uid() = usuario_id);

create or replace function public.contar_votos_comentario() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    update comentarios set votos = votos + 1 where id = new.comentario_id;
  else
    update comentarios set votos = greatest(votos - 1, 0) where id = old.comentario_id;
  end if;
  return null;
end $$;
create trigger al_votar_comentario after insert or delete on public.votos_comentarios
  for each row execute function public.contar_votos_comentario();

create or replace view public.comentarios_vista as
select c.id, c.publicacion_id, c.cuerpo, c.anonimo, c.es_solucion, c.fotos, c.created_at,
       case when c.anonimo then null else pf.nombre end as autor_nombre,
       case when c.anonimo then null else c.autor_id end as autor_id,
       case when c.anonimo then null else pf.avatar_url end as autor_avatar,
       (c.autor_id = auth.uid()) as es_mio,
       c.votos
from comentarios c join perfiles pf on pf.id = c.autor_id;

-- ---------- Notificaciones ----------
create table if not exists public.notificaciones (
  id bigint generated always as identity primary key,
  usuario_id uuid not null references public.perfiles(id) on delete cascade,  -- quien la recibe
  tipo text not null,          -- respuesta | solucion | voto_publicacion | voto_respuesta | seguidor
  actor_id uuid references public.perfiles(id) on delete set null,          -- null si fue anónimo
  publicacion_id bigint references public.publicaciones(id) on delete cascade,
  leida boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists notificaciones_usuario_idx on public.notificaciones (usuario_id, created_at desc);
alter table public.notificaciones enable row level security;
create policy "ver mis notificaciones" on public.notificaciones for select to authenticated using (auth.uid() = usuario_id);
create policy "marcar mis notificaciones" on public.notificaciones for update to authenticated using (auth.uid() = usuario_id);
create policy "borrar mis notificaciones" on public.notificaciones for delete to authenticated using (auth.uid() = usuario_id);

-- Vista con nombre/foto del actor y título de la publicación
create or replace view public.notificaciones_vista as
select n.id, n.usuario_id, n.tipo, n.publicacion_id, n.leida, n.created_at, n.actor_id,
       pf.nombre as actor_nombre, pf.avatar_url as actor_avatar, p.titulo as publicacion_titulo
from notificaciones n
left join perfiles pf on pf.id = n.actor_id
left join publicaciones p on p.id = n.publicacion_id
where n.usuario_id = auth.uid();
grant select on public.notificaciones_vista to authenticated;

-- Respuesta nueva → avisa al autor de la publicación
create or replace function public.notificar_respuesta() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_autor uuid;
begin
  select autor_id into v_autor from publicaciones where id = new.publicacion_id;
  if v_autor is not null and v_autor <> new.autor_id then
    insert into notificaciones (usuario_id, tipo, actor_id, publicacion_id)
    values (v_autor, 'respuesta', case when new.anonimo then null else new.autor_id end, new.publicacion_id);
  end if;
  return new;
end $$;
create trigger al_responder after insert on public.comentarios for each row execute function public.notificar_respuesta();

-- Respuesta marcada como solución → avisa a quien respondió
create or replace function public.notificar_solucion() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.es_solucion and not old.es_solucion and new.autor_id <> auth.uid() then
    insert into notificaciones (usuario_id, tipo, actor_id, publicacion_id)
    values (new.autor_id, 'solucion', null, new.publicacion_id);
  end if;
  return new;
end $$;
create trigger al_marcar_solucion after update of es_solucion on public.comentarios for each row execute function public.notificar_solucion();

-- "Me sirvió" en publicación → avisa al autor (sin revelar quién)
create or replace function public.notificar_voto_publicacion() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_autor uuid;
begin
  select autor_id into v_autor from publicaciones where id = new.publicacion_id;
  if v_autor is not null and v_autor <> new.usuario_id then
    insert into notificaciones (usuario_id, tipo, actor_id, publicacion_id) values (v_autor, 'voto_publicacion', null, new.publicacion_id);
  end if;
  return new;
end $$;
create trigger al_votar_notificar after insert on public.votos for each row execute function public.notificar_voto_publicacion();

-- "Me sirvió" en respuesta → avisa a quien respondió
create or replace function public.notificar_voto_respuesta() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_autor uuid; v_pub bigint;
begin
  select autor_id, publicacion_id into v_autor, v_pub from comentarios where id = new.comentario_id;
  if v_autor is not null and v_autor <> new.usuario_id then
    insert into notificaciones (usuario_id, tipo, actor_id, publicacion_id) values (v_autor, 'voto_respuesta', null, v_pub);
  end if;
  return new;
end $$;
create trigger al_votar_respuesta_notificar after insert on public.votos_comentarios for each row execute function public.notificar_voto_respuesta();

-- Nuevo seguidor → avisa a la persona seguida
create or replace function public.notificar_seguidor() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into notificaciones (usuario_id, tipo, actor_id) values (new.seguido_id, 'seguidor', new.seguidor_id);
  return new;
end $$;
create trigger al_seguir after insert on public.seguidores for each row execute function public.notificar_seguidor();
