# Kiểm tra web X Kịch Bản Sát ngày 14/12/2026

**Chưa mở bán.** Bản Next.js trong thư mục làm việc đã được đóng gói thành Worker chạy thử trên máy. Chưa push, chưa thay đổi Supabase dùng chung, chưa triển khai lên tên miền thật. Đối chiếu [mục tiêu production](../superpowers/plans/2026-12-13-san-sang-production.md) và [khám phá, ghép kèo, SEO](../superpowers/plans/2026-12-13-kham-pha-ghep-keo-seo.md).

## Những luồng có thể kiểm tra

| Khu vực | Hành vi hiện tại | Giới hạn |
| --- | --- | --- |
| Trang chủ và kho hồ sơ | Ba bộ Mới ra, Đang hot, Dễ nhập môn. Mỗi thẻ có tên kịch bản, tranh giữ tỷ lệ. Trang chi tiết có giá, số người, thời lượng, cơ sở, lời bình DM, đánh giá và nút ghép nhóm, đặt lịch. | Sáu tranh và gợi ý nối dây gắn theo mã hồ sơ. Cần duyệt nội dung và quyền dùng ảnh. Những hồ sơ khác dùng ảnh bìa hoặc tranh dự phòng. |
| /tu-van | Gợi ý tối đa ba hồ sơ theo gu, ưu tiên bộ nhập môn với nhóm mới. Loại hồ sơ đã chơi và giữ giới hạn tuổi đã khai báo, độ sợ, giá, thời lượng, số người. Hiện giá theo buổi phù hợp. | Gợi ý dựa trên thông tin kịch bản. Khách xem ca trống ở bước đặt lịch. |
| /ghep-keo | Gắn từng nhóm với ca và mã đặt chỗ. Lọc cơ sở, kịch bản và sắp xếp theo giờ, số còn thiếu hoặc tên. Khóa ca khi ghi. Hủy một yêu cầu đang chờ sẽ trả lại số chỗ. | Tạm dừng nhận khi đầy hoặc trước giờ chơi 30 phút. Tiệm cần chốt hạn, cọc, quyền rút nhóm, quy trình khi thiếu người sau xác nhận và thông báo tự động. |
| /doi-ngu-dm và /dat-lich | Cơ sở, kịch bản, hồ sơ công khai và quyền dẫn phải khớp. Có thể chọn Tiệm xếp DM hoặc chỉ định DM đã phân ca. Kiểm tra lại khi ghi và khi xác nhận. | Trang từng DM dùng mã hồ sơ công khai và được đưa vào sitemap. Chưa tự gửi đề nghị chọn lại khi đổi DM. |
| /dat-cho/[code] | Liên kết riêng cho khách đã xác nhận, ca đã xuất và kết thúc. Một đánh giá cho mỗi mã, có thể kèm đánh giá DM. Phải đồng ý trước khi gửi. | Chỉ công khai sau khi duyệt. Cần kiểm tra nội dung tiết lộ đáp án và dữ liệu cá nhân trước khi đăng. |
| /admin/cong-dong | Admin quản lý hồ sơ DM, kịch bản tủ, lời bình, đánh giá, bộ sưu tập theo thành phố và thời gian, chỉ số của tiệm. | Số liệu 10.000 ca, hơn một triệu lượt khách và gần 10 năm cần đối soát. Chưa có đầy đủ lịch sử hoàn tác. |
| /bang-xep-hang | Dùng số ca đã xuất và kết thúc tại X theo ngày, tháng, quý, năm ở múi giờ Việt Nam. | Chưa đại diện thị trường Việt Nam. Chờ tiệm gửi nguồn Trung Quốc được phép dùng. Xếp hạng Trung Quốc chỉ hiện trong kỳ, giữ hạng gốc và ẩn tựa chưa công khai. |
| /admin/chien-dich | Lưu nháp banner và cửa sổ ưu đãi, giới hạn theo giờ Việt Nam, thành phố hoặc trang cơ sở. Xem trước, duyệt đăng, gỡ. Nhập bảng Trung Quốc bằng cách dán ba cột hạng, tên gốc và mã hồ sơ. Ngày, tháng, quý, năm tính theo giờ Trung Quốc. | Cần xác nhận quyền sử dụng trước khi đăng. Duyệt lại bản cũ để thay bản cùng kỳ. Chưa nhận tệp trực tiếp. |
| /nhan-vien | Có hướng dẫn ghim Ca của tôi, xem lịch DM và xử lý hàng chờ cho người trực đúng cơ sở. Kiểm tra quyền trước khi ghi. | Cần mạng và tài khoản nhân viên. Chưa xác minh cài trên thiết bị thật. |

## Bằng chứng trên máy

Dùng Node 24, Next.js 16.4.6, OpenNext, Wrangler local, Chromium và PostgreSQL riêng. Dữ liệu thử có hai cơ sở Hà Nội, sáu kèo, hồ sơ DM và các bộ sưu tập. Môi trường này mô phỏng các đối tượng Auth và Storage cần thiết cho migration. Không đưa dữ liệu thử lên máy chủ thật. Do thư mục gốc có nhiều bản sao đồng bộ đuôi “ 2” và tệp iCloud chưa tải về, đã kiểm thử trên bản sao chỉ gồm tệp nguồn chính và không mang theo .env.local.

