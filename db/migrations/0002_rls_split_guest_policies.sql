-- Guests (anon) have no EXECUTE on current_staff_id(), and Postgres does not promise to skip the
-- right side of OR, so one policy for both roles fails for anon. Split guest and staff policies.
drop policy scenarios_select on public.scenarios;
--> statement-breakpoint
create policy scenarios_select_guest on public.scenarios for select to anon
  using (status = 'published');
--> statement-breakpoint
create policy scenarios_select_signed_in on public.scenarios for select to authenticated
  using (status = 'published' or (select public.current_staff_id()) is not null);
--> statement-breakpoint
drop policy locations_select on public.locations;
--> statement-breakpoint
create policy locations_select_guest on public.locations for select to anon
  using (active);
--> statement-breakpoint
create policy locations_select_signed_in on public.locations for select to authenticated
  using (active or (select public.current_staff_id()) is not null);
