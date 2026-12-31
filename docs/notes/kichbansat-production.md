# Nhật ký cập nhật Kịch Bản Sát

Phạm vi từ commit `1844d90` trên nhánh `nhap-vai`. Bản Cloudflare đã kiểm tra có mã `c2d7e81b-4ce5-46bd-af38-f33d0940ae0d`.

## Thay đổi cho khách

- [Trang chủ](https://kichbansat.vn/) và [kho kịch bản](https://kichbansat.vn/kich-ban) cập nhật bố cục thẻ hồ sơ, nhãn, ảnh bìa, lối tắt trên điện thoại và hiệu ứng khi xem kịch bản.
- [Bảng kinh điển](https://kichbansat.vn/bang-xep-hang?bang=kinh-dien) giữ thứ tự 40 hạng và ngày phát hành. Trang chủ hiển thị ba hạng đầu trên một hàng ở màn hình rộng và ba dòng ở điện thoại. Mỗi ảnh bìa và tên trong top 3 dẫn đến hồ sơ tương ứng. Cả hai nơi đều ẩn doanh thu. Dữ liệu gốc vẫn nằm trong `ui/classics.json`.
- [Đặt lịch](https://kichbansat.vn/dat-lich) nhận kịch bản từ đường dẫn hồ sơ, cập nhật tìm kiếm và ảnh thu nhỏ theo lựa chọn. Bộ ảnh cục bộ có 36 ảnh bìa và 72 ảnh thu nhỏ. Quy tắc lưu đệm cho ảnh menu nằm trong `public/_headers`.
- Ghép kèo phân biệt chủ kèo và người tham gia, bổ sung thông tin liên hệ qua điện thoại, Zalo, Messenger hoặc email. Phiếu giữ chỗ và màn hình quản lý ca được cập nhật cùng luồng này.

## Quản trị và vận hành

- Trình sửa hồ sơ cho phép thay ảnh bìa và chỉnh tên, mô tả, giá ngày và tối, số người, độ tuổi, thời lượng, độ khó và mức kinh dị ngay trong bố cục hồ sơ.
- Có thể chọn mưa, cánh hoa, lá bay, tuyết, pháo hoa hoặc tắt hiệu ứng. Cấu hình nhập từ JSON được kiểm tra trong `contracts/effect.ts`.
- Cấu hình Worker chính dùng tên miền `kichbansat.vn`. Worker xử lý ảnh thử nghiệm có cấu hình riêng tại `workers/media-processor/wrangler.preview.jsonc`.
- Khi dựng môi trường mới, kiểm tra lịch sử cập nhật cơ sở dữ liệu trước khi chạy các migration còn thiếu theo thứ tự. `0038` thêm hiệu ứng, `0039` thêm quyền quản lý kèo và `0040` thêm kênh liên hệ, trạng thái đóng và ghi chú kèo. Xem [hướng dẫn triển khai](../runbooks/trien-khai-production.md).

## Kết quả kiểm tra lần cập nhật bảng xếp hạng

- Kiểm tra kiểu dữ liệu, 237 kiểm thử đơn vị trong 40 tệp, build và kiểm tra triển khai Cloudflare đều đạt.
- Trên preview đã kiểm tra bảng đầy đủ. Trên production đã kiểm tra cả trang chủ và bảng đầy đủ ở ba chiều rộng dưới đây. Cả ba ảnh tải được, có ba liên kết hồ sơ, đủ 40 hạng, không có doanh thu hiển thị và không tràn ngang.

| Chiều rộng | Chiều cao mục kinh điển trên trang chủ | Bố cục |
| --- | --- | --- |
| 320 px | 244 px | 3 dòng |
| 390 px | 244 px | 3 dòng |
| 1440 px | 122 px | 1 hàng |

Cloudflare có cảnh báo về `DOQueueHandler` khi triển khai. Lần kiểm tra giao diện này chưa xác nhận hoạt động của hàng đợi. Khi sửa luồng quản trị hoặc ghép kèo, cần thử lại trên dev việc tải ảnh, lưu nháp, xuất bản, hoàn tác và duyệt người tham gia.
