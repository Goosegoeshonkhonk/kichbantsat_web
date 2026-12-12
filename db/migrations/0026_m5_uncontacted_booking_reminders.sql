-- Custom SQL migration file, put your code below! --
INSERT INTO public.automations (key, "group", trigger, channel_priority, template, enabled) VALUES
  ('booking_contact_12h', 'staff', 'booking.contact.12h', '["telegram"]', 'Còn 12 giờ: booking {{code}} · {{scenario}} · {{location}} · {{startAt}} vẫn đang chờ liên hệ. Mở portal để xử lý.', false),
  ('booking_contact_2h', 'staff', 'booking.contact.2h', '["telegram"]', 'Còn 2 giờ: booking {{code}} · {{scenario}} · {{location}} · {{startAt}} vẫn đang chờ liên hệ. Mở portal để xử lý ngay.', false)
ON CONFLICT (key) DO NOTHING;
