-- =====================================================================
-- MecaBox — cambios 12: al fallar el inicio de sesión, saber si el correo
-- no está registrado ('no'), si la cuenta es solo de Google ('google')
-- o si existe con contraseña ('si'). Solo regresa eso, nunca datos.
-- =====================================================================
create or replace function public.estado_correo(p_correo text) returns text
language sql security definer set search_path = auth, public as $$
  select case
    when u.id is null then 'no'
    when u.encrypted_password is null or u.encrypted_password = '' then 'google'
    else 'si'
  end
  from (select 1) x
  left join auth.users u on lower(u.email) = lower(trim(p_correo));
$$;
grant execute on function public.estado_correo(text) to anon, authenticated;
