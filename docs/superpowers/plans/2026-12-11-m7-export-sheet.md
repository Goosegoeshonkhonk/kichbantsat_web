# M7 · Xuất CSV và đồng bộ Google Sheets

## Đã triển khai cục bộ

- Trang admin `/admin/xuat-du-lieu` tải CSV cho đặt chỗ và ca đã xuất trong khoảng ngày tối đa 92 ngày, tính theo ngày Việt Nam.
- File có BOM UTF-8, CRLF, quote mọi ô và thêm dấu nháy trước giá trị có thể bị spreadsheet hiểu là công thức.
- Route yêu cầu quyền admin, trả `no-store`, và ghi người xuất, entity, khoảng ngày, số dòng vào `export_log`.
- Dữ liệu gồm thông tin khách và điện thoại; chỉ admin có quyền tải.

## Còn lại

- Schema hiện chưa có payroll, reviews hoặc groups nên chưa xuất được các tab đó.
- Google Apps Script cần URL endpoint và shared secret do chủ dự án cấu hình; chưa tạo/ghi credentials và chưa bật đồng bộ.
- Thiết kế endpoint `doPost` idempotent theo mã nội bộ, xác thực HMAC/timestamp, outbox retry, log lỗi và đối soát nightly trước khi nối Sheet thật.
- Thêm integration test với DB dev và kiểm tra CSV mở đúng trong Google Sheets/Excel.

## Phụ thuộc trước khi bật đồng bộ

- Tạo Google Sheet với tab/cột đã chốt và triển khai Apps Script.
- Cấu hình `SHEETS_WEBHOOK_URL` và secret ở runtime; không commit secrets.
- Quyết định cột ghi ngược hiện có trong schema (ghi chú vận hành, điều chỉnh và trạng thái lương) sau khi xây các bảng tương ứng.
