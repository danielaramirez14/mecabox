-- =====================================================================
-- MecaBox — cambios 10: correos (bienvenida, avisos, cuenta eliminada)
-- Flujo: un trigger guarda el correo en "correos_pendientes" y avisa a
-- /api/correo con su id (pg_net). La ruta lo "toma" (lo borra) y lo envía
-- por Gmail. El id es un UUID imposible de adivinar: no hace falta secreto.
-- =====================================================================
create extension if not exists pg_net with schema extensions;

-- Preferencias de cada quien (tabla aparte: perfiles es pública y el token no debe verse)
create table if not exists public.preferencias_correo (
  usuario_id uuid primary key references public.perfiles(id) on delete cascade,
  avisos boolean not null default true,
  token uuid not null default gen_random_uuid() unique
);
alter table public.preferencias_correo enable row level security;
drop policy if exists "ver mis preferencias" on public.preferencias_correo;
create policy "ver mis preferencias" on public.preferencias_correo for select to authenticated using (auth.uid() = usuario_id);
drop policy if exists "crear mis preferencias" on public.preferencias_correo;
create policy "crear mis preferencias" on public.preferencias_correo for insert to authenticated with check (auth.uid() = usuario_id);
drop policy if exists "cambiar mis preferencias" on public.preferencias_correo;
create policy "cambiar mis preferencias" on public.preferencias_correo for update to authenticated using (auth.uid() = usuario_id);
revoke all on public.preferencias_correo from anon;
revoke update on public.preferencias_correo from authenticated;
grant update (avisos) on public.preferencias_correo to authenticated;

-- Cola interna: nadie la lee desde la API
create table if not exists public.correos_pendientes (
  id uuid primary key default gen_random_uuid(),
  para text not null,
  tipo text not null,
  datos jsonb not null default '{}',
  created_at timestamptz not null default now()
);
alter table public.correos_pendientes enable row level security;
revoke all on public.correos_pendientes from anon, authenticated;

create or replace function public.encolar_correo(p_usuario uuid, p_tipo text, p_datos jsonb, p_forzar boolean default false)
returns void language plpgsql security definer set search_path = public, auth, extensions as $$
declare v_email text; v_nombre text; v_avisos boolean; v_token uuid; v_id uuid;
begin
  select email into v_email from auth.users where id = p_usuario;
  if v_email is null then return; end if;
  select nombre into v_nombre from perfiles where id = p_usuario;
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
  null; -- un correo que falla nunca debe impedir la acción principal
end $$;
revoke all on function public.encolar_correo(uuid, text, jsonb, boolean) from public, anon, authenticated;

-- Cada notificación importante también llega por correo (los "me sirvió" no, para no saturar)
create or replace function public.correo_por_notificacion() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_titulo text; v_actor text;
begin
  if new.tipo not in ('respuesta', 'solucion', 'seguidor', 'bienvenida') then return new; end if;
  select titulo into v_titulo from publicaciones where id = new.publicacion_id;
  select nombre into v_actor from perfiles where id = new.actor_id;
  perform encolar_correo(
    new.usuario_id, new.tipo,
    jsonb_build_object('titulo', v_titulo, 'actor', v_actor, 'publicacion_id', new.publicacion_id, 'actor_id', new.actor_id),
    new.tipo = 'bienvenida'
  );
  return new;
end $$;
drop trigger if exists al_notificar_correo on public.notificaciones;
create trigger al_notificar_correo after insert on public.notificaciones
  for each row execute function public.correo_por_notificacion();

-- Eliminar cuenta: primero se encola la confirmación, luego se borra
create or replace function public.eliminar_mi_cuenta() returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then
    raise exception 'Necesitas iniciar sesión';
  end if;
  perform encolar_correo(auth.uid(), 'cuenta_eliminada', '{}'::jsonb, true);
  delete from auth.users where id = auth.uid();
end $$;
revoke all on function public.eliminar_mi_cuenta() from public, anon;
grant execute on function public.eliminar_mi_cuenta() to authenticated;

-- La ruta /api/correo toma el correo (una sola vez, máximo 15 min después)
create or replace function public.tomar_correo(p_id uuid)
returns table (para text, tipo text, datos jsonb)
language sql security definer set search_path = public as $$
  delete from correos_pendientes c
  where c.id = p_id and c.created_at > now() - interval '15 minutes'
  returning c.para, c.tipo, c.datos;
$$;
grant execute on function public.tomar_correo(uuid) to anon, authenticated;

-- Enlace "dejar de recibir avisos" (funciona sin iniciar sesión)
create or replace function public.dar_de_baja(p_token uuid) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  update preferencias_correo set avisos = false where token = p_token;
  return found;
end $$;
grant execute on function public.dar_de_baja(uuid) to anon, authenticated;
