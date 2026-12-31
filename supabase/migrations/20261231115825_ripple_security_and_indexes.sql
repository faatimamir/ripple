-- Keep the auth trigger callable by Postgres triggers, not through the public Data API.
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- Cover the foreign keys used by update and notification joins/deletes.
create index if not exists notifications_update_id_idx on public.notifications(update_id);
create index if not exists updates_source_id_idx on public.updates(source_id);
create index if not exists updates_previous_snapshot_id_idx on public.updates(previous_snapshot_id);
create index if not exists updates_current_snapshot_id_idx on public.updates(current_snapshot_id);

-- Evaluate auth.uid() once per statement instead of once per row.
drop policy if exists "Users can read own profile" on public.profiles;
create policy "Users can read own profile" on public.profiles for select to authenticated using ((select auth.uid()) = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

drop policy if exists "Users can manage own watches" on public.watches;
create policy "Users can manage own watches" on public.watches for all to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

drop policy if exists "Users can manage sources of own watches" on public.sources;
create policy "Users can manage sources of own watches" on public.sources for all to authenticated
using (exists (select 1 from public.watches w where w.id = watch_id and w.user_id = (select auth.uid())))
with check (exists (select 1 from public.watches w where w.id = watch_id and w.user_id = (select auth.uid())));

drop policy if exists "Users can read snapshots of own watches" on public.snapshots;
create policy "Users can read snapshots of own watches" on public.snapshots for select to authenticated
using (exists (select 1 from public.sources s join public.watches w on w.id = s.watch_id where s.id = source_id and w.user_id = (select auth.uid())));

drop policy if exists "Users can read updates of own watches" on public.updates;
create policy "Users can read updates of own watches" on public.updates for select to authenticated
using (exists (select 1 from public.watches w where w.id = watch_id and w.user_id = (select auth.uid())));

drop policy if exists "Users can read scan runs of own watches" on public.scan_runs;
create policy "Users can read scan runs of own watches" on public.scan_runs for select to authenticated
using (exists (select 1 from public.watches w where w.id = watch_id and w.user_id = (select auth.uid())));

drop policy if exists "Users can manage own notifications" on public.notifications;
create policy "Users can manage own notifications" on public.notifications for all to authenticated
using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
