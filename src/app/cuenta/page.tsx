"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Camera, Eye, EyeOff, Loader2, LogOut, UserPlus } from "lucide-react";
import { supabase, subirImagenes, revisarContenido, mensajeError, type Perfil, type Publicacion } from "@/lib/supabase";
import { useSesion } from "@/components/useSesion";
import { Avatar } from "@/components/Avatar";
import { TarjetaPublicacion, fecha } from "@/components/TarjetaPublicacion";
import { BarraClave, fuerzaClave, NIVEL_MINIMO } from "@/components/FuerzaClave";
import { CampoUsuario, type EstadoUsuario } from "@/components/CampoUsuario";

interface Progreso {
  id: number;
  materia: string;
  tema: string;
  modo: string;
  puntaje: number | null;
  created_at: string;
}

export default function Cuenta() {
  const { usuario, perfil, cargando } = useSesion();
  if (cargando) return null;
  return usuario ? <MiCuenta id={usuario.id} correo={usuario.email ?? ""} perfil={perfil} /> : <Acceso />;
}

/* ------------------------------------------------------------------ entrar / registrarse */

function Acceso() {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const [modo, setModo] = useState<"entrar" | "registro" | "recuperar">("entrar");
  const [correo, setCorreo] = useState("");
  const [clave, setClave] = useState("");
  const [verClave, setVerClave] = useState(false);
  const [nombre, setNombre] = useState("");
  const [usuarioNuevo, setUsuarioNuevo] = useState("");
  const [estadoUsuario, setEstadoUsuario] = useState<EstadoUsuario>("");
  const [cargando, setCargando] = useState(false);
  const [msg, setMsg] = useState<{ tipo: "error" | "ok"; texto: string; crear?: boolean } | null>(null);

  /** Pide al navegador guardar la contraseña (Chrome/Edge/Android) para autorrellenar después. */
  async function guardarEnNavegador() {
    try {
      const PC = (window as unknown as { PasswordCredential?: new (f: HTMLFormElement) => Credential }).PasswordCredential;
      if (PC && formRef.current) await navigator.credentials.store(new PC(formRef.current));
    } catch {
      /* el navegador no lo soporta: no pasa nada */
    }
  }

  async function entrarConGoogle() {
    setCargando(true);
    const v = new URLSearchParams(window.location.search).get("volver");
    const destino = v && v.startsWith("/") ? v : "/";
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}${destino}` },
    });
    if (error) {
      setCargando(false);
      setMsg({ tipo: "error", texto: error.message });
    }
  }

  function volver() {
    const v = new URLSearchParams(window.location.search).get("volver");
    router.push(v && v.startsWith("/") ? v : "/");
  }

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setCargando(true);
    setMsg(null);
    if (modo === "recuperar") {
      const { error } = await supabase.auth.resetPasswordForEmail(correo, { redirectTo: `${window.location.origin}/cuenta/nueva-clave` });
      setCargando(false);
      if (error) return setMsg({ tipo: "error", texto: error.message });
      return setMsg({ tipo: "ok", texto: "Si hay una cuenta con ese correo, te enviamos un enlace para crear una contraseña nueva. Revisa también la carpeta de spam." });
    }
    if (modo === "entrar") {
      const { error } = await supabase.auth.signInWithPassword({ email: correo, password: clave });
      setCargando(false);
      if (error) {
        if (error.message !== "Invalid login credentials") return setMsg({ tipo: "error", texto: error.message });
        const { data: estado } = await supabase.rpc("estado_correo", { p_correo: correo });
        if (estado === "no") return setMsg({ tipo: "error", texto: "Todavía no hay una cuenta con este correo.", crear: true });
        if (estado === "google")
          return setMsg({ tipo: "error", texto: "Esta cuenta se creó con Google. Usa «Continuar con Google» o crea una contraseña con «¿Olvidaste tu contraseña?»." });
        return setMsg({ tipo: "error", texto: "La contraseña es incorrecta." });
      }
      await guardarEnNavegador();
      volver();
    } else {
      if (estadoUsuario !== "disponible") {
        setCargando(false);
        return setMsg({ tipo: "error", texto: "Elige un nombre de usuario disponible." });
      }
      if (fuerzaClave(clave).nivel < NIVEL_MINIMO) {
        setCargando(false);
        return setMsg({ tipo: "error", texto: "Elige una contraseña de seguridad media o fuerte." });
      }
      const { data, error } = await supabase.auth.signUp({ email: correo, password: clave, options: { data: { usuario: usuarioNuevo, nombre: nombre.trim() } } });
      setCargando(false);
      if (error) return setMsg({ tipo: "error", texto: error.message });
      if (data.session) {
        await guardarEnNavegador();
        volver();
      } else setMsg({ tipo: "ok", texto: "Cuenta creada. Revisa tu correo para confirmarla y luego entra." });
    }
  }

  return (
    <div className="mx-auto max-w-md px-4 py-14">
      <h1 className="text-2xl font-semibold tracking-tight">{modo === "entrar" ? "Iniciar sesión" : modo === "registro" ? "Crear cuenta" : "Recuperar contraseña"}</h1>
      {modo === "recuperar" ? (
        <form onSubmit={enviar} className="tarjeta mt-6 space-y-3 p-5">
          <p className="text-sm text-tinta-suave">Escribe el correo de tu cuenta y te enviaremos un enlace para crear una contraseña nueva.</p>
          <label className="block text-sm">
            <span className="mb-1 block text-tinta-suave">Correo</span>
            <input type="email" value={correo} onChange={(e) => setCorreo(e.target.value)} className="campo" required autoComplete="username" />
          </label>
          {msg && <p className={`rounded-lg p-3 text-sm ${msg.tipo === "error" ? "bg-error-suave text-error" : "bg-exito-suave text-exito"}`}>{msg.texto}</p>}
          <button type="submit" className="btn-primario w-full" disabled={cargando}>
            {cargando && <Loader2 className="h-4 w-4 animate-spin" />}
            Enviar enlace
          </button>
          <button type="button" onClick={() => { setModo("entrar"); setMsg(null); }} className="w-full text-sm text-acento-fuerte hover:underline">
            Volver a iniciar sesión
          </button>
        </form>
      ) : (
      <>
      <p className="mt-1 text-sm text-tinta-suave">
        Sin cuenta puedes buscar, leer y preguntar. Con cuenta puedes publicar (también de forma anónima), responder y guardar tu progreso.
      </p>
      <div className="mt-6 grid grid-cols-2 rounded-lg border border-borde bg-superficie-2 p-1 text-sm">
        {(["entrar", "registro"] as const).map((m) => (
          <button key={m} onClick={() => setModo(m)} className={`rounded-md py-1.5 ${modo === m ? "bg-superficie font-medium shadow-sm" : "text-tinta-suave"}`}>
            {m === "entrar" ? "Iniciar sesión" : "Crear cuenta"}
          </button>
        ))}
      </div>
      <button type="button" onClick={entrarConGoogle} disabled={cargando} className="btn-secundario mt-4 w-full py-2.5">
        <LogoGoogle /> Continuar con Google
      </button>
      <div className="my-4 flex items-center gap-3 text-xs text-tinta-suave">
        <span className="h-px flex-1 bg-borde" /> o con tu correo <span className="h-px flex-1 bg-borde" />
      </div>
      <form ref={formRef} onSubmit={enviar} method="post" action="#" className="tarjeta space-y-3 p-5">
        {modo === "registro" && (
          <>
            <label className="block text-sm">
              <span className="mb-1 block text-tinta-suave">Nombre de usuario</span>
              <CampoUsuario valor={usuarioNuevo} onCambio={setUsuarioNuevo} onEstado={setEstadoUsuario} />
              <span className="mt-0.5 block text-xs text-tinta-suave">Es el que se verá en tus publicaciones y respuestas.</span>
            </label>
            <label className="block text-sm">
              <span className="mb-1 block text-tinta-suave">Nombre (opcional)</span>
              <input name="name" value={nombre} onChange={(e) => setNombre(e.target.value)} className="campo" maxLength={40} autoComplete="name" placeholder="Solo se muestra en tu perfil" />
            </label>
          </>
        )}
        <label className="block text-sm">
          <span className="mb-1 block text-tinta-suave">Correo</span>
          <input id="email" name="email" type="email" value={correo} onChange={(e) => setCorreo(e.target.value)} className="campo" required autoComplete="username" />
        </label>
        <label className="block text-sm">
          <span className="mb-1 block text-tinta-suave">Contraseña</span>
          <span className="relative block">
            <input
              id="password"
              name="password"
              type={verClave ? "text" : "password"}
              value={clave}
              onChange={(e) => setClave(e.target.value)}
              className="campo pr-10"
              required
              minLength={6}
              autoComplete={modo === "entrar" ? "current-password" : "new-password"}
            />
            <button
              type="button"
              onClick={() => setVerClave(!verClave)}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-tinta-suave hover:text-tinta"
              aria-label={verClave ? "Ocultar contraseña" : "Mostrar contraseña"}
              title={verClave ? "Ocultar contraseña" : "Mostrar contraseña"}
            >
              {verClave ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </span>
          {modo === "registro" && <BarraClave clave={clave} />}
        </label>
        {msg && (
          <div className={`rounded-lg p-3 text-sm ${msg.tipo === "error" ? "bg-error-suave text-error" : "bg-exito-suave text-exito"}`}>
            {msg.texto}
          </div>
        )}
        {msg?.crear && (
          <button
            type="button"
            onClick={() => { setModo("registro"); setClave(""); setMsg(null); }}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-acento bg-acento-suave px-3 py-2.5 text-sm font-semibold text-acento-fuerte transition-colors hover:bg-[#fbe6cc]"
          >
            <UserPlus className="h-4 w-4" />
            Crear una cuenta con este correo
            <ArrowRight className="h-4 w-4" />
          </button>
        )}
        <button type="submit" className="btn-primario w-full" disabled={cargando}>
          {cargando && <Loader2 className="h-4 w-4 animate-spin" />}
          {modo === "entrar" ? "Iniciar sesión" : "Crear cuenta"}
        </button>
        {modo === "entrar" && (
          <button type="button" onClick={() => { setModo("recuperar"); setMsg(null); }} className="w-full text-sm text-acento-fuerte hover:underline">
            ¿Olvidaste tu contraseña?
          </button>
        )}
      </form>
      </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ mi cuenta */

const ROLES = ["Estudiante", "Docente", "Egresado/a", "Profesional", "Aficionado/a", "Otro"];

function MiCuenta({ id, correo, perfil }: { id: string; correo: string; perfil: Perfil | null }) {
  const router = useRouter();
  const [progreso, setProgreso] = useState<Progreso[]>([]);
  const [mias, setMias] = useState<Publicacion[]>([]);

  useEffect(() => {
    supabase.from("progreso").select("*").order("created_at", { ascending: false }).limit(30).then(({ data }) => setProgreso((data as Progreso[]) ?? []));
    supabase.rpc("mis_publicaciones").then(({ data }) => setMias((data as Publicacion[]) ?? []));
  }, [id]);

  const examenes = progreso.filter((p) => p.modo === "examen" && p.puntaje !== null);
  const promedio = examenes.length ? Math.round(examenes.reduce((s, p) => s + Number(p.puntaje), 0) / examenes.length) : null;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Mi cuenta</h1>
          <p className="text-sm text-tinta-suave">{correo} · <Link href={`/perfil/${id}`} className="text-acento-fuerte hover:underline">Ver mi perfil público</Link> · <button onClick={() => window.dispatchEvent(new Event("mecabox:recorrido"))} className="text-acento-fuerte hover:underline">Ver recorrido</button><EnlaceAdmin /></p>
        </div>
        <button
          onClick={async () => {
            await supabase.auth.signOut();
            router.push("/");
          }}
          className="btn-secundario"
        >
          <LogOut className="h-4 w-4" /> Salir
        </button>
      </div>

      {perfil && <CambiarUsuario perfil={perfil} />}
      {perfil && <EditarPerfil perfil={perfil} />}
      <AvisosCorreo id={id} />

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <section>
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="font-semibold">Mi progreso en MecaStudy</h2>
            {promedio !== null && <span className="text-sm text-tinta-suave">Promedio en simulacros: <strong className="text-tinta">{promedio}</strong></span>}
          </div>
          {progreso.length === 0 ? (
            <p className="tarjeta p-4 text-sm text-tinta-suave">
              Aún no hay actividad. <Link href="/estudio" className="text-acento-fuerte hover:underline">Empieza a estudiar</Link>
            </p>
          ) : (
            <ul className="tarjeta divide-y divide-borde">
              {progreso.map((p) => (
                <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                  <span>
                    <span className="block font-medium">{p.tema}</span>
                    <span className="text-xs text-tinta-suave">{p.materia} · {MODOS[p.modo] ?? p.modo} · {fecha(p.created_at)}</span>
                  </span>
                  {p.puntaje !== null && <span className="font-mono text-sm">{Math.round(Number(p.puntaje))}</span>}
                </li>
              ))}
            </ul>
          )}
        </section>
        <section>
          <h2 id="mis-publicaciones" className="mb-1 scroll-mt-20 font-semibold">Mis publicaciones</h2>
          <p className="mb-3 text-xs text-tinta-suave">Incluye las anónimas; solo tú las ves aquí.</p>
          <div className="space-y-2">
            {mias.length === 0 ? (
              <p className="tarjeta p-4 text-sm text-tinta-suave">Todavía no has publicado.</p>
            ) : (
              mias.map((p) => <TarjetaPublicacion key={p.id} p={p} compacta mostrarAnonima />)
            )}
          </div>
        </section>
      </div>

      <EliminarCuenta publicaciones={mias.length} />
    </div>
  );
}

/** Cambiar el nombre de usuario (una vez cada 14 días). */
function CambiarUsuario({ perfil }: { perfil: Perfil }) {
  const [abierto, setAbierto] = useState(false);
  const [valor, setValor] = useState(perfil.usuario);
  const [estado, setEstado] = useState<EstadoUsuario>("");
  const [msg, setMsg] = useState<{ tipo: "error" | "ok"; texto: string } | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [siguiente, setSiguiente] = useState("");
  const proximo = perfil.usuario_cambiado_at ? new Date(new Date(perfil.usuario_cambiado_at).getTime() + 14 * 864e5) : null;
  // eslint-disable-next-line react-hooks/purity
  const bloqueado = proximo !== null && proximo.getTime() > Date.now();

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    if (estado !== "disponible") return;
    if (!confirm(`¿Cambiar tu usuario a "${valor}"? No podrás volver a cambiarlo durante 2 semanas.`)) return;
    setGuardando(true);
    setMsg(null);
    const { error } = await supabase.rpc("cambiar_usuario", { p_nuevo: valor });
    setGuardando(false);
    if (error) return setMsg({ tipo: "error", texto: mensajeError(error) });
    setMsg({ tipo: "ok", texto: "Listo, tu usuario se actualizó." });
    setAbierto(false);
    window.dispatchEvent(new Event("mecabox:perfil"));
  }

  return (
    <section className="tarjeta mt-6 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold">Nombre de usuario</h2>
          <p className="text-sm">{perfil.usuario}</p>
          <p className="text-xs text-tinta-suave">
            {bloqueado
              ? `Podrás cambiarlo de nuevo el ${proximo!.toLocaleDateString("es-MX")}.`
              : "Se muestra en tus publicaciones y respuestas. Puedes cambiarlo una vez cada 2 semanas."}
          </p>
        </div>
        {!abierto && !bloqueado && (
          <button
            type="button"
            onClick={() => {
              setSiguiente(new Date(Date.now() + 14 * 864e5).toLocaleDateString("es-MX", { day: "numeric", month: "long" }));
              setAbierto(true);
            }}
            className="btn-secundario"
          >
            Cambiar usuario
          </button>
        )}
      </div>
      {abierto && (
        <form onSubmit={guardar} className="mt-3 space-y-2 text-sm">
          <CampoUsuario valor={valor} onCambio={setValor} onEstado={setEstado} actual={perfil.usuario} />
          <div className="flex gap-2">
            <button type="submit" className="btn-primario" disabled={guardando || estado !== "disponible"}>
              {guardando && <Loader2 className="h-4 w-4 animate-spin" />}
              Guardar
            </button>
            <button type="button" onClick={() => { setAbierto(false); setValor(perfil.usuario); setMsg(null); }} className="btn-texto">Cancelar</button>
          </div>
          <div className="rounded-lg border border-aviso/30 bg-aviso-suave p-3 text-sm">
            <strong>Solo puedes cambiar tu usuario una vez cada 2 semanas.</strong> Si lo cambias hoy, podrás volver a cambiarlo a partir del{" "}
            {siguiente}. Tu usuario anterior quedará apartado esas 2 semanas: nadie más podrá tomarlo, pero tú sí podrás recuperarlo cuando vuelvas a poder cambiar.
          </div>
        </form>
      )}
      {msg && <p className={`mt-2 text-sm ${msg.tipo === "error" ? "text-error" : "text-exito"}`}>{msg.texto}</p>}
    </section>
  );
}

/** Interruptor para recibir (o no) los avisos de la campanita también por correo. */
function AvisosCorreo({ id }: { id: string }) {
  const [avisos, setAvisos] = useState<boolean | null>(null);
  const [existe, setExiste] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    supabase
      .from("preferencias_correo")
      .select("avisos")
      .eq("usuario_id", id)
      .maybeSingle()
      .then(({ data }) => {
        setExiste(!!data);
        setAvisos(data ? data.avisos : true);
      });
  }, [id]);

  async function cambiar() {
    if (avisos === null) return;
    const nuevo = !avisos;
    setAvisos(nuevo);
    setError("");
    const { error } = existe
      ? await supabase.from("preferencias_correo").update({ avisos: nuevo }).eq("usuario_id", id)
      : await supabase.from("preferencias_correo").insert({ usuario_id: id, avisos: nuevo });
    if (error) {
      setAvisos(!nuevo);
      setError("No se pudo guardar. Intenta de nuevo.");
    } else setExiste(true);
  }

  return (
    <section className="tarjeta mt-6 flex items-center justify-between gap-4 p-4">
      <div>
        <h2 className="text-sm font-semibold">Avisos por correo</h2>
        <p className="text-sm text-tinta-suave">Recibe un correo cuando respondan tus publicaciones, marquen tu respuesta como solución o alguien te siga.</p>
        {error && <p className="mt-1 text-sm text-error">{error}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={!!avisos}
        aria-label="Avisos por correo"
        onClick={cambiar}
        disabled={avisos === null}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${avisos ? "bg-acento-boton" : "bg-borde"}`}
      >
        <span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${avisos ? "left-[22px]" : "left-0.5"}`} />
      </button>
    </section>
  );
}

function EliminarCuenta({ publicaciones }: { publicaciones: number }) {
  const router = useRouter();
  const [abierto, setAbierto] = useState(false);
  const [entiendo, setEntiendo] = useState(false);
  const [borrando, setBorrando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function eliminar() {
    setBorrando(true);
    setError(null);
    const { error } = await supabase.rpc("eliminar_mi_cuenta");
    if (error) {
      setError(error.message);
      setBorrando(false);
      return;
    }
    await supabase.auth.signOut();
    router.push("/?cuenta=eliminada");
  }

  return (
    <section className="mt-12 border-t border-borde pt-6">
      <h2 className="font-semibold">Eliminar cuenta</h2>
      <p className="mt-1 text-sm text-tinta-suave">
        Se borran tu perfil, tu foto, tus seguidores, tus notificaciones y tu progreso de estudio. Esta acción no se puede deshacer.
      </p>
      {!abierto ? (
        <button onClick={() => setAbierto(true)} className="btn-secundario mt-3 text-error hover:bg-error-suave">
          Eliminar mi cuenta
        </button>
      ) : (
        <div className="tarjeta mt-4 space-y-4 border-error/30 p-5">
          <div className="rounded-lg border border-aviso/30 bg-aviso-suave p-4 text-sm">
            <p className="font-medium text-aviso">Antes de continuar, revisa tus publicaciones</p>
            <p className="mt-1">
              Tus publicaciones y respuestas <strong>no se borrarán</strong>: se quedarán en el foro como “Usuario eliminado” para que sigan ayudando a
              otras personas. Si hay alguna que prefieras no dejar, bórrala antes desde{" "}
              <a href="#mis-publicaciones" className="font-medium text-acento-fuerte underline">Mis publicaciones</a>
              {publicaciones > 0 ? ` (tienes ${publicaciones})` : ""}.
            </p>
          </div>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" checked={entiendo} onChange={(e) => setEntiendo(e.target.checked)} className="mt-0.5 accent-[var(--acento)]" />
            Entiendo que mi cuenta se eliminará de forma permanente.
          </label>
          {error && <p className="rounded-lg bg-error-suave p-3 text-sm text-error">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <button
              onClick={eliminar}
              disabled={!entiendo || borrando}
              className="btn-primario bg-error hover:bg-error/90"
            >
              {borrando && <Loader2 className="h-4 w-4 animate-spin" />} Eliminar mi cuenta definitivamente
            </button>
            <button onClick={() => { setAbierto(false); setEntiendo(false); }} className="btn-secundario">
              Cancelar
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

function EditarPerfil({ perfil }: { perfil: Perfil }) {
  const [f, setF] = useState({
    nombre: perfil.nombre ?? "",
    rol: perfil.rol ?? "",
    institucion: perfil.institucion ?? "",
    carrera: perfil.carrera ?? "",
    semestre: perfil.semestre ? String(perfil.semestre) : "",
    bio: perfil.bio ?? "",
  });
  const [avatar, setAvatar] = useState(perfil.avatar_url);
  const [subiendo, setSubiendo] = useState(false);
  const [estado, setEstado] = useState<"" | "guardando" | "guardado" | string>("");
  const archivoRef = useRef<HTMLInputElement>(null);
  const cambiar = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setF({ ...f, [k]: e.target.value });

  async function cambiarFoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setSubiendo(true);
    try {
      const blob = await recortarCuadrado(file, 320);
      const data = await new Promise<string>((ok) => {
        const fr = new FileReader();
        fr.onload = () => ok(String(fr.result).split(",")[1]);
        fr.readAsDataURL(blob);
      });
      const motivo = await revisarContenido("Foto de perfil", [{ mimeType: "image/jpeg", data }]);
      if (motivo) throw new Error(motivo);
      const [url] = await subirImagenes(perfil.id, [blob], "avatar-");
      await supabase.from("perfiles").update({ avatar_url: url }).eq("id", perfil.id);
      setAvatar(url);
      window.dispatchEvent(new Event("mecabox:perfil"));
    } catch (err) {
      alert(mensajeError(err));
    } finally {
      setSubiendo(false);
    }
  }

  async function quitarFoto() {
    await supabase.from("perfiles").update({ avatar_url: null }).eq("id", perfil.id);
    setAvatar(null);
    window.dispatchEvent(new Event("mecabox:perfil"));
  }

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setEstado("guardando");
    const motivo = await revisarContenido([f.nombre, f.institucion, f.carrera, f.bio].filter(Boolean).join("\n"));
    if (motivo) return setEstado(motivo);
    const { error } = await supabase
      .from("perfiles")
      .update({
        nombre: f.nombre.trim() || null,
        rol: f.rol || null,
        institucion: f.institucion.trim() || null,
        carrera: f.carrera.trim() || null,
        semestre: f.semestre ? Number(f.semestre) : null,
        bio: f.bio.trim() || null,
      })
      .eq("id", perfil.id);
    if (error) return setEstado(mensajeError(error));
    setEstado("guardado");
    window.dispatchEvent(new Event("mecabox:perfil"));
    setTimeout(() => setEstado(""), 2000);
  }

  return (
    <form onSubmit={guardar} className="tarjeta mt-6 p-5">
      <h2 className="font-semibold">Perfil</h2>
      <p className="text-sm text-tinta-suave">Todo es opcional. En el foro se muestra tu usuario; estos datos aparecen al abrir tu perfil.</p>

      <div className="mt-4 flex items-center gap-4">
        <Avatar url={avatar} nombre={perfil.usuario} tam={72} />
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => archivoRef.current?.click()} className="btn-secundario" disabled={subiendo}>
            {subiendo ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
            {avatar ? "Cambiar foto" : "Subir foto"}
          </button>
          {avatar && (
            <button type="button" onClick={quitarFoto} className="btn-texto">
              Quitar
            </button>
          )}
        </div>
        <input ref={archivoRef} type="file" accept="image/*" hidden onChange={cambiarFoto} />
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <label className="text-sm">
          <span className="mb-1 block text-tinta-suave">Nombre (opcional)</span>
          <input value={f.nombre} onChange={cambiar("nombre")} className="campo" maxLength={40} placeholder="Ej. Daniela o Daniela Ramírez" />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-tinta-suave">¿Quién eres? (opcional)</span>
          <select value={f.rol} onChange={cambiar("rol")} className="campo">
            <option value="">Prefiero no decir</option>
            {ROLES.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-tinta-suave">Institución o empresa (opcional)</span>
          <input value={f.institucion} onChange={cambiar("institucion")} className="campo" maxLength={80} placeholder="Ej. CUCostaSur" />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-tinta-suave">Carrera o área (opcional)</span>
          <input value={f.carrera} onChange={cambiar("carrera")} className="campo" maxLength={80} placeholder="Ej. Ingeniería Mecatrónica" />
        </label>
        <label className="text-sm">
          <span className="mb-1 block text-tinta-suave">Semestre (opcional)</span>
          <select value={f.semestre} onChange={cambiar("semestre")} className="campo">
            <option value="">No aplica</option>
            {Array.from({ length: 10 }, (_, i) => i + 1).map((s) => (
              <option key={s} value={s}>{s}°</option>
            ))}
          </select>
        </label>
        <label className="text-sm sm:col-span-2">
          <span className="mb-1 block text-tinta-suave">Sobre mí (opcional)</span>
          <textarea value={f.bio} onChange={cambiar("bio")} className="campo" rows={2} maxLength={300} placeholder="Intereses, proyectos, en qué puedes ayudar…" />
        </label>
      </div>
      <div className="mt-4 flex items-center justify-end gap-3">
        {estado && estado !== "guardando" && (
          <span className={`text-sm ${estado === "guardado" ? "text-exito" : "text-error"}`}>{estado === "guardado" ? "Guardado" : estado}</span>
        )}
        <button className="btn-primario" disabled={estado === "guardando"}>
          {estado === "guardando" && <Loader2 className="h-4 w-4 animate-spin" />} Guardar perfil
        </button>
      </div>
    </form>
  );
}

function LogoGoogle() {
  return (
    <svg viewBox="0 0 48 48" className="h-4 w-4" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

/** Recorta la imagen al centro en un cuadrado y la reduce (para foto de perfil). */
async function recortarCuadrado(file: File, lado: number): Promise<Blob> {
  const url = URL.createObjectURL(file);
  const img = await new Promise<HTMLImageElement>((ok, mal) => {
    const i = new Image();
    i.onload = () => ok(i);
    i.onerror = mal;
    i.src = url;
  });
  const m = Math.min(img.width, img.height);
  const c = document.createElement("canvas");
  c.width = c.height = lado;
  c.getContext("2d")!.drawImage(img, (img.width - m) / 2, (img.height - m) / 2, m, m, 0, 0, lado, lado);
  URL.revokeObjectURL(url);
  return new Promise((ok) => c.toBlob((b) => ok(b!), "image/jpeg", 0.85));
}

const MODOS: Record<string, string> = {
  teoria: "Teoría", fichas: "Fichas", problemas: "Problemas", experimento: "Experimento", examen: "Simulacro", repaso: "Repaso de apuntes",
};

function EnlaceAdmin() {
  const [admin, setAdmin] = useState(false);
  useEffect(() => {
    supabase.rpc("es_admin").then(({ data }) => setAdmin(!!data));
  }, []);
  return admin ? <> · <Link href="/admin" className="text-acento-fuerte hover:underline">Administración</Link></> : null;
}
