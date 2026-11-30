-- =====================================================================
-- MecaBox — cambios 15: reportes, sanciones y administración
-- =====================================================================
create table if not exists public.administradores (usuario_id uuid primary key references public.perfiles(id) on delete cascade);
alter table public.administradores enable row level security;
revoke all on public.administradores from anon, authenticated;
insert into public.administradores values ('142529ea-fe81-490d-a8f4-97e4b96a4fe4') on conflict do nothing;

create or replace function public.es_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from administradores where usuario_id = auth.uid());
$$;
grant execute on function public.es_admin() to anon, authenticated;

-- ---------- Sanciones ----------
create table if not exists public.sanciones (
  usuario_id uuid primary key references public.perfiles(id) on delete cascade,
  tipo text not null check (tipo in ('restringida', 'suspendida')),
  hasta timestamptz,            -- null = permanente
  motivo text not null,
  created_at timestamptz not null default now()
);
alter table public.sanciones enable row level security;
revoke all on public.sanciones from anon;
create policy "ver mi sancion" on public.sanciones for select to authenticated using (usuario_id = auth.uid() or public.es_admin());
revoke insert, update, delete on public.sanciones from authenticated;

create or replace function public.bloquear_sancionado() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_hasta timestamptz; v_tipo text;
begin
  select tipo, hasta into v_tipo, v_hasta from sanciones where usuario_id = auth.uid() and (hasta is null or hasta > now());
  if v_tipo is not null then
    raise exception 'MECABOX_RESTRINGIDO:%', coalesce(to_char(v_hasta, 'DD/MM/YYYY'), 'permanente');
  end if;
  return new;
end $$;
revoke execute on function public.bloquear_sancionado() from public, anon, authenticated;
create trigger sancion_publicar before insert on public.publicaciones for each row execute function public.bloquear_sancionado();
create trigger sancion_responder before insert on public.comentarios for each row execute function public.bloquear_sancionado();
create trigger sancion_votar before insert on public.votos for each row execute function public.bloquear_sancionado();
create trigger sancion_votar_resp before insert on public.votos_comentarios for each row execute function public.bloquear_sancionado();
create trigger sancion_seguir before insert on public.seguidores for each row execute function public.bloquear_sancionado();

-- ---------- Reportes ----------
alter table public.publicaciones add column if not exists oculta boolean not null default false;
alter table public.comentarios add column if not exists oculta boolean not null default false;

create table if not exists public.reportes (
  id bigint generated always as identity primary key,
  reportante_id uuid default auth.uid() references public.perfiles(id) on delete set null,
  tipo text not null check (tipo in ('publicacion', 'comentario', 'usuario')),
  publicacion_id bigint references public.publicaciones(id) on delete set null,
  comentario_id bigint references public.comentarios(id) on delete set null,
  usuario_id uuid references public.perfiles(id) on delete set null,
  reportado_id uuid references public.perfiles(id) on delete set null,
  motivo text not null check (motivo in ('spam', 'ofensivo', 'acoso', 'peligroso', 'otro')),
  detalle text check (char_length(detalle) <= 500),
  estado text not null default 'pendiente' check (estado in ('pendiente', 'resuelto', 'descartado')),
  accion text,
  created_at timestamptz not null default now(),
  resuelto_at timestamptz
);
create unique index if not exists reportes_unico on public.reportes (reportante_id, tipo, publicacion_id, comentario_id, usuario_id) nulls not distinct;
alter table public.reportes enable row level security;
create policy "reportar" on public.reportes for insert to authenticated with check (reportante_id = auth.uid());
create policy "admin ve reportes" on public.reportes for select to authenticated using (public.es_admin());
revoke all on public.reportes from anon;
revoke insert, update, delete on public.reportes from authenticated;
grant insert (tipo, publicacion_id, comentario_id, usuario_id, motivo, detalle) on public.reportes to authenticated;

create or replace function public.preparar_reporte() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.reportante_id := auth.uid();
  if new.tipo = 'publicacion' then
    select autor_id into new.reportado_id from publicaciones where id = new.publicacion_id;
    new.comentario_id := null; new.usuario_id := null;
  elsif new.tipo = 'comentario' then
    select autor_id, publicacion_id into new.reportado_id, new.publicacion_id from comentarios where id = new.comentario_id;
    new.usuario_id := null;
  else
    new.reportado_id := new.usuario_id; new.publicacion_id := null; new.comentario_id := null;
  end if;
  if new.reportado_id = auth.uid() then raise exception 'No puedes reportarte a ti'; end if;
  return new;
