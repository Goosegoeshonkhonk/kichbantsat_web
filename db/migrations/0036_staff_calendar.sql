CREATE TABLE "staff_calendar" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"role_id" uuid NOT NULL,
	"day" date NOT NULL,
	"kind" text NOT NULL,
	"windows" jsonb NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"revision" integer DEFAULT 1 NOT NULL,
	"editor" uuid,
	CONSTRAINT "staff_calendar_day" UNIQUE("role_id","day","kind"),
	CONSTRAINT "staff_calendar_kind" CHECK ("staff_calendar"."kind" in ('free','duty')),
	CONSTRAINT "staff_calendar_windows" CHECK (jsonb_typeof("staff_calendar"."windows")='array' and jsonb_array_length("staff_calendar"."windows") <= 6)
);
--> statement-breakpoint
ALTER TABLE "staff_calendar" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "staff_calendar" ADD CONSTRAINT "staff_calendar_role_id_staff_roles_id_fk" FOREIGN KEY ("role_id") REFERENCES "public"."staff_roles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "staff_calendar" ADD CONSTRAINT "staff_calendar_editor_staff_id_fk" FOREIGN KEY ("editor") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
REVOKE ALL ON TABLE public.staff_calendar FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
GRANT ALL ON TABLE public.staff_calendar TO service_role;
