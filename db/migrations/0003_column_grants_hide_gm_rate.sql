-- Review 29/11: a full-row SELECT grant on scenarios exposed gm_rate (the guide's pay per session,
-- spec-v0.1 BR-34) to anyone holding the publishable key. Grants are now explicit and per column,
-- and no longer depend on the project's default privileges (kbs-dev had none; kbs-prod may differ).
revoke all on all tables in schema public from anon, authenticated;
--> statement-breakpoint
alter default privileges for role postgres in schema public revoke all on tables from anon, authenticated;
--> statement-breakpoint
grant select on public.genres, public.scenario_genres, public.scenario_locations, public.locations,
  public.site_settings to anon, authenticated;
--> statement-breakpoint
grant select (id, slug, name, lede, description, badge, age_min, difficulty, horror, players_min, players_max,
  duration_min, duration_max, price_day, price_night, cover_url, status, created_at, updated_at)
  on public.scenarios to anon, authenticated;
--> statement-breakpoint
grant select on public.staff, public.staff_roles, public.rooms to authenticated;
