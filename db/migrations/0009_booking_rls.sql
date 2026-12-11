-- Public users may only see open future capacity at active facilities and published scripts.
grant select (id, location_id, scenario_id, start_at, end_at, seats_max, seats_held, status) on public.slots to anon, authenticated;
--> statement-breakpoint
create policy slots_public_select on public.slots for select to anon
  using (
    status = 'open' and start_at > now() and exists (select 1 from public.locations l where l.id = location_id and l.active)
    and (scenario_id is null or exists (select 1 from public.scenarios s where s.id = scenario_id and s.status = 'published'))
  );
--> statement-breakpoint
create policy slots_staff_select on public.slots for select to authenticated
  using ((select public.is_admin()));
--> statement-breakpoint
grant select, insert, update, delete on public.slots to authenticated;
--> statement-breakpoint
create policy slots_admin_insert on public.slots for insert to authenticated with check ((select public.is_admin()));
--> statement-breakpoint
create policy slots_admin_update on public.slots for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
--> statement-breakpoint
create policy slots_admin_delete on public.slots for delete to authenticated using ((select public.is_admin()));
--> statement-breakpoint
grant select on public.bookings to authenticated;
--> statement-breakpoint
create policy bookings_admin_select on public.bookings for select to authenticated using ((select public.is_admin()));
