grant select, insert, update, delete on public.slot_templates to authenticated;
--> statement-breakpoint
create policy slot_templates_admin_select on public.slot_templates for select to authenticated using ((select public.is_admin()));
--> statement-breakpoint
create policy slot_templates_admin_insert on public.slot_templates for insert to authenticated with check ((select public.is_admin()));
--> statement-breakpoint
create policy slot_templates_admin_update on public.slot_templates for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
--> statement-breakpoint
create policy slot_templates_admin_delete on public.slot_templates for delete to authenticated using ((select public.is_admin()));
