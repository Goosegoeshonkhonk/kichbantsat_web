# M6 · Quản trị nội dung và publish

## Đã triển khai cục bộ

- CMS admin cho hồ sơ, bản tin, trang nội dung, FAQ, cơ sở và thông tin quán; có tạo mới các loại nội dung, sửa dữ liệu, metadata SEO và alt.
- Mỗi nội dung có một bản nháp riêng; trang công khai chỉ đổi khi admin bấm “Đăng thay đổi”. Publish tạo revision trước/sau, audit actor, revalidate tag `content` ngay; có thể hoàn tác lần publish gần nhất.
- Bản nháp có chế độ xem trước chỉ dành cho admin, diff cũ → mới có nhãn tiếng Việt; khi đổi giá hồ sơ, cảnh báo số lượt đặt chỗ tương lai chưa huỷ.
- Nội dung body chỉ được lưu thành paragraph blocks và render bằng React text nodes; không chấp nhận HTML/JS.
- CMS và revision tables bật RLS; chỉ admin được đọc/ghi. Migrations 0019/0020 tạo schema và policy.
- `/[info]` phục vụ trang nội dung đã publish ngoài hai trang tĩnh ban đầu; sitemap lấy thêm published content pages.
- Đăng/hoàn tác kiểm tra slug trùng trước khi ghi và trả lại lỗi ngay trên màn sửa.
- Form hồ sơ/bản tin tải JPG/PNG/WebP trực tiếp qua signed URL vào bucket `public-media`; UI tạo WebP 480/960/1600, giới hạn 10 MB và giữ 12 ảnh gần nhất để dùng lại. Migration 0021 tạo bảng `media`, RLS admin và bucket public chỉ nhận WebP.

## Còn phải hoàn thiện

- Xác nhận migration 0021 và signed upload thật trên Supabase dev. Bản hiện tại mã hoá lại ảnh trong trình duyệt admin; trước production cần chuyển tái mã hoá/kiểm tra magic bytes sang processor phía server/Workers để không tin dữ liệu do client gửi.
- Kiểm thử integration RLS, publish/cache invalidation, rollback và thay đổi giá trên Supabase dev; kiểm tra trực quan ở mobile/desktop.
- Cân nhắc thêm trang nội dung vào điều hướng/footer khi admin cần.
- Dữ liệu thật/ảnh có quyền sử dụng vẫn do chủ quán nhập và xác nhận; không có seed giả để lấp trang.
