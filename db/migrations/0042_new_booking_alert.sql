-- Custom SQL migration file, put your code below! --
-- No guest name or phone: the message goes to a group chat, the staff open the booking to see them.
INSERT INTO public.automations (key, "group", trigger, channel_priority, template, enabled) VALUES
  ('booking_new', 'staff', 'booking.created', '["telegram"]', 'Khách mới đặt: {{code}} · {{scenario}} · {{playerCount}} người · {{location}}, {{city}} · {{startAt}}. Mở portal để liên hệ khách.', false)
ON CONFLICT (key) DO NOTHING;