end $$;
revoke execute on function public.preparar_reporte() from public, anon, authenticated;
create trigger antes_de_reportar before insert on public.reportes for each row execute function public.preparar_reporte();
create trigger sancion_reportar before insert on public.reportes for each row execute function public.bloquear_sancionado();

-- Al recibir un reporte: avisar a administradores y ocultar con 3 reportes de personas distintas
create or replace function public.al_reportar() returns trigger
language plpgsql security definer set search_path = public as $$
declare a uuid; n int;
begin
  for a in select usuario_id from administradores loop
    perform encolar_correo(a, 'reporte_nuevo', jsonb_build_object('motivo', new.motivo, 'tipo_reporte', new.tipo), true);
  end loop;
  if new.tipo in ('publicacion', 'comentario') then
    select count(distinct reportante_id) into n from reportes
    where estado = 'pendiente' and tipo = new.tipo
      and (case when new.tipo = 'comentario' then comentario_id = new.comentario_id else publicacion_id = new.publicacion_id end);
    if n >= 3 then
      if new.tipo = 'comentario' then update comentarios set oculta = true where id = new.comentario_id;
      else update publicaciones set oculta = true where id = new.publicacion_id; end if;
    end if;
  end if;
  return new;
end $$;
revoke execute on function public.al_reportar() from public, anon, authenticated;
create trigger despues_de_reportar after insert on public.reportes for each row execute function public.al_reportar();

-- Lo oculto no se muestra (salvo a administradores)
create or replace view public.publicaciones_vista as
select p.id, p.titulo, p.problema, p.solucion, p.area, p.materia, p.resuelto, p.anonimo, p.fotos, p.fotos_solucion,
       p.razonamiento, p.votos, p.created_at,
       case when p.anonimo then null when p.autor_id is null then 'Usuario eliminado' else pf.usuario end as autor_nombre,
       case when p.anonimo then null else p.autor_id end as autor_id,
       case when p.anonimo then null else pf.avatar_url end as autor_avatar,
       (select count(*) from comentarios c where c.publicacion_id = p.id and not c.oculta)::int as num_comentarios
from publicaciones p left join perfiles pf on pf.id = p.autor_id
where not p.oculta or public.es_admin();

create or replace view public.comentarios_vista as
select c.id, c.publicacion_id, c.cuerpo, c.anonimo, c.es_solucion, c.fotos, c.created_at,
       case when c.anonimo then null when c.autor_id is null then 'Usuario eliminado' else pf.usuario end as autor_nombre,
       case when c.anonimo then null else c.autor_id end as autor_id,
       case when c.anonimo then null else pf.avatar_url end as autor_avatar,
       coalesce(c.autor_id = auth.uid(), false) as es_mio,
       c.votos
from comentarios c left join perfiles pf on pf.id = c.autor_id
where not c.oculta or public.es_admin();

-- ---------- Funciones de administración ----------
create or replace function public.reportes_admin()
returns table (id bigint, tipo text, motivo text, detalle text, created_at timestamptz, reportante text,
               reportado_id uuid, reportado text, publicacion_id bigint, comentario_id bigint,
               titulo text, contenido text, oculta boolean)
language plpgsql stable security definer set search_path = public as $$
begin
  if not es_admin() then raise exception 'Solo administradores'; end if;
  return query
  select r.id, r.tipo, r.motivo, r.detalle, r.created_at, rp.usuario, r.reportado_id, rd.usuario,
         r.publicacion_id, r.comentario_id, p.titulo,
         left(case r.tipo when 'comentario' then c.cuerpo when 'publicacion' then p.problema else rd.bio end, 600),
         coalesce(case r.tipo when 'comentario' then c.oculta when 'publicacion' then p.oculta end, false)
  from reportes r
  left join perfiles rp on rp.id = r.reportante_id
  left join perfiles rd on rd.id = r.reportado_id
  left join publicaciones p on p.id = r.publicacion_id
  left join comentarios c on c.id = r.comentario_id
  where r.estado = 'pendiente'
  order by r.created_at desc;
