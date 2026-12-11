CREATE TABLE "slot_templates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"location_id" uuid NOT NULL,
	"room_id" uuid,
	"scenario_id" uuid,
	"weekday" integer NOT NULL,
	"start_time" text NOT NULL,
	"duration_minutes" integer NOT NULL,
	"seats_max" integer NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "slot_templates_weekday_check" CHECK ("slot_templates"."weekday" between 0 and 6),
	CONSTRAINT "slot_templates_time_check" CHECK ("slot_templates"."start_time" ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
	CONSTRAINT "slot_templates_duration_check" CHECK ("slot_templates"."duration_minutes" between 30 and 480),
	CONSTRAINT "slot_templates_capacity_check" CHECK ("slot_templates"."seats_max" between 1 and 20)
);
--> statement-breakpoint
ALTER TABLE "slot_templates" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "slots" ADD COLUMN "template_id" uuid;--> statement-breakpoint
ALTER TABLE "slot_templates" ADD CONSTRAINT "slot_templates_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "slot_templates" ADD CONSTRAINT "slot_templates_room_id_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "public"."rooms"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "slot_templates" ADD CONSTRAINT "slot_templates_scenario_id_scenarios_id_fk" FOREIGN KEY ("scenario_id") REFERENCES "public"."scenarios"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "slots" ADD CONSTRAINT "slots_template_id_slot_templates_id_fk" FOREIGN KEY ("template_id") REFERENCES "public"."slot_templates"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "slots_template_start_unique" ON "slots" USING btree ("template_id","start_at") WHERE "slots"."template_id" is not null;