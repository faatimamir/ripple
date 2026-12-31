create table if not exists public.user_ai_providers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null,
  api_key_encrypted text not null,
  model_id text,
  base_url text,
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, provider)
);
create index if not exists user_ai_providers_user_idx on public.user_ai_providers(user_id);
create unique index if not exists user_ai_providers_one_default_idx on public.user_ai_providers(user_id) where is_default;
alter table public.user_ai_providers enable row level security;
revoke all on public.user_ai_providers from anon, authenticated;
grant all on public.user_ai_providers to service_role;

-- Authenticated clients must use the server API; they cannot read provider secrets directly.
create policy "Deny direct access to provider secrets" on public.user_ai_providers for all to authenticated using (false) with check (false);
