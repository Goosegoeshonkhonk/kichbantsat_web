CREATE TABLE "automations" (
	"key" text PRIMARY KEY NOT NULL,
	"group" text NOT NULL,
	"trigger" text NOT NULL,
	"channel_priority" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"template" text NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid
);
--> statement-breakpoint
ALTER TABLE "automations" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "notifications_log" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"automation_key" text NOT NULL,
	"target_type" text NOT NULL,
	"target_id" text NOT NULL,
	"event_id" text NOT NULL,
	"channel" text NOT NULL,
	"status" text NOT NULL,
	"attempts" integer DEFAULT 1 NOT NULL,
	"provider_message_id" text,
	"last_error" text,
	"sent_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "notifications_log_target_type_check" CHECK ("notifications_log"."target_type" in ('booking', 'staff', 'slot')),
	CONSTRAINT "notifications_log_status_check" CHECK ("notifications_log"."status" in ('sent', 'failed', 'skipped'))
);
--> statement-breakpoint
ALTER TABLE "notifications_log" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "outbox_events" ADD COLUMN "dedupe_key" text;--> statement-breakpoint
ALTER TABLE "automations" ADD CONSTRAINT "automations_updated_by_staff_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."staff"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notifications_log" ADD CONSTRAINT "notifications_log_automation_key_automations_key_fk" FOREIGN KEY ("automation_key") REFERENCES "public"."automations"("key") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "notifications_log_idempotency_unique" ON "notifications_log" USING btree ("automation_key","target_type","target_id","event_id","channel");--> statement-breakpoint
CREATE INDEX "notifications_log_created_at_idx" ON "notifications_log" USING btree ("created_at");--> statement-breakpoint
ALTER TABLE "outbox_events" ADD CONSTRAINT "outbox_events_dedupe_key_unique" UNIQUE("dedupe_key");