- TypeScript, ESLint, kiểm tra Drizzle, 36 migration đến 0035, build Worker và đóng gói thử đều đạt. Có một cảnh báo ESLint về tối ưu ảnh chân dung trên trang DM. Gói Worker nén 2.501,99 KiB.
- 192 kiểm thử đơn vị, 29 kiểm thử tích hợp PostgreSQL và 10 kiểm thử Chromium đạt. Bao gồm hai nhóm tranh chỗ cuối, hủy lặp, DM trùng ca, đánh giá lặp, ẩn và hiện đánh giá, xử lý lại cùng sự kiện Google Sheets. Đã sửa phản hồi ghi chú cũ khi nhận sự kiện lặp. Không gọi Google Sheets thật.
- Kiểm tra qua trình duyệt với dữ liệu tạm. Cửa sổ ưu đãi hiện ảnh mobile, đóng bằng Escape và không mở lại khi tải lại. Hạng 7 xuất hiện đúng trên bảng và hồ sơ. Đã dọn bản ghi. Khách chưa đăng nhập vào /nhan-vien và /admin/chien-dich được chuyển tới trang đăng nhập có Cache-Control private, no-store.
- Gửi đánh giá qua trang tra cứu trên Worker bằng một ca đã kết thúc dựng riêng. Xác nhận cả điểm kịch bản và điểm DM được lưu ở trạng thái chờ duyệt. Đã dọn ca này sau kiểm tra.
- Kiểm tra chiều rộng 320, 375, 390, 430, 768 và 1440 px trên Chromium. Không thấy tràn ngang ở các màn hình đã thử. Cần nghiệm thu thêm iOS và Android thật, bàn phím ảo, đọc màn hình, tăng cỡ chữ và giảm chuyển động.
- Hệ thống duyệt tự động đã từ chối chạy toàn bộ Vitest vì bài đăng nhập có thể sửa tài khoản Supabase dev. Bộ tích hợp đã chạy giới hạn ở 11 tệp trên DB riêng. Chưa nghiệm thu Auth, quyền trên portal, luồng cọc và xuất ca qua giao diện nhân viên.

| Lighthouse mobile, trung vị 3 lần | Điểm | LCP | CLS | JavaScript tải ban đầu |
| --- | ---: | ---: | ---: | ---: |
| Trang chủ | 99 | 2,047 giây | 0 | 7.789 byte |
| Đặt lịch | 100 | 0,915 giây | 0,020 | 7.789 byte |

Đo trên Worker local có ca và cơ sở, trước khi bật Turnstile với KV giả lập. Chưa dùng kết quả này để thông qua tiêu chí production. Phải đo lại với xác minh thật theo ngưỡng 90 điểm, LCP tối đa 2,5 giây và JavaScript tối đa 100 KiB.

## Thứ tự trước khi phát hành

1. Đối chiếu thay đổi chưa commit, tệp trùng và nhánh phát hành. Kiểm tra lại nhật ký DB mục tiêu. Lần đọc Supabase dev gần nhất mới tới 0031. Sao lưu và thử khôi phục. Áp dụng các migration còn thiếu theo thứ tự 0032 Messenger, 0033 cộng đồng, 0034 bộ sưu tập và 0035 ưu đãi, xếp hạng trên staging trước khi chạy web mới. Dùng MIGRATION_DATABASE_URL riêng và chạy pnpm db:check-schema. Không tự động đổi DB dùng chung trong CI.
2. Cấu hình Supabase và Cloudflare thật, thay ID mẫu của Hyperdrive, KV và D1, kiểm tra bảng revalidations của OpenNext, hàng đợi, service binding, Cron, xử lý ảnh và giám sát. Ban đầu tắt cache truy vấn Hyperdrive. Xác minh middleware Node.js đang được OpenNext đánh dấu thử nghiệm.
3. Khi phát hành chính thức, đặt NEXT_PUBLIC_SITE_URL=https://kichbansat.com và NEXT_PUBLIC_TURNSTILE_SITE_KEY khi build. Đặt TURNSTILE_SECRET_KEY cùng TURNSTILE_EXPECTED_HOSTNAME đúng môi trường. Hiện chưa có cấu hình xác minh thật, biểu mẫu từ chối gửi. Dùng dữ liệu đã được tiệm duyệt để diễn tập một cơ sở, từ gửi yêu cầu tới xác nhận, cọc, phân ca, thông báo, tra cứu và duyệt đánh giá.
4. Bản xem thử để noindex. Sau khi gắn tên miền, chạy node scripts/check-public-seo.mjs với URL thật, kiểm tra sitemap, robots, canonical, 404, hồ sơ bị gỡ, ảnh chia sẻ, Search Console và trang riêng tư. Đo lại hiệu năng và đối soát đầy đủ checklist M8 trước quyết định mở bán.

## Chi phí và bản thử Cloudflare

Đã thấy kbs-dev, kbs-tag-cache-preview và kbs-next-cache-preview trong tài khoản. wrangler.jsonc vẫn dùng mã giả cho chạy trên máy. Không bật R2 hoặc đổi gói. KV lưu bộ đệm OpenNext. Trước khi triển khai cần kiểm tra độ trễ cập nhật sau khi duyệt hoặc ẩn nội dung ở nhiều khu vực, số lần đọc và ghi KV, CPU của Workers, giới hạn Hyperdrive và D1. Đối chiếu [hạn mức KV](https://developers.cloudflare.com/kv/platform/limits/) và [hạn mức Workers](https://developers.cloudflare.com/workers/platform/limits/). Không dùng KV để xác định chỗ trống hay quyền xem thông tin khách.

Tên miền kichbansat.com đang trả về HTTP 200. Giữ nguyên DNS và trang đang chạy cho đến khi có bản thử đã kiểm tra, kế hoạch quay lại bản cũ và quyết định chuyển tên miền. Không dùng dữ liệu thật trên đường dẫn thử công khai.
