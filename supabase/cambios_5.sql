-- =====================================================================
-- MecaBox — cambios 5: seguir usuarios
-- =====================================================================
create table if not exists public.seguidores (
  seguidor_id uuid not null default auth.uid() references public.perfiles(id) on delete cascade,
  seguido_id uuid not null references public.perfiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (seguidor_id, seguido_id),
  check (seguidor_id <> seguido_id)
);
create index if not exists seguidores_seguido_idx on public.seguidores (seguido_id);
alter table public.seguidores enable row level security;
create policy "ver seguidores" on public.seguidores for select using (true);
create policy "seguir" on public.seguidores for insert to authenticated with check (auth.uid() = seguidor_id);
create policy "dejar de seguir" on public.seguidores for delete to authenticated using (auth.uid() = seguidor_id);
