-- =====================================================================
-- MecaBox — cambios 7: eliminar cuenta (opción B)
-- Las publicaciones y respuestas se conservan como "Usuario eliminado".
-- Se borran: perfil, votos, seguidores, notificaciones, sesiones y progreso.
-- =====================================================================

-- Publicaciones y respuestas pueden quedar sin autor
alter table public.publicaciones alter column autor_id drop not null;
alter table public.publicaciones drop constraint if exists publicaciones_autor_id_fkey;
alter table public.publicaciones add constraint publicaciones_autor_id_fkey
  foreign key (autor_id) references public.perfiles(id) on delete set null;

alter table public.comentarios alter column autor_id drop not null;
alter table public.comentarios drop constraint if exists comentarios_autor_id_fkey;
alter table public.comentarios add constraint comentarios_autor_id_fkey
  foreign key (autor_id) references public.perfiles(id) on delete set null;

-- Vistas: mostrar "Usuario eliminado" cuando ya no hay autor
create or replace view public.publicaciones_vista as
select p.id, p.titulo, p.problema, p.solucion, p.area, p.materia, p.resuelto, p.anonimo, p.fotos, p.fotos_solucion,
       p.razonamiento, p.votos, p.created_at,
       case when p.anonimo then null when p.autor_id is null then 'Usuario eliminado' else pf.nombre end as autor_nombre,
       case when p.anonimo then null else p.autor_id end as autor_id,
       case when p.anonimo then null else pf.avatar_url end as autor_avatar,
       (select count(*) from comentarios c where c.publicacion_id = p.id)::int as num_comentarios
from publicaciones p left join perfiles pf on pf.id = p.autor_id;

create or replace view public.comentarios_vista as
select c.id, c.publicacion_id, c.cuerpo, c.anonimo, c.es_solucion, c.fotos, c.created_at,
       case when c.anonimo then null when c.autor_id is null then 'Usuario eliminado' else pf.nombre end as autor_nombre,
       case when c.anonimo then null else c.autor_id end as autor_id,
       case when c.anonimo then null else pf.avatar_url end as autor_avatar,
       coalesce(c.autor_id = auth.uid(), false) as es_mio,
       c.votos
from comentarios c left join perfiles pf on pf.id = c.autor_id;

-- Eliminar la cuenta de quien la pide (solo la propia)
create or replace function public.eliminar_mi_cuenta() returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then
    raise exception 'Necesitas iniciar sesión';
  end if;
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.eliminar_mi_cuenta() from public, anon;
grant execute on function public.eliminar_mi_cuenta() to authenticated;
