ALTER TABLE "export_log" ADD CONSTRAINT "export_log_entity_check" CHECK ("export_log"."entity" in ('bookings', 'sessions'));--> statement-breakpoint
ALTER TABLE "export_log" ADD CONSTRAINT "export_log_range_check" CHECK ("export_log"."from_date" <= "export_log"."to_date");--> statement-breakpoint
ALTER TABLE "export_log" ADD CONSTRAINT "export_log_rows_check" CHECK ("export_log"."row_count" >= 0);