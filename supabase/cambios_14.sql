-- =====================================================================
-- MecaBox — cambios 14: nombre de usuario (reglas tipo Reddit)
-- 3–20 caracteres: letras, números, _ y -. Único sin importar mayúsculas.
-- Se puede cambiar cada 14 días; el anterior queda apartado 14 días.
-- "nombre" pasa a ser opcional (nombre para mostrar en el perfil).
-- En foro, respuestas y notificaciones se muestra el usuario.
-- =====================================================================
alter table public.perfiles add column if not exists usuario text;
alter table public.perfiles add column if not exists usuario_cambiado_at timestamptz;
alter table public.perfiles alter column nombre drop not null;
alter table public.perfiles alter column nombre drop default;

create table if not exists public.usuarios_apartados (
  usuario text primary key,             -- en minúsculas
  hasta timestamptz not null
);
alter table public.usuarios_apartados enable row level security;
revoke all on public.usuarios_apartados from anon, authenticated;

create or replace function public.usuario_valido(p text) returns boolean
language sql immutable set search_path = public as $$
  select p ~ '^[A-Za-z0-9_-]{3,20}$' and not public.texto_inapropiado(replace(replace(p, '_', ' '), '-', ' '));
$$;

-- 'invalido' | 'ocupado' | 'disponible' (para avisar mientras se escribe)
create or replace function public.usuario_disponible(p text) returns text
language sql stable security definer set search_path = public as $$
  select case
    when not public.usuario_valido(p) then 'invalido'
    when exists (select 1 from perfiles where lower(usuario) = lower(p) and id is distinct from auth.uid()) then 'ocupado'
    when exists (select 1 from usuarios_apartados where usuario = lower(p) and hasta > now()) then 'ocupado'
    else 'disponible'
  end;
$$;
grant execute on function public.usuario_disponible(text) to anon, authenticated;

-- Genera uno libre a partir de un texto (nombre o correo)
create or replace function public.generar_usuario(base text) returns text
language plpgsql security definer set search_path = public as $$
declare b text; c text; n int := 0;
begin
  b := regexp_replace(translate(coalesce(base, ''), 'áéíóúüñÁÉÍÓÚÜÑ ', 'aeiouunAEIOUUN_'), '[^A-Za-z0-9_-]', '', 'g');
  b := left(b, 16);
  if length(b) < 3 or public.texto_inapropiado(b) then b := 'usuario'; end if;
  c := b;
  while exists (select 1 from perfiles where lower(usuario) = lower(c))
     or exists (select 1 from usuarios_apartados where usuario = lower(c) and hasta > now()) loop
    n := n + 1;
    c := left(b, 20 - length(n::text)) || n;
  end loop;
  return c;
end $$;
revoke all on function public.generar_usuario(text) from public, anon, authenticated;

-- Usuarios para las cuentas que ya existen
update public.perfiles set usuario = public.generar_usuario(coalesce(nombre, 'usuario')) where usuario is null;

alter table public.perfiles alter column usuario set not null;
create unique index if not exists perfiles_usuario_unico on public.perfiles (lower(usuario));
alter table public.perfiles add constraint perfiles_usuario_formato check (usuario ~ '^[A-Za-z0-9_-]{3,20}$');

-- El usuario solo cambia con cambiar_usuario (no editando la tabla directamente)
revoke update on public.perfiles from authenticated;
grant update (nombre, avatar_url, rol, institucion, carrera, semestre, bio) on public.perfiles to authenticated;

create or replace function public.cambiar_usuario(p_nuevo text) returns void
language plpgsql security definer set search_path = public as $$
declare v_actual text; v_fecha timestamptz;
begin
  if auth.uid() is null then raise exception 'Necesitas iniciar sesión'; end if;
  select usuario, usuario_cambiado_at into v_actual, v_fecha from perfiles where id = auth.uid();
  if v_actual = p_nuevo then return; end if;
  if v_fecha is not null and v_fecha > now() - interval '14 days' then
    raise exception 'MECABOX_USUARIO_ESPERA:%', to_char(v_fecha + interval '14 days', 'DD/MM/YYYY');
  end if;
  if public.usuario_disponible(p_nuevo) <> 'disponible' then
    raise exception 'MECABOX_USUARIO_OCUPADO';
  end if;
  -- Cambiar solo mayúsculas/minúsculas del propio usuario no aparta nada
  if lower(v_actual) <> lower(p_nuevo) then
    insert into usuarios_apartados (usuario, hasta) values (lower(v_actual), now() + interval '14 days')
    on conflict (usuario) do update set hasta = excluded.hasta;
  end if;
  update perfiles set usuario = p_nuevo, usuario_cambiado_at = now() where id = auth.uid();
end $$;
revoke all on function public.cambiar_usuario(text) from public, anon;
grant execute on function public.cambiar_usuario(text) to authenticated;

-- Al crear la cuenta: usa el usuario elegido si está libre; si no (o con Google), genera uno
create or replace function public.crear_perfil() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_pedido text := nullif(new.raw_user_meta_data->>'usuario', '');
begin
  insert into public.perfiles (id, nombre, usuario, avatar_url)
  values (
    new.id,
    coalesce(
      nullif(new.raw_user_meta_data->>'nombre', ''),
      nullif(new.raw_user_meta_data->>'full_name', ''),
      nullif(new.raw_user_meta_data->>'name', '')
    ),
    case when v_pedido is not null and public.usuario_disponible(v_pedido) = 'disponible' then v_pedido
         else public.generar_usuario(coalesce(v_pedido, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)))
    end,
    coalesce(new.raw_user_meta_data->>'avatar_url', new.raw_user_meta_data->>'picture')
  )
  on conflict (id) do nothing;
  return new;
