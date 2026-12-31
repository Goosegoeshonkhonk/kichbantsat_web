CREATE TABLE "shelf_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"scenario_id" uuid NOT NULL,
	"shelf" text NOT NULL,
	"city" text,
	"priority" integer DEFAULT 0 NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone,
	"reason" text NOT NULL,
	"published" boolean DEFAULT false NOT NULL,
	"editor" uuid NOT NULL,
	CONSTRAINT "shelf_interval" CHECK ("shelf_entries"."ends_at" is null or "shelf_entries"."ends_at" > "shelf_entries"."starts_at"),
	CONSTRAINT "shelf_key" CHECK ("shelf_entries"."shelf" in ('moi','hot','de'))
);
--> statement-breakpoint
ALTER TABLE "shelf_entries" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "venue_figures" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"plays" integer NOT NULL,
	"visits" integer NOT NULL,
	"years" text NOT NULL,
	"published" boolean DEFAULT false NOT NULL,
	CONSTRAINT "venue_figures_singleton" CHECK ("venue_figures"."id"=1 and "venue_figures"."plays" >= 0 and "venue_figures"."visits" >= 0)
);
--> statement-breakpoint
ALTER TABLE "venue_figures" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "shelf_entries" ADD CONSTRAINT "shelf_entries_scenario_id_scenarios_id_fk" FOREIGN KEY ("scenario_id") REFERENCES "public"."scenarios"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shelf_entries" ADD CONSTRAINT "shelf_entries_editor_staff_id_fk" FOREIGN KEY ("editor") REFERENCES "public"."staff"("id") ON DELETE no action ON UPDATE no action;
--> statement-breakpoint
REVOKE ALL ON TABLE public.shelf_entries, public.venue_figures FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
GRANT ALL ON TABLE public.shelf_entries, public.venue_figures TO service_role;
