-- =====================================================================
-- MecaBox — cambios 16: caja de sugerencias y reportes de la página
-- =====================================================================
create table if not exists public.sugerencias (
  id bigint generated always as identity primary key,
  usuario_id uuid references public.perfiles(id) on delete set null,
  tipo text not null check (tipo in ('sugerencia', 'error', 'otro')),
  mensaje text not null check (char_length(mensaje) between 5 and 2000),
  correo text check (char_length(correo) <= 200),
  pagina text check (char_length(pagina) <= 200),
  foto text,
  estado text not null default 'nueva' check (estado in ('nueva', 'leida', 'resuelta')),
  created_at timestamptz not null default now()
);
alter table public.sugerencias enable row level security;
create policy "enviar sugerencia" on public.sugerencias for insert to anon, authenticated with check (true);
create policy "admin ve sugerencias" on public.sugerencias for select to authenticated using (public.es_admin());
revoke all on public.sugerencias from anon, authenticated;
grant insert (tipo, mensaje, correo, pagina, foto) on public.sugerencias to anon, authenticated;

create or replace function public.al_sugerir() returns trigger
language plpgsql security definer set search_path = public as $$
declare a uuid;
begin
  if tg_op = 'INSERT' and tg_when = 'BEFORE' then
    new.usuario_id := auth.uid();
    if new.foto is not null and new.foto not like 'https://xkxacxxxatuvmqgepygg.supabase.co/storage/%' then new.foto := null; end if;
    -- freno simple contra abuso: máximo 5 por hora por cuenta
    if auth.uid() is not null and (select count(*) from sugerencias where usuario_id = auth.uid() and created_at > now() - interval '1 hour') >= 5 then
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
create trigger antes_de_sugerir before insert on public.sugerencias for each row execute function public.al_sugerir();
create trigger despues_de_sugerir after insert on public.sugerencias for each row execute function public.al_sugerir();

create or replace function public.sugerencias_admin()
returns table (id bigint, tipo text, mensaje text, correo text, pagina text, foto text, estado text, created_at timestamptz, usuario text, usuario_id uuid)
language plpgsql stable security definer set search_path = public as $$
begin
  if not es_admin() then raise exception 'Solo administradores'; end if;
  return query select s.id, s.tipo, s.mensaje, s.correo, s.pagina, s.foto, s.estado, s.created_at, p.usuario, s.usuario_id
  from sugerencias s left join perfiles p on p.id = s.usuario_id
  order by (s.estado = 'resuelta'), s.created_at desc limit 200;
end $$;
revoke all on function public.sugerencias_admin() from public, anon;
grant execute on function public.sugerencias_admin() to authenticated;

create or replace function public.marcar_sugerencia(p_id bigint, p_estado text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not es_admin() then raise exception 'Solo administradores'; end if;
  update sugerencias set estado = p_estado where id = p_id;
end $$;
revoke all on function public.marcar_sugerencia(bigint, text) from public, anon;
grant execute on function public.marcar_sugerencia(bigint, text) to authenticated;
