CREATE TABLE "export_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"entity" text NOT NULL,
	"from_date" date NOT NULL,
	"to_date" date NOT NULL,
	"row_count" integer NOT NULL,
	"exported_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "export_log" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "export_log" ADD CONSTRAINT "export_log_exported_by_staff_id_fk" FOREIGN KEY ("exported_by") REFERENCES "public"."staff"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "export_log_created_at_idx" ON "export_log" USING btree ("created_at");
--> statement-breakpoint
GRANT SELECT, INSERT ON public.export_log TO authenticated;
--> statement-breakpoint
CREATE POLICY export_log_admin_read ON public.export_log FOR SELECT TO authenticated USING ((SELECT public.is_admin()));
--> statement-breakpoint
CREATE POLICY export_log_admin_insert ON public.export_log FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_admin()));
