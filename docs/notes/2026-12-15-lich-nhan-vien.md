# Lịch nhân viên và quản lý ảnh trên bản thử

## Đăng ký giờ rảnh

Vào [Đăng ký ca](<PREVIEW_SITE_URL>/nhan-vien/dang-ky-ca) bằng tài khoản người dẫn hoặc trực page được gán cơ sở. Chọn tuần, cơ sở, rồi bấm ô của mình. Trên điện thoại, bấm thứ ở hàng trên để đổi ngày.

- Chọn Sáng, Chiều, Tối hoặc nhập giờ riêng. Nếu dẫn đến 00:30 hôm sau, chọn Tối rồi đổi ô Đến thành 00:30. Dấu +1 nghĩa là qua ngày hôm sau.
- Chọn thêm các ngày trong tuần để áp dụng cùng lịch. Khi lưu, giờ và ghi chú mới sẽ thay thế lịch của những ngày đã chọn.
- Muốn rút, mở từng ngày và bấm Rút đăng ký. Lịch rảnh khóa lúc 23:59 ngày trước theo giờ Việt Nam. Nhờ quản lý sửa sau giờ khóa.
- Chỉ quản lý và người đăng ký thấy ghi chú. Đồng nghiệp cùng cơ sở xem được khoảng giờ rảnh.
- Xem [Ca của tôi](<PREVIEW_SITE_URL>/nhan-vien) để kiểm tra ca được phân công. Rút giờ rảnh không hủy ca đã xếp.

## Xếp ca

Vào [Xếp ca](<PREVIEW_SITE_URL>/admin/xep-ca). Chọn cơ sở và tuần. Dùng Lịch khối để xem theo ngày hoặc Bảng tính để so sánh từng người. Bảng cuộn ngang trên điện thoại.

1. Bấm ca chơi. Chọn kịch bản, DM, phòng, rồi Lưu phân công. Ưu tiên DM báo rảnh và có dẫn hồ sơ. Kiểm tra lại nếu ai đó chưa báo rảnh. Người khách đã yêu cầu phải được giữ nguyên.
2. Bấm Chi tiết, cọc và xuất ca để kiểm tra các điều kiện trước khi xuất.
3. Với nhân viên trực page, bấm Xếp trực trong ô ngày tương ứng và lưu khung giờ. Nếu trực qua đêm, chia thành hai ngày.
4. Nếu thiếu ca, mở Lịch mở bán. Nếu thiếu nhân viên, mở Nhân viên rồi chọn đúng cơ sở và vai trò.

## Ảnh trên website

Vào [Website](<PREVIEW_SITE_URL>/admin/noi-dung), mở hồ sơ cần sửa. Sáu poster có sẵn đi kèm ảnh minh họa riêng trên trang chi tiết. Khi dùng ảnh ngoài qua liên kết HTTPS, một ảnh sẽ dùng cho cả hai vị trí. Kiểm tra cả hai khung trước khi lưu bản nháp, xem trước và đăng thay đổi. Dùng Hoàn tác lần đăng gần nhất nếu cần. Bản thử chưa cấu hình dịch vụ xử lý tệp tải trực tiếp.

Chỉ dùng tài khoản thử để kiểm tra. Khi xong, quản lý có thể khóa tài khoản này trong mục Nhân viên.

> `<PREVIEW_SITE_URL>` là địa chỉ Worker kichbansat-preview, `<KBS_PREVIEW_URL>` là Worker kbs-preview. Cả hai nằm trong `.env.local` (PREVIEW_SITE_URL, KBS_PREVIEW_URL), không ghi vào repo vì chứa subdomain của tài khoản Cloudflare.
