ALTER TABLE "staff" ADD COLUMN "username" text;--> statement-breakpoint
CREATE UNIQUE INDEX "staff_username_unique_idx" ON "staff" USING btree (lower("username")) WHERE "staff"."username" is not null;