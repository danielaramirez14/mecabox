-- =====================================================================
-- MecaBox — cambios 13: ajustes del Asesor de seguridad de Supabase
-- =====================================================================

-- 1) Fotos: ya no se puede LISTAR todo el bucket (ver los nombres de todas las
--    fotos y carpetas). Las fotos se siguen viendo por su enlace público, que es
--    lo único que usa la página.
drop policy if exists "ver fotos" on storage.objects;

-- 2) Funciones del filtro de lenguaje con search_path fijo
alter function public.texto_inapropiado(text) set search_path = public;
alter function public.revisar_lenguaje() set search_path = public;

-- 3) Funciones internas (triggers) que nadie debe poder llamar desde la API
revoke execute on function
  public.contar_votos(), public.contar_votos_comentario(),
  public.correo_avisos_activados(), public.correo_por_notificacion(),
  public.crear_perfil(), public.notificar_bienvenida(), public.notificar_respuesta(),
  public.notificar_seguidor(), public.notificar_solucion(),
  public.notificar_voto_publicacion(), public.notificar_voto_respuesta(),
  public.quitar_notificacion(), public.revisar_lenguaje()
from public, anon, authenticated;
