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
- Dispatch nhận sự kiện tạo booking, xác nhận booking, xuất ca; scheduler queue T−24h/T−1h/T−3h với khóa chống tạo trùng. T−12h/T−2h nhắc nội bộ booking `awaiting_contact` qua Telegram đã được thêm; nếu booking được xác nhận/huỷ sau lúc enqueue thì dispatch bỏ qua.
- Outbox terminal `dead` tạo một event alert riêng trong cùng transaction; notifier dùng Telegram, retry độc lập và không gửi nội dung booking hay lỗi provider ra nhóm. Integration tests trên DB dev xác nhận drain đồng thời, idempotency, lease recovery, retry có giới hạn và dead-letter. Test provider-crash mô phỏng provider đã nhận tin nhưng worker mất claim trước khi ghi kết quả; lần giao lại dùng cùng idempotency key để provider dedupe.
- Mẫu tin chỉ dùng dữ liệu booking/slot thật; yêu cầu NPC/trang phục được báo là cần tiệm xác nhận, không tự sinh phí.

## Còn phải làm

- Tiếp tục kiểm tra retry/fallback thực tế của từng provider và concurrency khi ghi log; không thể đảm bảo exactly-once ở phía provider nếu provider không hỗ trợ idempotency key.
- Đã thêm endpoint HTTPS GET callback eSMS; callback URL mang token ngẫu nhiên tối thiểu 32 ký tự theo phê duyệt, token được so sánh constant-time và không ghi vào log ứng dụng. Liên kết `SMSID` để ghi trạng thái cuối vào nhật ký gửi. Cần cấu hình `NEXT_PUBLIC_SITE_URL` HTTPS, `ESMS_CALLBACK_TOKEN` và chạy migration 0028 trên dev trước khi thử provider.
- Bổ sung link `m.me` và phản hồi Messenger trong đúng cửa sổ; webhook xác thực, nối PSID theo referral sau khi Meta App được cấu hình.
- Cấu hình Telegram Bot/nhóm và eSMS Brandname/mẫu CSKH; chỉ test gửi sau khi có credentials và được duyệt.
- Kiểm tra callback trạng thái cuối với provider thật và rà chính sách lưu số điện thoại/log. Telegram/eSMS credentials đang thiếu; không bật automation trước khi có tài khoản, Brandname và mẫu tin được duyệt.

## Tài liệu nhà cung cấp đã kiểm tra

- Meta Messenger Platform: tag `CONFIRMED_EVENT_UPDATE`, `ACCOUNT_UPDATE`, `POST_PURCHASE_UPDATE` bị từ chối từ 27/04/2026.
- eSMS CSKH: endpoint `SendMultipleMessage_V4_post_json`, cần ApiKey, SecretKey, Brandname đã đăng ký, `SmsType=2`; `CodeResult=100` chỉ xác nhận đã nhận yêu cầu, không chứng minh SMS đến máy người nhận. `RequestId` hỗ trợ chống trùng 24 giờ.
- Telegram Bot API: gửi nhóm bằng `sendMessage` với `chat_id` và `text`.