end $$;
revoke execute on function public.crear_perfil() from public, anon, authenticated;

-- Filtro de lenguaje también para el usuario
create or replace function public.revisar_lenguaje() returns trigger
language plpgsql set search_path = public as $$
declare v text;
begin
  if tg_table_name = 'publicaciones' then
    v := coalesce(new.titulo, '') || ' ' || coalesce(new.problema, '') || ' ' || coalesce(new.solucion, '');
  elsif tg_table_name = 'comentarios' then
    v := new.cuerpo;
  elsif tg_table_name = 'perfiles' then
    v := coalesce(new.nombre, '') || ' ' || replace(replace(coalesce(new.usuario, ''), '_', ' '), '-', ' ') || ' ' || coalesce(new.bio, '') || ' ' || coalesce(new.institucion, '') || ' ' || coalesce(new.carrera, '');
  elsif tg_table_name = 'temas_aportados' then
    v := new.tema;
  end if;
  if public.texto_inapropiado(v) then
    raise exception 'MECABOX_INAPROPIADO: El texto contiene lenguaje inapropiado. Revísalo y vuelve a intentarlo.';
  end if;
  return new;
end $$;
revoke execute on function public.revisar_lenguaje() from public, anon, authenticated;

-- Lo que se ve en foro, respuestas y notificaciones: el usuario
create or replace view public.publicaciones_vista as
select p.id, p.titulo, p.problema, p.solucion, p.area, p.materia, p.resuelto, p.anonimo, p.fotos, p.fotos_solucion,
       p.razonamiento, p.votos, p.created_at,
       case when p.anonimo then null when p.autor_id is null then 'Usuario eliminado' else pf.usuario end as autor_nombre,
       case when p.anonimo then null else p.autor_id end as autor_id,
       case when p.anonimo then null else pf.avatar_url end as autor_avatar,
       (select count(*) from comentarios c where c.publicacion_id = p.id)::int as num_comentarios
from publicaciones p left join perfiles pf on pf.id = p.autor_id;

create or replace view public.comentarios_vista as
select c.id, c.publicacion_id, c.cuerpo, c.anonimo, c.es_solucion, c.fotos, c.created_at,
       case when c.anonimo then null when c.autor_id is null then 'Usuario eliminado' else pf.usuario end as autor_nombre,
       case when c.anonimo then null else c.autor_id end as autor_id,
       case when c.anonimo then null else pf.avatar_url end as autor_avatar,
       coalesce(c.autor_id = auth.uid(), false) as es_mio,
       c.votos
from comentarios c left join perfiles pf on pf.id = c.autor_id;

create or replace view public.notificaciones_vista as
select n.id, n.usuario_id, n.tipo, n.publicacion_id, n.leida, n.created_at, n.actor_id,
       pf.usuario as actor_nombre, pf.avatar_url as actor_avatar, p.titulo as publicacion_titulo
from notificaciones n
left join perfiles pf on pf.id = n.actor_id
left join publicaciones p on p.id = n.publicacion_id
where n.usuario_id = auth.uid();

-- Correos: saludar y nombrar con el usuario
create or replace function public.correo_por_notificacion() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_titulo text; v_actor text;
begin
  if new.tipo not in ('respuesta', 'solucion', 'seguidor', 'bienvenida') then return new; end if;
  select titulo into v_titulo from publicaciones where id = new.publicacion_id;
  select usuario into v_actor from perfiles where id = new.actor_id;
  perform encolar_correo(
    new.usuario_id, new.tipo,
    jsonb_build_object('titulo', v_titulo, 'actor', v_actor, 'publicacion_id', new.publicacion_id, 'actor_id', new.actor_id),
    new.tipo = 'bienvenida'
  );
  return new;
end $$;
revoke execute on function public.correo_por_notificacion() from public, anon, authenticated;

create or replace function public.encolar_correo(p_usuario uuid, p_tipo text, p_datos jsonb, p_forzar boolean default false)
returns void language plpgsql security definer set search_path = public, auth, extensions as $$
declare v_email text; v_nombre text; v_avisos boolean; v_token uuid; v_id uuid;
begin
  select email into v_email from auth.users where id = p_usuario;
  if v_email is null then return; end if;
  select coalesce(usuario, nombre) into v_nombre from perfiles where id = p_usuario;
  insert into preferencias_correo (usuario_id) values (p_usuario) on conflict do nothing;
  select avisos, token into v_avisos, v_token from preferencias_correo where usuario_id = p_usuario;
  if coalesce(v_avisos, true) = false and not p_forzar then return; end if;
  delete from correos_pendientes where created_at < now() - interval '1 day';
  insert into correos_pendientes (para, tipo, datos)
  values (v_email, p_tipo, p_datos || jsonb_build_object('nombre', v_nombre, 'token', v_token))
  returning id into v_id;
  perform net.http_post(
    url := 'https://mecabox-lab.vercel.app/api/correo',
    body := jsonb_build_object('id', v_id),
    headers := '{"Content-Type": "application/json"}'::jsonb
  );
exception when others then
  null;
end $$;
revoke all on function public.encolar_correo(uuid, text, jsonb, boolean) from public, anon, authenticated;
