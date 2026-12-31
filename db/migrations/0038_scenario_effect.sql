ALTER TABLE "scenarios" ADD COLUMN "scene_effect" text;
--> statement-breakpoint
GRANT SELECT (scene_effect) ON public.scenarios TO anon, authenticated;
