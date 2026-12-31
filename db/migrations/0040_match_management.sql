ALTER TABLE "bookings" DROP CONSTRAINT "bookings_phone_check";--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "contact_channel" text DEFAULT 'phone' NOT NULL;--> statement-breakpoint
UPDATE "bookings" SET "contact_channel"='messenger' WHERE "phone" LIKE 'https://%';--> statement-breakpoint
ALTER TABLE "slots" ADD COLUMN "match_closed" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "slots" ADD COLUMN "match_note" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_phone_check" CHECK (("bookings"."phone" ~ '^0[0-9]{9}$' and "bookings"."contact_channel" in ('phone','zalo')) or ("bookings"."contact_channel"='messenger' and "bookings"."phone" ~ '^https://www[.]facebook[.]com/([a-z0-9.]{3,80}|profile[.]php[?]id=[0-9]{5,25})$') or ("bookings"."contact_channel"='email' and length("bookings"."phone")<=140 and "bookings"."phone" ~ '^[a-zA-Z0-9][^@[:space:]]*@[^@[:space:]]+[.][^@[:space:]]+$'));