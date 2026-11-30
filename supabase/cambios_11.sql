-- =====================================================================
-- MecaBox — cambios 11: correo de confirmación al (re)activar los avisos
-- =====================================================================
create or replace function public.correo_avisos_activados() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.avisos and not old.avisos then
    perform encolar_correo(new.usuario_id, 'avisos_activados', '{}'::jsonb, true);
  end if;
  return new;
end $$;
create trigger al_activar_avisos after update of avisos on public.preferencias_correo
  for each row execute function public.correo_avisos_activados();
