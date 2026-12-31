-- Authenticated clients must use the server API; they cannot read provider secrets directly.
create policy "Deny direct access to provider secrets" on public.user_ai_providers for all to authenticated using (false) with check (false);
