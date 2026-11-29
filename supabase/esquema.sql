-- =====================================================================
-- MecaBox — esquema de base de datos (Supabase / Postgres)
-- Pegar completo en: Supabase → SQL Editor → New query → Run
-- Se puede volver a ejecutar sin problema.
-- =====================================================================

-- ---------- PERFILES ----------
create table if not exists public.perfiles (
  id uuid primary key references auth.users(id) on delete cascade,
  nombre text not null default 'Usuario',
  created_at timestamptz not null default now()
);
alter table public.perfiles enable row level security;
drop policy if exists "perfiles visibles" on public.perfiles;
create policy "perfiles visibles" on public.perfiles for select using (true);
drop policy if exists "editar mi perfil" on public.perfiles;
create policy "editar mi perfil" on public.perfiles for update using (auth.uid() = id);

create or replace function public.crear_perfil() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.perfiles (id, nombre)
  values (new.id, coalesce(nullif(new.raw_user_meta_data->>'nombre', ''), split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists al_crear_usuario on auth.users;
create trigger al_crear_usuario after insert on auth.users
  for each row execute function public.crear_perfil();

-- ---------- PUBLICACIONES (base de casos del foro) ----------
create table if not exists public.publicaciones (
  id bigint generated always as identity primary key,
  autor_id uuid not null default auth.uid() references public.perfiles(id) on delete cascade,
  anonimo boolean not null default false,
  titulo text not null check (char_length(titulo) between 5 and 160),
  problema text not null check (char_length(problema) between 10 and 8000),
  solucion text check (char_length(solucion) <= 12000),
  area text not null,
  materia text,
  resuelto boolean not null default false,
  fotos text[] default '{}',
  razonamiento jsonb,
  votos int not null default 0,
  created_at timestamptz not null default now(),
  busqueda tsvector generated always as (
    setweight(to_tsvector('spanish', coalesce(titulo, '')), 'A') ||
    setweight(to_tsvector('spanish', coalesce(problema, '')), 'B') ||
    setweight(to_tsvector('spanish', coalesce(solucion, '')), 'C')
  ) stored
);
create index if not exists publicaciones_busqueda_idx on public.publicaciones using gin (busqueda);
alter table public.publicaciones enable row level security;
drop policy if exists "leer publicaciones" on public.publicaciones;
create policy "leer publicaciones" on public.publicaciones for select using (true);
drop policy if exists "crear publicacion" on public.publicaciones;
create policy "crear publicacion" on public.publicaciones for insert to authenticated with check (auth.uid() = autor_id);
drop policy if exists "editar mi publicacion" on public.publicaciones;
create policy "editar mi publicacion" on public.publicaciones for update to authenticated using (auth.uid() = autor_id);
drop policy if exists "borrar mi publicacion" on public.publicaciones;
create policy "borrar mi publicacion" on public.publicaciones for delete to authenticated using (auth.uid() = autor_id);

-- ---------- COMENTARIOS ----------
create table if not exists public.comentarios (
  id bigint generated always as identity primary key,
  publicacion_id bigint not null references public.publicaciones(id) on delete cascade,
  autor_id uuid not null default auth.uid() references public.perfiles(id) on delete cascade,
  anonimo boolean not null default false,
  cuerpo text not null check (char_length(cuerpo) between 2 and 6000),
  es_solucion boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.comentarios enable row level security;
drop policy if exists "leer comentarios" on public.comentarios;
create policy "leer comentarios" on public.comentarios for select using (true);
drop policy if exists "crear comentario" on public.comentarios;
create policy "crear comentario" on public.comentarios for insert to authenticated with check (auth.uid() = autor_id);
drop policy if exists "borrar mi comentario" on public.comentarios;
create policy "borrar mi comentario" on public.comentarios for delete to authenticated using (auth.uid() = autor_id);

-- Marcar un comentario como solución: solo el autor de la publicación
create or replace function public.marcar_solucion(p_comentario bigint) returns void
language plpgsql security definer set search_path = public as $$
declare v_pub bigint;
begin
  select publicacion_id into v_pub from comentarios where id = p_comentario;
  if not exists (select 1 from publicaciones where id = v_pub and autor_id = auth.uid()) then
    raise exception 'Solo el autor puede marcar la solución';
  end if;
  update comentarios set es_solucion = (id = p_comentario) where publicacion_id = v_pub;
  update publicaciones set resuelto = true where id = v_pub;
end $$;

-- ---------- VOTOS ("me sirvió") ----------
create table if not exists public.votos (
  publicacion_id bigint references public.publicaciones(id) on delete cascade,
  usuario_id uuid default auth.uid() references public.perfiles(id) on delete cascade,
  primary key (publicacion_id, usuario_id)
);
alter table public.votos enable row level security;
drop policy if exists "leer votos" on public.votos;
create policy "leer votos" on public.votos for select using (true);
drop policy if exists "votar" on public.votos;
create policy "votar" on public.votos for insert to authenticated with check (auth.uid() = usuario_id);
drop policy if exists "quitar voto" on public.votos;
create policy "quitar voto" on public.votos for delete to authenticated using (auth.uid() = usuario_id);

create or replace function public.contar_votos() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update publicaciones set votos = (select count(*) from votos where publicacion_id = coalesce(new.publicacion_id, old.publicacion_id))
  where id = coalesce(new.publicacion_id, old.publicacion_id);
  return null;
end $$;
drop trigger if exists al_votar on public.votos;
create trigger al_votar after insert or delete on public.votos for each row execute function public.contar_votos();

-- ---------- VISTAS PÚBLICAS (ocultan al autor si es anónimo) ----------
create or replace view public.publicaciones_vista with (security_invoker = on) as
select p.id, p.titulo, p.problema, p.solucion, p.area, p.materia, p.resuelto, p.anonimo, p.fotos,
       p.razonamiento, p.votos, p.created_at,
       case when p.anonimo then null else pf.nombre end as autor_nombre,
       case when p.anonimo then null else p.autor_id end as autor_id,
       (select count(*) from comentarios c where c.publicacion_id = p.id)::int as num_comentarios
from publicaciones p join perfiles pf on pf.id = p.autor_id;

create or replace view public.comentarios_vista with (security_invoker = on) as
select c.id, c.publicacion_id, c.cuerpo, c.anonimo, c.es_solucion, c.created_at,
       case when c.anonimo then null else pf.nombre end as autor_nombre,
       case when c.anonimo then null else c.autor_id end as autor_id
from comentarios c join perfiles pf on pf.id = c.autor_id;

-- ¿Es mía? (para mostrar botones de editar aunque sea anónima)
create or replace function public.es_mia(p_id bigint) returns boolean
language sql security definer set search_path = public as $$
  select exists (select 1 from publicaciones where id = p_id and autor_id = auth.uid());
$$;

-- ---------- BÚSQUEDA DE CASOS PARECIDOS (razonamiento basado en casos) ----------
create or replace function public.buscar_casos(consulta text, area_filtro text default null, limite int default 5)
returns setof public.publicaciones_vista
language sql stable set search_path = public as $$
  select v.* from publicaciones_vista v
  join publicaciones p on p.id = v.id
  where p.busqueda @@ websearch_to_tsquery('spanish', consulta)
    and (area_filtro is null or p.area = area_filtro)
  order by p.resuelto desc,
           ts_rank(p.busqueda, websearch_to_tsquery('spanish', consulta)) desc,
           p.votos desc
  limit limite;
$$;

-- ---------- MECASTUDY: progreso y temas aportados ----------
create table if not exists public.progreso (
  id bigint generated always as identity primary key,
  usuario_id uuid not null default auth.uid() references public.perfiles(id) on delete cascade,
  materia text not null,
  tema text not null,
  modo text not null,
  puntaje numeric,
  created_at timestamptz not null default now()
);
alter table public.progreso enable row level security;
drop policy if exists "mi progreso" on public.progreso;
create policy "mi progreso" on public.progreso for all to authenticated using (auth.uid() = usuario_id) with check (auth.uid() = usuario_id);

create table if not exists public.temas_aportados (
  id bigint generated always as identity primary key,
  materia_clave text not null,
  unidad text not null,
  tema text not null check (char_length(tema) between 2 and 200),
  usuario_id uuid not null default auth.uid() references public.perfiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (materia_clave, unidad, tema)
);
alter table public.temas_aportados enable row level security;
drop policy if exists "leer temas" on public.temas_aportados;
create policy "leer temas" on public.temas_aportados for select using (true);
drop policy if exists "aportar tema" on public.temas_aportados;
create policy "aportar tema" on public.temas_aportados for insert to authenticated with check (auth.uid() = usuario_id);

-- ---------- FOTOS (Storage) ----------
insert into storage.buckets (id, name, public) values ('fotos', 'fotos', true) on conflict (id) do nothing;
drop policy if exists "ver fotos" on storage.objects;
create policy "ver fotos" on storage.objects for select using (bucket_id = 'fotos');
drop policy if exists "subir fotos" on storage.objects;
create policy "subir fotos" on storage.objects for insert to authenticated
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = auth.uid()::text);
