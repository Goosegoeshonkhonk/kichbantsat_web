# X Kịch Bản Sát · Từ khám phá đến một bàn chơi

Cập nhật ngày 14/12/2026. Phần bổ sung cho [mục tiêu phát hành](2026-12-13-san-sang-production.md). [Prototype](../../../prototype/exports/kbs-nhap-vai.html) minh họa bằng dữ liệu cục bộ. Không dùng các tên DM, ca, nhận xét, thứ hạng hay ảnh chân dung mẫu làm dữ liệu kinh doanh.

## 1. Trải nghiệm đã chọn

- Khách không cần đăng nhập. Bỏ Đã lưu. Trang chủ B dùng tranh chuyển cảnh tối đa 5 hồ sơ mỗi tuyển tập, desktop một thẻ mỗi màn hình. Tab chữ gạch đỏ di chuyển theo vị trí. Vào bộ sưu tập A rồi mở hồ sơ riêng. Đèn đọc sách sáng nhẹ quanh con trỏ hoặc điểm chạm, mọi thao tác đều dùng được khi tắt hiệu ứng.
- Chọn thành phố một lần. Dùng cùng cơ sở cho kho hồ sơ, DM và ghép kèo. Hà Nội có Trần Đại Nghĩa và Nguyễn Chí Thanh. Đổi thành phố xóa chi nhánh, ca và DM không hợp lệ. Dữ liệu địa điểm lấy từ cơ sở hoạt động, không công khai phòng. Vẫn truy cập được hồ sơ qua link khi địa phương đó chưa có lịch.
- Hướng dẫn tân thủ có lối vào riêng, từ tư vấn 0–2 kịch bản và khi chọn lần đầu đặt. Bốn bước gồm chọn chuyện, nhận vai, tìm manh mối và kết thúc theo luật từng trò. DM hướng dẫn tại bàn.
- Hồ sơ gồm một H1, mô tả không lộ đáp án, gợi ý nhóm phù hợp, thời lượng, số người, giá, độ tuổi, độ khó và mức sợ. Bên dưới có đánh giá, DM tủ và DM khác, lời bình của từng DM, thứ hạng hai thị trường, cơ sở và câu hỏi trước khi chơi. Thanh cố định Ghép team và Đặt lịch mang theo hồ sơ. Không ép kết nối hai ghi chú.

## 2. Công việc theo thứ tự phụ thuộc

| Đợt | Dữ liệu và hành vi | Bằng chứng nghiệm thu |
| --- | --- | --- |
| A · Nội dung và địa điểm | Dùng liên kết kịch bản – cơ sở hiện có, thêm hồ sơ DM công khai riêng với tài khoản nhân viên. Mỗi DM có tên hiển thị, ảnh được phép dùng, phong cách, chi nhánh, các hồ sơ có thể dẫn, cờ DM tủ và lời bình theo hồ sơ. Chỉ lấy trường cho phép. | Gỡ DM hoặc đóng cơ sở không còn xuất hiện trên danh sách, kết quả tìm kiếm và lịch. Kiểm tra không lộ số điện thoại, tên đăng nhập, phân ca nội bộ. |
| B · Biên tập | Mở rộng site_settings bằng ba giá trị, nhãn, thời điểm đối soát, nguồn và trạng thái hiển thị. Mẫu 10k ca chơi, 1+ triệu lượt khách, gần 10 năm hoạt động cần xác minh riêng khoảng đo và cách tính trước khi đăng. Hai bài Kịch Bản Sát là gì và X Kịch Bản Sát dùng content_pages. | Chỉ admin sửa, xem trước, đăng, hoàn tác qua bản nháp và lịch sử hiện có. Xóa cache nội dung sau khi đăng. Không dùng localStorage cho CMS thật. |
| C · Đánh giá và bảng hạng | Nhận xét theo kịch bản hoặc DM gắn ca đã chơi, duyệt trước khi hiển thị, lọc tiết lộ nội dung, cho phép gỡ. Bảng hạng lưu thị trường, kỳ, ngày đầu và cuối, nguồn, phương pháp, hạng, mã kịch bản, thời điểm cập nhật. | So khớp trang hồ sơ và bảng tổng ở 8 tổ hợp. Hạng 1 ở giữa, 2 bên trái, 3 bên phải. Không tự thêm hạng khi thiếu dữ liệu. |
| D · Đặt với DM | Lọc DM theo hội đủ cơ sở, hồ sơ, thời gian và tình trạng làm việc. Chọn Tiệm xếp hoặc chỉ định. Tách người khách muốn đặt với người đã được phân ca. Nếu người dẫn thay đổi, thông báo để khách chọn lại. | Kiểm tra lại khi ghi, khóa giao dịch để tránh trùng ca, tính cả thời lượng và thời gian chuyển ca. Hai khách cùng chọn một DM ở hai cơ sở cùng giờ chỉ một yêu cầu có thể được xác nhận. |
| E · Ghép kèo | Dùng ca thật và số chỗ hiện có. Thêm kèo gắn ca, thành viên theo nhóm, số người, kênh liên hệ riêng, mã tra cứu, trạng thái và hạn chốt. Lọc chi nhánh và kịch bản, sắp xếp sớm nhất, ít chỗ thiếu nhất hoặc tên A–Z. | Vào kèo cuối đồng thời, gửi lại, rút nhóm, quá hạn, hủy ca, chuyển chi nhánh và hết chỗ. Đồng bộ hàng chờ nhân viên, thông báo qua outbox và truy vấn lại trước khi gửi. |
| F · Đưa lên website | Chuyển các trang demo sang Next.js, render nội dung chính từ máy chủ, kiểm tra Worker và ngân sách hiệu năng trong mục tiêu chính. | Kiểm thử điện thoại thật, bàn phím, giảm chuyển động, quay lại, liên kết trực tiếp và bản build có tên miền chuẩn. |

