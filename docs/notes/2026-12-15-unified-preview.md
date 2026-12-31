# Bản hợp nhất ngày 15/12/2026

Dùng [trang khách](<PREVIEW_SITE_URL>), [nội dung](<PREVIEW_SITE_URL>/admin/noi-dung), [bộ sưu tập và DM](<PREVIEW_SITE_URL>/admin/cong-dong), [chiến dịch](<PREVIEW_SITE_URL>/admin/chien-dich), [lịch](<PREVIEW_SITE_URL>/admin/lich-mo-ban) và [hàng chờ](<PREVIEW_SITE_URL>/admin). Đăng nhập bằng tài khoản admin đã có. Bản kbs-preview ngắn hơn vẫn là bản minh họa riêng và không đọc nội dung quản trị.

## Vận hành

- Đăng thay đổi trong Nội dung website để cập nhật trang khách. Với bộ sưu tập, lưu nháp rồi duyệt đăng. Mỗi bộ chưa từng có cấu hình dùng gợi ý ban đầu lọc theo hồ sơ công khai. Khi tạo mục đầu tiên của một bộ, bộ đó dùng cấu hình từ DB kể cả khi chưa duyệt hay đã gỡ.
- [Thử mở kèo 2 người](<PREVIEW_SITE_URL>/dat-lich?mode=open&co-so=demo-hn-tran-dai-nghia&kich-ban=nien-luan&nguoi=2). Chọn ca trống. Phiếu thử dùng tên và số giả, có mã KBS, chiếm ghế demo và hiện trong Cần xử lý. Liên kết riêng trên phiếu cho phép hủy khi chờ, cũng có thể hủy từ hàng chờ. Chỉ các cơ sở có slug bắt đầu bằng demo- nhận đơn thử. DM chỉ hiện khi đã tạo hồ sơ, cho phép dẫn kịch bản và phân ca tương ứng.
- Không đưa thông tin khách thật vào môi trường này. Phiếu được đánh dấu demo-v2 trong consent_text_version. Bước tạo và xác nhận thử không xếp hàng thông báo hoặc xuất Sheets. Trang thử chặn lập chỉ mục. Chưa chuyển DNS.

## Phát hành

Dùng mã ứng dụng đầy đủ, Node 24 và pnpm. Khi đóng gói, chỉ nạp NEXT_PUBLIC_SUPABASE_URL và NEXT_PUBLIC_SUPABASE_ANON_KEY công khai cho kbs-dev, đặt NEXT_PUBLIC_SITE_URL trùng địa chỉ bản hợp nhất trong wrangler.preview.jsonc. Không đưa tệp .env.local vào thư mục đóng gói. Giữ nguyên các khóa bí mật trên Worker.

```sh
pnpm typecheck
pnpm cf:build
pnpm exec wrangler deploy --dry-run -c wrangler.preview.jsonc
pnpm exec wrangler versions upload --keep-vars -c wrangler.preview.jsonc
```

Đối chiếu môi trường, kết nối và tên khóa trước khi dùng versions deploy trên kichbansat-preview. Không chạy triggers deploy. Phiên bản này là `5df79442-8868-4343-b754-0faed62bf97c`, phiên bản trước là `0d96e624-d35d-4eb1-b174-c65d067a82d0`. Đổi phiên bản Worker không hoàn tác ghi DB.

Kiểm tra tại máy đạt 222 bài, bỏ qua 7 bài đăng nhập cần Supabase Auth. Trên Cloudflare đạt 7 bài Chromium công khai. Kèo Niên Luân đã xuất hiện trên bảng rồi biến mất sau khi hủy. Đối chiếu kbs-dev xác nhận đã trả đủ ghế, ca linh hoạt đã bỏ gán kịch bản, không xếp hàng thông báo và giữ nguyên 5 dòng gốc. Chưa kiểm thử xuất bản bằng tài khoản admin của tiệm.

> `<PREVIEW_SITE_URL>` là địa chỉ Worker kichbansat-preview, `<KBS_PREVIEW_URL>` là Worker kbs-preview. Cả hai nằm trong `.env.local` (PREVIEW_SITE_URL, KBS_PREVIEW_URL), không ghi vào repo vì chứa subdomain của tài khoản Cloudflare.
