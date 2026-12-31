ALTER TABLE "scenarios" DROP CONSTRAINT "scenarios_difficulty_check";--> statement-breakpoint
ALTER TABLE "scenarios" ADD CONSTRAINT "scenarios_difficulty_check" CHECK ("scenarios"."difficulty" between 1 and 7);--> statement-breakpoint
-- The old limit of five could not hold this script's six stars, so its lede carried them and the page read them from there.
UPDATE "scenarios" SET "difficulty" = 6 WHERE "difficulty" = 5 AND "lede" LIKE '%Độ khó theo menu 6 sao%';
