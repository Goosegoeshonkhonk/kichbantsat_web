# Bản thử Cloudflare ngày 15/12/2026

[Trang thử công khai](<KBS_PREVIEW_URL>) chạy trên Worker riêng `kbs-preview`, phiên bản `2ea82d31-16c3-4e99-8435-8722cd24ccd8`. Tên miền kichbansat.com và DNS giữ nguyên. Bản thử chặn lập chỉ mục và không mở trang quản trị, tra cứu hay cổng nhân viên.

[Đặt thử Niên Luân](<KBS_PREVIEW_URL>/dat-lich?mode=open&co-so=hn-tran-dai-nghia&kich-ban=nien-luan&dm=00000000-0000-4000-8000-000000000000&nguoi=2) chọn sẵn 2 người và DM An. Ngày hiển thị thay đổi theo ngày truy cập. Có thể thử ở Trần Đại Nghĩa, Nguyễn Chí Thanh và Nguyễn Huệ. DM và lịch là minh họa. Mỗi phiếu dùng ca đóng riêng, tên và số điện thoại giả, không giữ ghế công khai, không xử lý thanh toán hay tạo tác vụ gửi tin. Yêu cầu DM nằm trong phần ghi chú vì chưa có DM thực được phân ca.

Mã TRY- dùng để nhận biết phiếu thử. Quyền xem và hủy gắn với khóa ngẫu nhiên trong tab đã đặt, cùng URL, có hiệu lực 24 giờ. Hết hạn khóa không xóa hàng dữ liệu. Khi thống kê cần loại các dòng có `consent_text_version = 'preview-v1'` cùng các ca tương ứng. Chưa có tác vụ tự dọn phiếu thử.

## Tái tạo

Dùng Node 24 và pnpm của dự án. Chạy từ bản nguồn chính đã loại tệp trùng do đồng bộ. Công cụ tạo một thư mục riêng, lấy kịch bản và tên cơ sở từ dữ liệu mẫu trong repo, dựng DM, ca chơi, nhận xét và bảng xếp hạng minh họa. Không đưa tệp môi trường hay dữ liệu khách vào bản thử.

```sh
preview_dir="$(mktemp -d /private/tmp/kbs-preview.XXXXXXXX)"
node scripts/free-preview/assemble.mjs "$preview_dir"
cd "$preview_dir"
pnpm install --frozen-lockfile
pnpm cf:types
pnpm typecheck
pnpm cf:build
pnpm exec wrangler deploy --dry-run --config wrangler.jsonc
```

Kiểm tra đích kbs-preview và ba kết nối ASSETS, HYPERDRIVE của kbs-dev, TRIAL_RATE. Bản nén 1.727,53 KiB. Đã kiểm tra 7 luồng Chromium trên Cloudflare cùng 8 trang ở chiều rộng 390 px. Chạy `KBS_TRIAL_WRITE=yes node scripts/free-preview/test-trial.mjs` từ repo để thử tạo và hủy hai phiếu trên môi trường này. Muốn ngừng ghi phiếu thử, có thể quay lại phiên bản Worker `006e2b91-4aac-4082-9790-8e37e66c21c5` không kết nối DB.

## Supabase kbs-dev

Đã sao lưu dữ liệu của bảng đặt chỗ tại `kbs_restore_0031.bookings` trong cùng cơ sở dữ liệu trước khi áp dụng 0032–0035. Bản sao chỉ chứa các cột và dữ liệu cũ. Không dùng thay bản sao lưu toàn hệ thống. Đối chiếu sau cập nhật và sau khi thử đặt đều khớp 5/5 bản ghi. Nhật ký có 36 lần cập nhật đến 0035. Đã xác minh RLS và giới hạn đọc trên 8 bảng mới. Cả hai phiếu kiểm thử đã hủy, mỗi ca giữ 0 ghế. Hai yêu cầu giống nhau cùng lúc trả về cùng mã. Yêu cầu vượt số chỗ bị từ chối.

Trước khi mở đơn thật cần kiểm tra phân quyền và khôi phục dữ liệu, lịch và DM thật, Turnstile, thông báo, ngân sách sử dụng và luồng đặt chỗ chính. Xem [báo cáo kiểm tra ngày 14/12](2026-12-14-web-production-check.md).

> `<PREVIEW_SITE_URL>` là địa chỉ Worker kichbansat-preview, `<KBS_PREVIEW_URL>` là Worker kbs-preview. Cả hai nằm trong `.env.local` (PREVIEW_SITE_URL, KBS_PREVIEW_URL), không ghi vào repo vì chứa subdomain của tài khoản Cloudflare.
