-- =====================================================================
-- MecaBox — cambios 8: notificación de bienvenida al crear la cuenta
-- =====================================================================
create or replace function public.notificar_bienvenida() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into notificaciones (usuario_id, tipo) values (new.id, 'bienvenida');
  return new;
end $$;
create trigger al_crear_perfil_bienvenida after insert on public.perfiles
  for each row execute function public.notificar_bienvenida();
