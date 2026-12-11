CREATE TABLE "content_drafts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"entity_type" text NOT NULL,
	"entity_id" text NOT NULL,
	"payload" jsonb NOT NULL,
	"updated_by" uuid NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "content_drafts_entity_type_check" CHECK ("content_drafts"."entity_type" in ('scenario', 'news', 'page', 'faq', 'location', 'site_settings'))
);
--> statement-breakpoint
ALTER TABLE "content_drafts" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "content_revisions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"entity_type" text NOT NULL,
	"entity_id" text NOT NULL,
	"version" integer NOT NULL,
	"action" text NOT NULL,
	"before_snapshot" jsonb,
	"after_snapshot" jsonb NOT NULL,
	"changed_by" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "content_revisions_entity_type_check" CHECK ("content_revisions"."entity_type" in ('scenario', 'news', 'page', 'faq', 'location', 'site_settings'))
);
--> statement-breakpoint
ALTER TABLE "content_revisions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "locations" ADD COLUMN "meta_title" text;--> statement-breakpoint
ALTER TABLE "locations" ADD COLUMN "meta_description" text;--> statement-breakpoint
ALTER TABLE "scenarios" ADD COLUMN "cover_alt" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "scenarios" ADD COLUMN "meta_title" text;--> statement-breakpoint
ALTER TABLE "scenarios" ADD COLUMN "meta_description" text;--> statement-breakpoint
ALTER TABLE "content_pages" ADD COLUMN "meta_title" text;--> statement-breakpoint
ALTER TABLE "content_pages" ADD COLUMN "meta_description" text;--> statement-breakpoint
ALTER TABLE "news_posts" ADD COLUMN "meta_title" text;--> statement-breakpoint
ALTER TABLE "news_posts" ADD COLUMN "meta_description" text;--> statement-breakpoint
ALTER TABLE "content_drafts" ADD CONSTRAINT "content_drafts_updated_by_staff_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."staff"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "content_revisions" ADD CONSTRAINT "content_revisions_changed_by_staff_id_fk" FOREIGN KEY ("changed_by") REFERENCES "public"."staff"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "content_drafts_entity_unique" ON "content_drafts" USING btree ("entity_type","entity_id");--> statement-breakpoint
CREATE INDEX "content_drafts_updated_at_idx" ON "content_drafts" USING btree ("updated_at");--> statement-breakpoint
CREATE UNIQUE INDEX "content_revisions_entity_version_unique" ON "content_revisions" USING btree ("entity_type","entity_id","version");--> statement-breakpoint
CREATE INDEX "content_revisions_created_at_idx" ON "content_revisions" USING btree ("created_at");