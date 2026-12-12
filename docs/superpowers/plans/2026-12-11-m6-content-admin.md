# M6 · Quản trị nội dung và publish

## Đã triển khai cục bộ

- CMS admin cho hồ sơ, bản tin, trang nội dung, FAQ, cơ sở và thông tin quán; có tạo mới các loại nội dung, sửa dữ liệu, metadata SEO và alt.
- Mỗi nội dung có một bản nháp riêng; trang công khai chỉ đổi khi admin bấm “Đăng thay đổi”. Publish tạo revision trước/sau, audit actor, revalidate tag `content` ngay; có thể hoàn tác lần publish gần nhất.
- Bản nháp có chế độ xem trước chỉ dành cho admin, diff cũ → mới có nhãn tiếng Việt; khi đổi giá hồ sơ, cảnh báo số lượt đặt chỗ tương lai chưa huỷ.
- Nội dung body chỉ được lưu thành paragraph blocks và render bằng React text nodes; không chấp nhận HTML/JS.
- CMS và revision tables bật RLS; chỉ admin được đọc/ghi. Migrations 0019/0020 tạo schema và policy.
- `/[info]` phục vụ trang nội dung đã publish ngoài hai trang tĩnh ban đầu; sitemap lấy thêm published content pages.
- Đăng/hoàn tác kiểm tra slug trùng trước khi ghi và trả lại lỗi ngay trên màn sửa.
- Form hồ sơ/bản tin tải bản gốc JPG/PNG/WebP qua signed URL vào bucket riêng `media-uploads`; Worker đọc kích thước từ header trước khi Photon giải mã, giới hạn tối đa 16 MP, xử lý từng ảnh để giữ dưới giới hạn bộ nhớ 128 MB, Photon resize và `@jsquash/webp` mã hoá WebP lossy 480/960/1600 vào `public-media`. App đánh dấu ảnh `ready` trước khi xoá bản gốc để có thể thử lại nếu Storage lỗi; thư viện admin giữ 12 ảnh gần nhất. Migrations 0021/0025 tạo bảng, RLS admin và hai bucket.

## Trạng thái kiểm thử

- Đã gửi request xử lý ảnh có chữ ký hợp lệ vào Worker local kết nối Supabase dev: request thiếu chữ ký trả 401, request hợp lệ tạo ba biến thể WebP, URL ảnh public trả 200 và object thử nghiệm được dọn. Unit test WASM và Wrangler dry-run bundle cũng qua. E2E Playwright chạy trọn đăng nhập → lưu nháp → publish → xác nhận trang chủ/hồ sơ cập nhật → undo và xác nhận nội dung cũ trở lại; fixture được dọn sau lượt chạy. Đã kiểm tra signed upload UI trên preview Cloudflare local bằng PNG thử 1×1: ảnh thành trạng thái `ready`, URL WebP xuất hiện trong form và dữ liệu thử được dọn; chưa kiểm tra mobile. Worker production cần `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `MEDIA_PROCESSOR_SECRET`; app cần `MEDIA_PROCESSOR_URL` và cùng secret.
- Photon được giữ ngoài bundle Next vì Next 16/Turbopack hiện không phân tích entry Workerd `.wasm` của gói này ổn định; xử lý ảnh chạy ở Worker riêng.
- Integration suite RLS và service-level publish/rollback trên Supabase dev qua. E2E xác nhận cache khách cập nhật ngay sau publish và rollback; UI signed upload desktop đã qua trên preview local; còn kiểm tra responsive mobile.
- Cân nhắc thêm trang nội dung vào điều hướng/footer khi admin cần.
- Dữ liệu thật/ảnh có quyền sử dụng vẫn do chủ quán nhập và xác nhận; không có seed giả để lấp trang.
