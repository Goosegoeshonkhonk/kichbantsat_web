-- Public readers can select published content. CMS write permissions are added with the admin UI.
grant select on public.content_pages, public.news_posts, public.faq_entries to anon, authenticated;
--> statement-breakpoint
create policy content_pages_public_select on public.content_pages for select to anon
  using (status = 'published');
--> statement-breakpoint
create policy content_pages_staff_select on public.content_pages for select to authenticated
  using (status = 'published' or (select public.is_admin()));
--> statement-breakpoint
create policy news_posts_public_select on public.news_posts for select to anon
  using (status = 'published');
--> statement-breakpoint
create policy news_posts_staff_select on public.news_posts for select to authenticated
  using (status = 'published' or (select public.is_admin()));
--> statement-breakpoint
create policy faq_entries_public_select on public.faq_entries for select to anon
  using (status = 'published');
--> statement-breakpoint
create policy faq_entries_staff_select on public.faq_entries for select to authenticated
  using (status = 'published' or (select public.is_admin()));
