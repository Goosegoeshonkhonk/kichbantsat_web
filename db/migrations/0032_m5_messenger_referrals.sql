CREATE TABLE "messenger_referral_links" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"booking_id" uuid NOT NULL,
	"token_hash" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"psid_hash" text,
	"psid_ciphertext" text,
	"psid_iv" text,
	"psid_auth_tag" text,
	"messaging_window_expires_at" timestamp with time zone,
	"linked_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "messenger_referral_links_booking_id_unique" UNIQUE("booking_id"),
	CONSTRAINT "messenger_referral_links_token_hash_unique" UNIQUE("token_hash"),
	CONSTRAINT "messenger_referral_links_token_hash_check" CHECK ("messenger_referral_links"."token_hash" ~ '^[a-f0-9]{64}$'),
	CONSTRAINT "messenger_referral_links_psid_fields_check" CHECK (("messenger_referral_links"."psid_hash" is null and "messenger_referral_links"."psid_ciphertext" is null and "messenger_referral_links"."psid_iv" is null and "messenger_referral_links"."psid_auth_tag" is null and "messenger_referral_links"."messaging_window_expires_at" is null and "messenger_referral_links"."linked_at" is null) or ("messenger_referral_links"."psid_hash" is not null and "messenger_referral_links"."psid_hash" ~ '^[a-f0-9]{64}$' and "messenger_referral_links"."psid_ciphertext" is not null and "messenger_referral_links"."psid_iv" is not null and "messenger_referral_links"."psid_auth_tag" is not null and "messenger_referral_links"."messaging_window_expires_at" is not null and "messenger_referral_links"."linked_at" is not null))
);
--> statement-breakpoint
ALTER TABLE "messenger_referral_links" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
REVOKE ALL ON TABLE public.messenger_referral_links FROM PUBLIC, anon, authenticated;--> statement-breakpoint
GRANT ALL ON TABLE public.messenger_referral_links TO service_role;--> statement-breakpoint
ALTER TABLE "messenger_referral_links" ADD CONSTRAINT "messenger_referral_links_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."bookings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "messenger_referral_links_expiry_idx" ON "messenger_referral_links" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "messenger_referral_links_psid_hash_idx" ON "messenger_referral_links" USING btree ("psid_hash");
