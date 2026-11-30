-- =====================================================================
-- MecaBox — cambios 18: el usuario apartado solo lo puede recuperar su dueño
-- =====================================================================
alter table public.usuarios_apartados add column if not exists dueno uuid references public.perfiles(id) on delete cascade;

create or replace function public.usuario_disponible(p text) returns text
language sql stable security definer set search_path = public as $$
  select case
    when not public.usuario_valido(p) then 'invalido'
    when exists (select 1 from perfiles where lower(usuario) = lower(p) and id is distinct from auth.uid()) then 'ocupado'
    when exists (select 1 from usuarios_apartados where usuario = lower(p) and hasta > now() and dueno is distinct from auth.uid()) then 'ocupado'
    else 'disponible'
  end;
$$;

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
  if lower(v_actual) <> lower(p_nuevo) then
    insert into usuarios_apartados (usuario, hasta, dueno) values (lower(v_actual), now() + interval '14 days', auth.uid())
    on conflict (usuario) do update set hasta = excluded.hasta, dueno = excluded.dueno;
  end if;
  delete from usuarios_apartados where usuario = lower(p_nuevo) and dueno = auth.uid();
  update perfiles set usuario = p_nuevo, usuario_cambiado_at = now() where id = auth.uid();
end $$;
revoke all on function public.cambiar_usuario(text) from public, anon;
grant execute on function public.cambiar_usuario(text) to authenticated;