## 3. Quy tắc dữ liệu cần chốt khi vận hành

- Bảng Việt Nam chỉ ghi phạm vi của X nếu dùng số ca tại tiệm. Gọi là bảng toàn thị trường khi có nguồn đại diện và quyền sử dụng. Trung Quốc cần nguồn được phép nhập, ánh xạ tên gốc sang tên phát hành. Chưa có nguồn thì hiện chưa có dữ liệu. Không dùng số liệu trong mẫu hoặc suy thứ hạng từ badge Đang hot.
- Kỳ ngày, tháng, quý, năm theo lịch địa phương của nguồn. Lưu mốc đầu bao gồm, mốc cuối loại trừ, múi giờ và thời điểm tính. Không cộng thứ hạng ngày thành hạng tháng. Kiểm tra trùng mã, trùng hạng, thiếu kỳ, cuối tháng, giao năm. Admin xem trước và duyệt từng lần nhập.
- Kèo nhận nhóm nhỏ hơn số người tối thiểu của cả bàn. Không giảm điều kiện tối thiểu của đặt nguyên nhóm. Một nguồn sức chứa chung cho cả hai luồng. Không giữ chỗ hai lần khi chuyển kèo đủ người thành ca. Ngừng nhận khi đủ chỗ hoặc tới hạn. Mốc 30 phút trong ảnh chỉ là đề xuất. Xác nhận với tiệm quy tắc cọc, hủy, thông báo và quyền xem liên hệ trước khi mở bán.
- Khách thấy kịch bản, cơ sở, giờ, số người đã có và còn thiếu. Chỉ nhân viên có quyền theo cơ sở mới xem liên hệ. Không ghi liên hệ vào URL, sitemap, log công khai hay dữ liệu đánh giá. Không có yêu cầu đăng nhập cho khách.

## 4. Google và tên miền thật

1. Khi build production, đặt NEXT_PUBLIC_SITE_URL bằng origin HTTPS chính thức, không kèm đường dẫn. Giữ trống ở môi trường thử. Build lại sau mỗi lần đổi tên miền. Bật HTTPS, chuyển hướng vĩnh viễn các tên phụ về tên chính giữ đường dẫn. Không phục vụ bản build production trên tên miền thử mở công khai.
2. Đã chuẩn bị canonical, Open Graph, WebSite và Organization, robots và sitemap cho các trang công khai hiện có. Kiểm tra /, /kich-ban, /kich-ban/{slug}, /co-so, /co-so/{slug}, /tin-tuc, /tin-tuc/{slug}, /hoi-dap và trang CMS đã đăng. Trang trống, bản nháp, form đặt lịch, mã giữ chỗ, tra cứu và portal không được lập chỉ mục. Dùng noindex và kiểm soát truy cập cho nội dung riêng.
3. Khi đã có trang thật, thêm /ghep-keo, /doi-ngu-dm, /doi-ngu-dm/{slug}, /huong-dan-tan-thu và /bang-xep-hang vào sitemap theo trạng thái đăng. Dùng liên kết HTML, tiêu đề riêng, nội dung độc lập và URL chuẩn. Các tổ hợp lọc không tạo hàng loạt trang trùng. Không index từng kèo ngắn hạn. Chỉ thêm BreadcrumbList và LocalBusiness từ nội dung đã xác minh. Không gửi dữ liệu đánh giá mẫu cho Google.
4. Sau khi gắn domain, chạy Node 24 với `node scripts/check-public-seo.mjs https://ten-mien-cua-tiem`. Kiểm tra HTTP 200, HTTPS, sitemap đúng host, HTML, H1, canonical và noindex. Kiểm tra thủ công ảnh chia sẻ, 404 khi ẩn hồ sơ, chuyển hướng và nội dung không cần JS. Xác minh quyền tên miền trong Search Console, gửi sitemap.xml và kiểm tra URL đại diện. Theo dõi lỗi thu thập sau phát hành.
5. Đối chiếu hướng dẫn Google về [URL chuẩn](https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls), [sitemap](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap) và [noindex](https://developers.google.com/search/docs/crawling-indexing/block-indexing). Các bước trên giúp Google tìm và hiểu trang. Không cam kết thời điểm xuất hiện hay vị trí tìm kiếm.
