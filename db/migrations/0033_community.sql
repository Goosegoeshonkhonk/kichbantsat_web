CREATE TABLE "dm_profiles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"staff_id" uuid NOT NULL,
	"alias" text NOT NULL,
	"portrait" text,
	"style" text NOT NULL,
	"published" boolean DEFAULT false NOT NULL,
	CONSTRAINT "dm_profiles_staff_id_unique" UNIQUE("staff_id")
);
--> statement-breakpoint
ALTER TABLE "dm_profiles" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "dm_scripts" (
	"profile_id" uuid NOT NULL,
	"scenario_id" uuid NOT NULL,
	"favorite" boolean DEFAULT false NOT NULL,
	"comment" text NOT NULL,
	CONSTRAINT "dm_scripts_profile_id_scenario_id_pk" PRIMARY KEY("profile_id","scenario_id")
);
--> statement-breakpoint
ALTER TABLE "dm_scripts" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "guest_reviews" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"booking_id" uuid NOT NULL,
	"stars" integer NOT NULL,
	"body" text NOT NULL,
	"dm_profile_id" uuid,
	"dm_stars" integer,
	"dm_body" text,
	"status" text DEFAULT 'pending' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "guest_reviews_booking_id_unique" UNIQUE("booking_id"),
	CONSTRAINT "review_stars" CHECK ("guest_reviews"."stars" between 1 and 5 and ("guest_reviews"."dm_stars" is null or "guest_reviews"."dm_stars" between 1 and 5)),
	CONSTRAINT "review_status" CHECK ("guest_reviews"."status" in ('pending','published','hidden'))
);
--> statement-breakpoint
ALTER TABLE "guest_reviews" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "is_match" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "first_time" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "requested_dm_id" uuid;--> statement-breakpoint
ALTER TABLE "dm_profiles" ADD CONSTRAINT "dm_profiles_staff_id_staff_id_fk" FOREIGN KEY ("staff_id") REFERENCES "public"."staff"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dm_scripts" ADD CONSTRAINT "dm_scripts_profile_id_dm_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."dm_profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dm_scripts" ADD CONSTRAINT "dm_scripts_scenario_id_scenarios_id_fk" FOREIGN KEY ("scenario_id") REFERENCES "public"."scenarios"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guest_reviews" ADD CONSTRAINT "guest_reviews_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."bookings"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guest_reviews" ADD CONSTRAINT "guest_reviews_dm_profile_id_dm_profiles_id_fk" FOREIGN KEY ("dm_profile_id") REFERENCES "public"."dm_profiles"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_requested_dm_id_staff_id_fk" FOREIGN KEY ("requested_dm_id") REFERENCES "public"."staff"("id") ON DELETE restrict ON UPDATE no action;
--> statement-breakpoint
REVOKE ALL ON TABLE public.dm_profiles, public.dm_scripts, public.guest_reviews FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
GRANT ALL ON TABLE public.dm_profiles, public.dm_scripts, public.guest_reviews TO service_role;
