CREATE TABLE "promotions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" text NOT NULL,
	"title" text NOT NULL,
	"cta" text NOT NULL,
	"href" text NOT NULL,
	"desktop" text NOT NULL,
	"mobile" text NOT NULL,
	"alt" text NOT NULL,
	"city" text,
	"location_id" uuid,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"priority" integer NOT NULL,
	"days" integer DEFAULT 7 NOT NULL,
	"published" boolean DEFAULT false NOT NULL,
	"editor" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "promotion_timing" CHECK ("promotions"."starts_at"<"promotions"."ends_at" and "promotions"."days" between 7 and 90),
	CONSTRAINT "promotion_kind" CHECK ("promotions"."kind" in ('banner','popup'))
);
--> statement-breakpoint
ALTER TABLE "promotions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "ranking_issues" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"market" text DEFAULT 'cn' NOT NULL,
	"period" text NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"source" text NOT NULL,
	"method" text NOT NULL,
	"entries" jsonb NOT NULL,
	"published" boolean DEFAULT false NOT NULL,
	"editor" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ranking_window" CHECK ("ranking_issues"."starts_at" < "ranking_issues"."ends_at" and "ranking_issues"."market"='cn' and "ranking_issues"."period" in ('day','month','quarter','year'))
);
--> statement-breakpoint
ALTER TABLE "ranking_issues" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "promotions" ADD CONSTRAINT "promotions_location_id_locations_id_fk" FOREIGN KEY ("location_id") REFERENCES "public"."locations"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "promotions" ADD CONSTRAINT "promotions_editor_staff_id_fk" FOREIGN KEY ("editor") REFERENCES "public"."staff"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ranking_issues" ADD CONSTRAINT "ranking_issues_editor_staff_id_fk" FOREIGN KEY ("editor") REFERENCES "public"."staff"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "one_public_ranking" ON "ranking_issues" USING btree ("market","period","starts_at") WHERE "ranking_issues"."published";
--> statement-breakpoint
REVOKE ALL ON TABLE public.promotions, public.ranking_issues FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
GRANT ALL ON TABLE public.promotions, public.ranking_issues TO service_role;
