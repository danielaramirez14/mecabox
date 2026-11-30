-- =====================================================================
-- MecaBox — cambios 4: sesiones de estudio (continuar donde te quedaste)
-- =====================================================================
create table if not exists public.sesiones_estudio (
  id bigint generated always as identity primary key,
  usuario_id uuid not null default auth.uid() references public.perfiles(id) on delete cascade,
  materia_clave text not null,
  materia text not null,
  etiqueta text not null,
  seleccion jsonb not null,          -- elementos marcados y temas propios
  modo text not null,
  resultado jsonb not null,          -- contenido generado (no se vuelve a pedir a la IA)
  respuestas jsonb,                  -- avance del simulacro
  puntaje numeric,
  completado boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists sesiones_usuario_idx on public.sesiones_estudio (usuario_id, updated_at desc);
alter table public.sesiones_estudio enable row level security;
drop policy if exists "mis sesiones" on public.sesiones_estudio;
create policy "mis sesiones" on public.sesiones_estudio for all to authenticated
  using (auth.uid() = usuario_id) with check (auth.uid() = usuario_id);
