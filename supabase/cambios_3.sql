-- =====================================================================
-- MecaBox — cambios 3: filtro de lenguaje inapropiado en la base de datos
-- (respaldo que no se puede saltar; la revisión con IA se hace en la página)
-- =====================================================================

create or replace function public.texto_inapropiado(t text) returns boolean
language sql immutable as $$
  select coalesce(
    translate(lower(t), 'áéíóúüñ', 'aeiouun') ~
    ('\m(' ||
      'pendej\w*|chinga\w*|chingad\w*|chingon\w*|verga\w*|vrg|culer[oa]s?|cabron\w*|mierd\w*|' ||
      'put[oa]s?|putiz\w*|ptm|hdp|ctm|alv|mamad\w*|mamon\w*|ojete\w*|pinche\w*|' ||
      'jot[oa]s?|maric\w*|estupid\w*|imbecil\w*|idiota\w*|zorra\w*|panoch\w*|' ||
      'porno\w*|xxx|nalgas?|coño|culo|culos|joder|gilipollas|malparid\w*|hijueput\w*|' ||
      'fuck\w*|shit\w*|bitch\w*|asshole\w*|dick|pussy|nigg\w*' ||
    ')\M'),
    false);
$$;

create or replace function public.revisar_lenguaje() returns trigger
language plpgsql as $$
declare v text;
begin
  if tg_table_name = 'publicaciones' then
    v := coalesce(new.titulo, '') || ' ' || coalesce(new.problema, '') || ' ' || coalesce(new.solucion, '');
  elsif tg_table_name = 'comentarios' then
    v := new.cuerpo;
  elsif tg_table_name = 'perfiles' then
    v := coalesce(new.nombre, '') || ' ' || coalesce(new.bio, '') || ' ' || coalesce(new.institucion, '') || ' ' || coalesce(new.carrera, '');
  elsif tg_table_name = 'temas_aportados' then
    v := new.tema;
  end if;
  if public.texto_inapropiado(v) then
    raise exception 'MECABOX_INAPROPIADO: El texto contiene lenguaje inapropiado. Revísalo y vuelve a intentarlo.';
  end if;
  return new;
end $$;

drop trigger if exists filtro_lenguaje on public.publicaciones;
create trigger filtro_lenguaje before insert or update on public.publicaciones for each row execute function public.revisar_lenguaje();
drop trigger if exists filtro_lenguaje on public.comentarios;
create trigger filtro_lenguaje before insert or update on public.comentarios for each row execute function public.revisar_lenguaje();
drop trigger if exists filtro_lenguaje on public.perfiles;
create trigger filtro_lenguaje before insert or update on public.perfiles for each row execute function public.revisar_lenguaje();
drop trigger if exists filtro_lenguaje on public.temas_aportados;
create trigger filtro_lenguaje before insert or update on public.temas_aportados for each row execute function public.revisar_lenguaje();

-- Prueba rápida (debe dar: false, true, false)
select public.texto_inapropiado('Mi computadora no detecta el Arduino') as normal,
       public.texto_inapropiado('qué pinche circuito') as grosero,
       public.texto_inapropiado('el disputador de la computación') as falso_positivo;
