ALTER TABLE "outbox_events" DROP CONSTRAINT "outbox_events_status_check";--> statement-breakpoint
ALTER TABLE "outbox_events" ADD COLUMN "claim_token" uuid;--> statement-breakpoint
ALTER TABLE "outbox_events" ADD COLUMN "lease_until" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "outbox_events" ADD CONSTRAINT "outbox_events_status_check" CHECK ("outbox_events"."status" in ('pending', 'processing', 'done', 'failed', 'dead'));