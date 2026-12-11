-- Custom SQL migration file, put your code below! --
GRANT SELECT, INSERT, UPDATE ON public.automations TO authenticated;
--> statement-breakpoint
CREATE POLICY automations_admin_select ON public.automations FOR SELECT TO authenticated USING ((SELECT public.is_admin()));
--> statement-breakpoint
CREATE POLICY automations_admin_insert ON public.automations FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_admin()));
--> statement-breakpoint
CREATE POLICY automations_admin_update ON public.automations FOR UPDATE TO authenticated USING ((SELECT public.is_admin())) WITH CHECK ((SELECT public.is_admin()));
--> statement-breakpoint
GRANT SELECT ON public.notifications_log TO authenticated;
--> statement-breakpoint
CREATE POLICY notifications_log_admin_select ON public.notifications_log FOR SELECT TO authenticated USING ((SELECT public.is_admin()));
--> statement-breakpoint
INSERT INTO public.automations (key, "group", trigger, channel_priority, template, enabled) VALUES
  ('booking_received', 'customer', 'booking.created', '["sms"]', 'Kịch Bản Sát: đã nhận yêu cầu {{code}} cho {{scenario}} tại {{location}} lúc {{startAt}}. Tiệm sẽ liên hệ xác nhận lịch và các lựa chọn thêm.', false),
  ('booking_confirmed', 'customer', 'booking.confirmed', '["sms"]', 'Kịch Bản Sát: lịch {{code}} đã được xác nhận. {{scenario}} tại {{location}}, {{startAt}}. Cần hỗ trợ, vui lòng gọi tiệm.', false),
  ('session_exported', 'customer', 'session.exported', '["sms"]', 'Kịch Bản Sát: ca {{code}} đã chốt. {{scenario}} tại {{location}}, {{startAt}}. Người chơi: {{playerCount}}. NPC/trang phục (nếu yêu cầu) tiệm sẽ xác nhận riêng.', false),
  ('reminder_24h', 'customer', 'reminder.24h', '["sms"]', 'Kịch Bản Sát nhắc lịch {{code}}: {{scenario}} tại {{location}}, {{startAt}}. Vui lòng liên hệ tiệm nếu cần đổi lịch.', false),
  ('reminder_1h', 'customer', 'reminder.1h', '["sms"]', 'Kịch Bản Sát: ca {{code}} bắt đầu lúc {{startAt}} tại {{location}}. Hẹn gặp bạn!', false),
  ('session_summary_t3h', 'staff', 'reminder.3h', '["telegram"]', 'Ca {{code}} · {{scenario}} · {{location}} · {{startAt}} · {{playerCount}} khách. Mở portal để xem thông tin vận hành.', false)
ON CONFLICT (key) DO NOTHING;
