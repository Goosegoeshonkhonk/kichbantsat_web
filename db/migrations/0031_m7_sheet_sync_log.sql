CREATE TABLE "sheet_sync_log" (
	"id" bigserial PRIMARY KEY NOT NULL,
	"event_id" text NOT NULL,
	"direction" text NOT NULL,
	"entity" text NOT NULL,
	"entity_id" text,
	"status" text NOT NULL,
	"attempts" integer DEFAULT 1 NOT NULL,
	"last_error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "sheet_sync_log_direction_check" CHECK ("sheet_sync_log"."direction" in ('inbound', 'outbound')),
	CONSTRAINT "sheet_sync_log_entity_check" CHECK ("sheet_sync_log"."entity" in ('bookings', 'sessions')),
	CONSTRAINT "sheet_sync_log_status_check" CHECK ("sheet_sync_log"."status" in ('applied', 'delivered', 'failed')),
	CONSTRAINT "sheet_sync_log_attempts_check" CHECK ("sheet_sync_log"."attempts" >= 1)
);
--> statement-breakpoint
ALTER TABLE "sheet_sync_log" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE UNIQUE INDEX "sheet_sync_log_event_id_unique" ON "sheet_sync_log" USING btree ("event_id");--> statement-breakpoint
CREATE INDEX "sheet_sync_log_status_updated_idx" ON "sheet_sync_log" USING btree ("status","updated_at");