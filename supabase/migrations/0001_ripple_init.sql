create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  preferences jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.watches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 2 and 120),
  description text not null check (char_length(description) between 5 and 3000),
  category text,
  criteria jsonb not null default '{}'::jsonb,
  status text not null default 'active' check (status in ('active','paused','archived')),
  last_scanned_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.sources (
  id uuid primary key default gen_random_uuid(),
  watch_id uuid not null references public.watches(id) on delete cascade,
  url text not null,
  canonical_url text,
  title text,
  source_type text not null default 'website' check (source_type in ('website','rss','atom','sitemap')),
  discovery_method text not null default 'manual' check (discovery_method in ('manual','ai_discovery')),
  trust_level text not null default 'unverified' check (trust_level in ('official','reputable','unverified')),
  enabled boolean not null default true,
  last_checked_at timestamptz,
  last_status text,
  created_at timestamptz not null default now(),
  unique (watch_id, url)
);

create table if not exists public.snapshots (
  id uuid primary key default gen_random_uuid(),
  source_id uuid not null references public.sources(id) on delete cascade,
  content_hash text not null,
  extracted_content text not null,
  fetched_at timestamptz not null default now(),
  http_status integer,
  unique (source_id, content_hash)
);

create table if not exists public.updates (
  id uuid primary key default gen_random_uuid(),
  watch_id uuid not null references public.watches(id) on delete cascade,
  source_id uuid references public.sources(id) on delete set null,
  previous_snapshot_id uuid references public.snapshots(id) on delete set null,
  current_snapshot_id uuid references public.snapshots(id) on delete set null,
  change_type text not null default 'content_change',
  summary text not null,
  evidence jsonb not null default '[]'::jsonb,
  importance text not null default 'medium' check (importance in ('low','medium','high')),
  relevance_score numeric(4,3) check (relevance_score between 0 and 1),
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.scan_runs (
  id uuid primary key default gen_random_uuid(),
  watch_id uuid not null references public.watches(id) on delete cascade,
  status text not null default 'queued' check (status in ('queued','running','completed','partial','failed')),
  sources_checked integer not null default 0,
  changes_found integer not null default 0,
  error_message text,
  started_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  update_id uuid not null references public.updates(id) on delete cascade,
  read_at timestamptz,
  created_at timestamptz not null default now(),
  unique (user_id, update_id)
);

create index if not exists watches_user_status_idx on public.watches(user_id, status, created_at desc);
create index if not exists sources_watch_enabled_idx on public.sources(watch_id, enabled);
create index if not exists snapshots_source_fetched_idx on public.snapshots(source_id, fetched_at desc);
create index if not exists updates_watch_occurred_idx on public.updates(watch_id, occurred_at desc);
create index if not exists scan_runs_watch_created_idx on public.scan_runs(watch_id, created_at desc);
create index if not exists notifications_user_unread_idx on public.notifications(user_id, read_at, created_at desc);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.watches enable row level security;
alter table public.sources enable row level security;
alter table public.snapshots enable row level security;
alter table public.updates enable row level security;
alter table public.scan_runs enable row level security;
alter table public.notifications enable row level security;

create policy "Users can read own profile" on public.profiles for select to authenticated using (auth.uid() = id);
create policy "Users can update own profile" on public.profiles for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);
create policy "Users can manage own watches" on public.watches for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can manage sources of own watches" on public.sources for all to authenticated using (exists (select 1 from public.watches w where w.id = watch_id and w.user_id = auth.uid())) with check (exists (select 1 from public.watches w where w.id = watch_id and w.user_id = auth.uid()));
create policy "Users can read snapshots of own watches" on public.snapshots for select to authenticated using (exists (select 1 from public.sources s join public.watches w on w.id = s.watch_id where s.id = source_id and w.user_id = auth.uid()));
create policy "Users can read updates of own watches" on public.updates for select to authenticated using (exists (select 1 from public.watches w where w.id = watch_id and w.user_id = auth.uid()));
create policy "Users can read scan runs of own watches" on public.scan_runs for select to authenticated using (exists (select 1 from public.watches w where w.id = watch_id and w.user_id = auth.uid()));
create policy "Users can manage own notifications" on public.notifications for all to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

grant select, insert, update, delete on public.watches, public.sources to authenticated;
grant select on public.snapshots, public.updates, public.scan_runs to authenticated;
grant select, update on public.profiles to authenticated;
grant select, insert, update, delete on public.notifications to authenticated;
