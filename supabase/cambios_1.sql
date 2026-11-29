-- =====================================================================
-- MecaBox — cambios 1: perfil completo, fotos en solución/respuestas
-- y anonimato real (nadie puede ver quién publicó algo anónimo).
-- Pegar en: Supabase → SQL Editor → New query → Run
-- =====================================================================

-- ---------- Perfil: datos opcionales ----------
alter table public.perfiles add column if not exists avatar_url text;
alter table public.perfiles add column if not exists rol text;          -- Estudiante, Docente, Egresado, Profesional, Otro
alter table public.perfiles add column if not exists institucion text;
alter table public.perfiles add column if not exists carrera text;
alter table public.perfiles add column if not exists semestre int check (semestre between 1 and 14);
alter table public.perfiles add column if not exists bio text check (char_length(bio) <= 300);

-- ---------- Fotos en solución y respuestas ----------
alter table public.publicaciones add column if not exists fotos_solucion text[] default '{}';
alter table public.comentarios add column if not exists fotos text[] default '{}';

-- ---------- Anonimato real ----------
-- Nadie puede leer la columna autor_id directamente; solo a través de las vistas,
-- que la ocultan cuando la publicación o respuesta es anónima.
revoke select on public.publicaciones from anon, authenticated;
grant select (id, anonimo, titulo, problema, solucion, area, materia, resuelto, fotos, fotos_solucion,
              razonamiento, votos, created_at) on public.publicaciones to anon, authenticated;
revoke select on public.comentarios from anon, authenticated;
grant select (id, publicacion_id, anonimo, cuerpo, es_solucion, fotos, created_at) on public.comentarios to anon, authenticated;
revoke select on public.votos from anon;
drop policy if exists "leer votos" on public.votos;
create policy "leer mis votos" on public.votos for select to authenticated using (auth.uid() = usuario_id);

-- Vistas (se ejecutan con permisos del dueño para poder leer autor_id y ocultarlo)
drop view if exists public.publicaciones_vista cascade;
create view public.publicaciones_vista as
select p.id, p.titulo, p.problema, p.solucion, p.area, p.materia, p.resuelto, p.anonimo, p.fotos, p.fotos_solucion,
       p.razonamiento, p.votos, p.created_at,
       case when p.anonimo then null else pf.nombre end as autor_nombre,
       case when p.anonimo then null else p.autor_id end as autor_id,
       case when p.anonimo then null else pf.avatar_url end as autor_avatar,
       (select count(*) from comentarios c where c.publicacion_id = p.id)::int as num_comentarios
from publicaciones p join perfiles pf on pf.id = p.autor_id;
grant select on public.publicaciones_vista to anon, authenticated;

drop view if exists public.comentarios_vista cascade;
create view public.comentarios_vista as
select c.id, c.publicacion_id, c.cuerpo, c.anonimo, c.es_solucion, c.fotos, c.created_at,
       case when c.anonimo then null else pf.nombre end as autor_nombre,
       case when c.anonimo then null else c.autor_id end as autor_id,
       case when c.anonimo then null else pf.avatar_url end as autor_avatar,
       (c.autor_id = auth.uid()) as es_mio
from comentarios c join perfiles pf on pf.id = c.autor_id;
grant select on public.comentarios_vista to anon, authenticated;

-- Búsqueda de casos (se recrea porque depende de la vista)
create or replace function public.buscar_casos(consulta text, area_filtro text default null, limite int default 5)
returns setof public.publicaciones_vista
language sql stable security definer set search_path = public as $$
  select v.* from publicaciones_vista v
  join publicaciones p on p.id = v.id
  where p.busqueda @@ websearch_to_tsquery('spanish', consulta)
    and (area_filtro is null or p.area = area_filtro)
  order by p.resuelto desc,
           ts_rank(p.busqueda, websearch_to_tsquery('spanish', consulta)) desc,
           p.votos desc
  limit limite;
$$;

-- Mis publicaciones (incluye las anónimas, solo las ve su autor)
create or replace function public.mis_publicaciones()
returns setof public.publicaciones_vista
language sql stable security definer set search_path = public as $$
  select v.* from publicaciones_vista v join publicaciones p on p.id = v.id
  where p.autor_id = auth.uid() order by v.created_at desc;
$$;

-- El conteo de votos suma o resta 1 (respeta los votos iniciales del foro)
create or replace function public.contar_votos() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    update publicaciones set votos = votos + 1 where id = new.publicacion_id;
  else
    update publicaciones set votos = greatest(votos - 1, 0) where id = old.publicacion_id;
  end if;
  return null;
end $$;
