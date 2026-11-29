-- Row level security policies and helpers (spec 7.1, plan Task 4).
-- RLS itself is enabled on every table in 0000_init.sql. Tables with no policy here
-- (audit_log, outbox_events, login_attempts, system_heartbeat) are reachable only by the
-- connection's own role through withService().

-- Helpers. security definer so a policy can read staff/staff_roles without recursing into their
-- own policies; empty search_path so nothing can shadow the qualified names.
create or replace function public.current_staff_id() returns uuid
  language sql stable security definer set search_path = ''
  as $$ select s.id from public.staff s where s.auth_user_id = auth.uid() and s.active $$;
--> statement-breakpoint
create or replace function public.has_role(role_name text) returns boolean
  language sql stable security definer set search_path = ''
  as $$ select exists (
    select 1 from public.staff_roles r where r.staff_id = public.current_staff_id() and r.role = role_name
  ) $$;
--> statement-breakpoint
create or replace function public.is_admin() returns boolean
  language sql stable security definer set search_path = ''
  as $$ select public.has_role('admin') $$;
--> statement-breakpoint
revoke execute on function public.current_staff_id(), public.has_role(text), public.is_admin() from public, anon;
--> statement-breakpoint
grant execute on function public.current_staff_id(), public.has_role(text), public.is_admin() to authenticated;
--> statement-breakpoint

-- Grants. New Supabase projects grant nothing to anon/authenticated on new tables.
grant usage on schema public to anon, authenticated;
--> statement-breakpoint
grant select on public.scenarios, public.genres, public.scenario_genres, public.scenario_locations,
  public.locations, public.site_settings to anon, authenticated;
--> statement-breakpoint
grant select on public.staff, public.staff_roles, public.rooms to authenticated;
--> statement-breakpoint

-- Public content. Guests see published scenarios and open facilities; active staff see everything.
create policy scenarios_select on public.scenarios for select to anon, authenticated
  using (status = 'published' or (select public.current_staff_id()) is not null);
--> statement-breakpoint
create policy locations_select on public.locations for select to anon, authenticated
  using (active or (select public.current_staff_id()) is not null);
--> statement-breakpoint
create policy genres_select on public.genres for select to anon, authenticated using (true);
--> statement-breakpoint
create policy scenario_genres_select on public.scenario_genres for select to anon, authenticated using (true);
--> statement-breakpoint
create policy scenario_locations_select on public.scenario_locations for select to anon, authenticated using (true);
--> statement-breakpoint
create policy site_settings_select on public.site_settings for select to anon, authenticated using (true);
--> statement-breakpoint

-- Staff data: yourself, or everyone if you are an admin. Rooms: any active staff member.
create policy staff_select on public.staff for select to authenticated
  using (id = (select public.current_staff_id()) or (select public.is_admin()));
--> statement-breakpoint
create policy staff_roles_select on public.staff_roles for select to authenticated
  using (staff_id = (select public.current_staff_id()) or (select public.is_admin()));
--> statement-breakpoint
create policy rooms_select on public.rooms for select to authenticated
  using ((select public.current_staff_id()) is not null);
