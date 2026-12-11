# M5 · Thông báo và nhắc lịch

## Quyết định kỹ thuật đang áp dụng

- Outbox giao việc at-least-once; mỗi sự kiện có `dedupe_key`; handler dùng khóa idempotency ổn định.
- Kênh nội bộ là Telegram theo quyết định Q-3. Customer reminder dùng SMS CSKH qua eSMS sau khi có tài khoản, API key, Brandname và mẫu được duyệt.
- Không dùng Messenger `CONFIRMED_EVENT_UPDATE`: Meta đã thông báo từ 27/04/2026 sẽ trả lỗi cho tag này. Messenger chỉ được tích hợp cho tin phản hồi trong cửa sổ tiêu chuẩn hoặc use case được cho phép.
- Mặc định automation mới tắt; bật sau khi kiểm tra credentials và mẫu tin. Không đặt giá, hotline, tài khoản ngân hàng hoặc địa chỉ giả vào nội dung.

## Đã làm trong phần code hiện tại

- Bảng `automations`, `notifications_log`, khóa dedupe của outbox và RLS admin; catalog ban đầu được tạo ở trạng thái tắt.
- Port kênh gửi SMS/Telegram và adapter eSMS CSKH / Telegram Bot API; biến môi trường chỉ có tên, không có khóa thật.
- Giao diện admin xem log, sửa mẫu, bật/tắt; không cho bật nếu kênh mẫu chưa có cấu hình.
- Dispatch nhận sự kiện tạo booking, xác nhận booking, xuất ca; scheduler queue T−24h/T−1h/T−3h với khóa chống tạo trùng.
- Mẫu tin chỉ dùng dữ liệu booking/slot thật; yêu cầu NPC/trang phục được báo là cần tiệm xác nhận, không tự sinh phí.

## Còn phải làm

- Hoàn thiện kiểm soát retry/fallback và concurrency trong log; kiểm thử tiến trình chết giữa lúc provider nhận tin và lúc outbox đánh dấu hoàn tất.
- Thêm nhắc admin T−12h/T−2h booking chưa được liên hệ, endpoint callback eSMS và thông báo dead-letter trong Telegram.
- Bổ sung link `m.me` và phản hồi Messenger trong đúng cửa sổ; webhook xác thực, nối PSID theo referral sau khi Meta App được cấu hình.
- Cấu hình Telegram Bot/nhóm và eSMS Brandname/mẫu CSKH; chỉ test gửi sau khi có credentials và được duyệt.
- Chạy integration test retry/crash/idempotency trên DB dev, kiểm tra callback trạng thái cuối từ eSMS và chính sách lưu số điện thoại/log.

## Tài liệu nhà cung cấp đã kiểm tra

- Meta Messenger Platform: tag `CONFIRMED_EVENT_UPDATE`, `ACCOUNT_UPDATE`, `POST_PURCHASE_UPDATE` bị từ chối từ 27/04/2026.
- eSMS CSKH: endpoint `SendMultipleMessage_V4_post_json`, cần ApiKey, SecretKey, Brandname đã đăng ký, `SmsType=2`; `CodeResult=100` chỉ xác nhận đã nhận yêu cầu, không chứng minh SMS đến máy người nhận. `RequestId` hỗ trợ chống trùng 24 giờ.
- Telegram Bot API: gửi nhóm bằng `sendMessage` với `chat_id` và `text`.
