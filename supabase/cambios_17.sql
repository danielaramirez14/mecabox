-- =====================================================================
-- MecaBox — cambios 17: sugerencias con límite de 5 cada 8 horas
-- (por cuenta y también por conexión, para quien no inicia sesión)
-- y filtro de lenguaje inapropiado.
-- =====================================================================
alter table public.sugerencias add column if not exists origen text; -- huella (md5) de la IP, no la IP

create or replace function public.al_sugerir() returns trigger
language plpgsql security definer set search_path = public, extensions as $$
declare a uuid; v_ip text;
begin
  if tg_op = 'INSERT' and tg_when = 'BEFORE' then
    new.usuario_id := auth.uid();
    v_ip := split_part(coalesce(current_setting('request.headers', true)::json->>'x-forwarded-for', ''), ',', 1);
    new.origen := case when v_ip <> '' then md5(v_ip) end;
    if new.foto is not null and new.foto not like 'https://xkxacxxxatuvmqgepygg.supabase.co/storage/%' then new.foto := null; end if;
    if public.texto_inapropiado(new.mensaje) then
      raise exception 'MECABOX_INAPROPIADO: El texto contiene lenguaje inapropiado. Revísalo y vuelve a intentarlo.';
    end if;
    if (select count(*) from sugerencias
        where created_at > now() - interval '8 hours'
          and ((new.usuario_id is not null and usuario_id = new.usuario_id) or (new.origen is not null and origen = new.origen))) >= 5 then
      raise exception 'MECABOX_LIMITE';
    end if;
    return new;
  end if;
  for a in select usuario_id from administradores loop
    perform encolar_correo(a, 'sugerencia_nueva', jsonb_build_object('tipo_sugerencia', new.tipo, 'mensaje', left(new.mensaje, 400)), true);
  end loop;
  return new;
end $$;
revoke execute on function public.al_sugerir() from public, anon, authenticated;
