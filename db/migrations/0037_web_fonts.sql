CREATE TABLE "typography" (
	"id" integer PRIMARY KEY DEFAULT 1 NOT NULL,
	"heading" text NOT NULL,
	"body" text NOT NULL,
	"revision" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "typography_singleton" CHECK ("typography"."id" = 1)
);
--> statement-breakpoint
ALTER TABLE "typography" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "web_fonts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"label" text NOT NULL,
	"format" text NOT NULL,
	"digest" text NOT NULL,
	"encoded" text NOT NULL,
	"created_by" uuid,
	CONSTRAINT "web_fonts_digest_unique" UNIQUE("digest"),
	CONSTRAINT "web_fonts_size" CHECK (length("web_fonts"."encoded") between 16 and 1048576),
	CONSTRAINT "web_fonts_format" CHECK ("web_fonts"."format" in ('woff2','woff','ttf','otf'))
);
--> statement-breakpoint
ALTER TABLE "web_fonts" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "web_fonts" ADD CONSTRAINT "web_fonts_created_by_staff_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
REVOKE ALL ON TABLE public.typography, public.web_fonts FROM PUBLIC, anon, authenticated;
--> statement-breakpoint
GRANT ALL ON TABLE public.typography, public.web_fonts TO service_role;
