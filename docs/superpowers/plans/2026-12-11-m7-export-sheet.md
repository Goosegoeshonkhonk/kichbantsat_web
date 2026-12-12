# M7 · Xuất CSV và đồng bộ Google Sheets

## Đã triển khai cục bộ

- Trang admin `/admin/xuat-du-lieu` tải CSV cho đặt chỗ và ca đã xuất trong khoảng ngày tối đa 92 ngày, tính theo ngày Việt Nam.
- File có BOM UTF-8, CRLF, quote mọi ô và thêm dấu nháy trước giá trị có thể bị spreadsheet hiểu là công thức.
- Admin chọn được một cơ sở hoặc tất cả cơ sở cho mỗi lần xuất; điều kiện lọc được áp dụng cho cả CSV đặt chỗ và ca đã xuất, tên file có slug cơ sở và `export_log.location_id` lưu lại phạm vi đã chọn.
- Route yêu cầu quyền admin, trả `no-store`, và ghi người xuất, entity, khoảng ngày, số dòng vào `export_log`.
- Dữ liệu gồm thông tin khách và điện thoại; chỉ admin có quyền tải.

## Còn lại

- Schema hiện chưa có payroll, reviews hoặc groups nên chưa xuất được các tab đó.
- Google Apps Script receiver, HMAC/timestamp verification, deterministic upsert, script lock, formula escaping, payload limits, and setup/privacy notes are implemented locally. It has not been copied into a live Apps Script project.
- Booking create/confirm/cancel, deposit, deposit exemption, and session export now enqueue entity IDs transactionally when `SHEETS_SYNC_ENABLED=1`. Cron drains the Sheets handler with the existing leased outbox retry/idempotency contract. Customer details are queried only at delivery time.
- A dedicated `sheet_sync_log` records outbound attempts/errors and deduplicates inbound edit event IDs; the export admin page shows the last 50 results. Nightly reconciliation queues deterministic upserts for bookings and sessions from the preceding 90 days.
- The bounded `bookings.internal_note` field, audit trail, HMAC-protected `/api/webhooks/sheets` endpoint, and Apps Script installable edit handler implement AC-10 locally. Only notes can update the website; phone edits are restored to the canonical website value, and booking/payment fields remain read-only.
- The feature remains off by default. No Sheet, endpoint URL, or shared secret has been chosen or configured, so no customer data has been sent externally.
- Integration test for CSV location filters on the dev DB has passed. Still needed: test the script in an owner-approved Sheet and verify an actual synchronized row before enabling it.

## Phụ thuộc trước khi bật đồng bộ

- Choose a business-owned Google Sheet, approve its editors and retention, then deploy Apps Script and install its edit trigger.
- Cấu hình `SHEETS_WEBHOOK_URL` và secret ở runtime; không commit secrets.
- Apply local migrations 0030–0031 to the intended database after reviewing them; do not enable the feature before the `bookings.internal_note` and `sheet_sync_log` schema exist.
- Cập nhật chính sách bảo mật để nêu rõ Sheet nhận tên, số điện thoại, booking, lịch, cơ sở, dịch vụ thêm và tiền cọc.
- Other writable fields (adjustments/payroll state) stay out of scope until their business rules and schema exist.
