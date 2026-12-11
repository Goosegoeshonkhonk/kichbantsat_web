-- Custom SQL migration file, put your code below! --
GRANT SELECT, INSERT, UPDATE, DELETE ON public.content_drafts TO authenticated;
--> statement-breakpoint
CREATE POLICY content_drafts_admin_all ON public.content_drafts FOR ALL TO authenticated USING ((SELECT public.is_admin())) WITH CHECK ((SELECT public.is_admin()));
--> statement-breakpoint
GRANT SELECT, INSERT ON public.content_revisions TO authenticated;
--> statement-breakpoint
CREATE POLICY content_revisions_admin_select ON public.content_revisions FOR SELECT TO authenticated USING ((SELECT public.is_admin()));
--> statement-breakpoint
CREATE POLICY content_revisions_admin_insert ON public.content_revisions FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_admin()));
--> statement-breakpoint
GRANT INSERT, UPDATE, DELETE ON public.content_pages, public.news_posts, public.faq_entries, public.scenarios, public.genres, public.scenario_genres, public.scenario_locations, public.locations, public.site_settings TO authenticated;
--> statement-breakpoint
CREATE POLICY content_pages_admin_write ON public.content_pages FOR ALL TO authenticated USING ((SELECT public.is_admin())) WITH CHECK ((SELECT public.is_admin()));
--> statement-breakpoint
CREATE POLICY news_posts_admin_write ON public.news_posts FOR ALL TO authenticated USING ((SELECT public.is_admin())) WITH CHECK ((SELECT public.is_admin()));
--> statement-breakpoint
CREATE POLICY faq_entries_admin_write ON public.faq_entries FOR ALL TO authenticated USING ((SELECT public.is_admin())) WITH CHECK ((SELECT public.is_admin()));
--> statement-breakpoint
CREATE POLICY scenarios_admin_write ON public.scenarios FOR ALL TO authenticated USING ((SELECT public.is_admin())) WITH CHECK ((SELECT public.is_admin()));
--> statement-breakpoint
CREATE POLICY genres_admin_write ON public.genres FOR ALL TO authenticated USING ((SELECT public.is_admin())) WITH CHECK ((SELECT public.is_admin()));
--> statement-breakpoint
CREATE POLICY scenario_genres_admin_write ON public.scenario_genres FOR ALL TO authenticated USING ((SELECT public.is_admin())) WITH CHECK ((SELECT public.is_admin()));
--> statement-breakpoint
CREATE POLICY scenario_locations_admin_write ON public.scenario_locations FOR ALL TO authenticated USING ((SELECT public.is_admin())) WITH CHECK ((SELECT public.is_admin()));
--> statement-breakpoint
CREATE POLICY locations_admin_write ON public.locations FOR ALL TO authenticated USING ((SELECT public.is_admin())) WITH CHECK ((SELECT public.is_admin()));
--> statement-breakpoint
CREATE POLICY site_settings_admin_write ON public.site_settings FOR ALL TO authenticated USING ((SELECT public.is_admin())) WITH CHECK ((SELECT public.is_admin()));
