grant select on public.booking_payments, public.sessions to authenticated;
--> statement-breakpoint
create policy booking_payments_admin_select on public.booking_payments for select to authenticated using ((select public.is_admin()));
--> statement-breakpoint
create policy sessions_admin_select on public.sessions for select to authenticated using ((select public.is_admin()));
--> statement-breakpoint
drop policy slots_staff_select on public.slots;
--> statement-breakpoint
create policy slots_staff_select on public.slots for select to authenticated
  using ((select public.is_admin()) or assigned_staff_id = (select public.current_staff_id()));
--> statement-breakpoint
create policy sessions_assigned_guide_select on public.sessions for select to authenticated
  using (exists (select 1 from public.slots s where s.id = slot_id and s.assigned_staff_id = (select public.current_staff_id())));