end $$;
revoke all on function public.reportes_admin() from public, anon;
grant execute on function public.reportes_admin() to authenticated;

create or replace function public.resolver_reporte(p_id bigint, p_accion text) returns void
language plpgsql security definer set search_path = public as $$
declare r reportes;
begin
  if not es_admin() then raise exception 'Solo administradores'; end if;
  select * into r from reportes where id = p_id;
  if r.id is null then return; end if;
  if p_accion = 'descartar' then
    update reportes set estado = 'descartado', accion = 'descartado', resuelto_at = now()
    where estado = 'pendiente' and tipo = r.tipo and publicacion_id is not distinct from r.publicacion_id
      and comentario_id is not distinct from r.comentario_id and usuario_id is not distinct from r.usuario_id;
    if r.tipo = 'comentario' then update comentarios set oculta = false where id = r.comentario_id;
    elsif r.tipo = 'publicacion' then update publicaciones set oculta = false where id = r.publicacion_id; end if;
  elsif p_accion = 'borrar' then
    update reportes set estado = 'resuelto', accion = 'contenido borrado', resuelto_at = now()
    where estado = 'pendiente' and tipo = r.tipo and publicacion_id is not distinct from r.publicacion_id
      and comentario_id is not distinct from r.comentario_id;
    if r.tipo = 'comentario' then delete from comentarios where id = r.comentario_id;
    elsif r.tipo = 'publicacion' then delete from publicaciones where id = r.publicacion_id; end if;
  end if;
end $$;
revoke all on function public.resolver_reporte(bigint, text) from public, anon;
grant execute on function public.resolver_reporte(bigint, text) to authenticated;

create or replace function public.sancionar(p_usuario uuid, p_tipo text, p_dias int, p_motivo text) returns void
language plpgsql security definer set search_path = public, auth as $$
declare v_hasta timestamptz := case when p_dias is null then null else now() + make_interval(days => p_dias) end;
begin
  if not es_admin() then raise exception 'Solo administradores'; end if;
  if p_usuario = auth.uid() then raise exception 'No puedes sancionar tu propia cuenta'; end if;
  insert into sanciones (usuario_id, tipo, hasta, motivo) values (p_usuario, p_tipo, v_hasta, p_motivo)
  on conflict (usuario_id) do update set tipo = excluded.tipo, hasta = excluded.hasta, motivo = excluded.motivo, created_at = now();
  update auth.users set banned_until = case when p_tipo = 'suspendida' then coalesce(v_hasta, 'infinity'::timestamptz) end where id = p_usuario;
  update reportes set estado = 'resuelto', accion = 'cuenta ' || p_tipo, resuelto_at = now()
  where estado = 'pendiente' and reportado_id = p_usuario;
  perform encolar_correo(p_usuario, 'sancion',
    jsonb_build_object('sancion', p_tipo, 'hasta', to_char(v_hasta at time zone 'America/Mexico_City', 'DD/MM/YYYY HH24:MI'), 'motivo', p_motivo), true);
end $$;
revoke all on function public.sancionar(uuid, text, int, text) from public, anon;
grant execute on function public.sancionar(uuid, text, int, text) to authenticated;

create or replace function public.quitar_sancion(p_usuario uuid) returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if not es_admin() then raise exception 'Solo administradores'; end if;
  delete from sanciones where usuario_id = p_usuario;
  update auth.users set banned_until = null where id = p_usuario;
  perform encolar_correo(p_usuario, 'sancion_retirada', '{}'::jsonb, true);
end $$;
revoke all on function public.quitar_sancion(uuid) from public, anon;
grant execute on function public.quitar_sancion(uuid) to authenticated;

create or replace function public.sanciones_admin()
returns table (usuario_id uuid, usuario text, tipo text, hasta timestamptz, motivo text, created_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not es_admin() then raise exception 'Solo administradores'; end if;
  return query select s.usuario_id, p.usuario, s.tipo, s.hasta, s.motivo, s.created_at
  from sanciones s join perfiles p on p.id = s.usuario_id order by s.created_at desc;
end $$;
revoke all on function public.sanciones_admin() from public, anon;
grant execute on function public.sanciones_admin() to authenticated;
