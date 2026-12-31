# Lộ trình hoàn thiện website · X Kịch Bản Sát

> **Cập nhật 13/12/2026** — Áp dụng [mục tiêu và kế hoạch sẵn sàng lên production](2026-12-13-san-sang-production.md) cho phần việc tiếp theo. Ưu tiên ba bộ sưu tập ngay trên màn hình đầu di động, tư vấn kịch bản, công cụ quảng bá và web app nhân viên. Giữ các điều kiện M8 ở mục 6 bên dưới.

> **Loại tài liệu:** plan tổng (plan của các plan). Mỗi mốc M2 trở đi có plan chi tiết riêng theo `superpowers:writing-plans`, viết khi mốc trước đã chạy thật (đúng nguyên tắc cuối plan Đợt 0). Plan chi tiết duy nhất đã có: `2026-11-16-dot-0-nen-tang.md`.

**Mục tiêu:** Từ prototype `demo-v2.html` đi tới web thật **mở đặt chỗ cho 1 cơ sở**, rồi mở rộng portal nhân viên và bot.

**Kiến trúc:** Như thiết kế kỹ thuật đã duyệt: một app Next.js (modular monolith) trên Cloudflare Workers (OpenNext) + Supabase Singapore, phương án hosting H-1.

**Tech stack:** pnpm · Next.js 16 · React 19 · TypeScript · Drizzle · Supabase (Postgres, Auth, Storage, Realtime) · Workers Cron · Telegram Bot · Meta Send API · eSMS · Vitest · Playwright.

**Spec:** `spec-v0.1.md` (nghiệp vụ, BR/AC) · `docs/superpowers/specs/2026-11-16-kien-truc-ky-thuat-design.md` (kỹ thuật) · `PRODUCT.md` · `DESIGN.md`.

**"Xong website" nghĩa là gì:** web khách đầy đủ, khách giữ chỗ thật, nhân viên xác nhận cọc và xuất ca, tin nhắc tự gửi. Mốc này là **M8 · Ra mắt** (hết Đợt 1). Đợt 2 (portal đầy đủ) và Đợt 3 (bot khách) làm sau ra mắt.

---

## Tiến độ (cập nhật 31/12/2026)

**Đã xong code M0–M7, đang ở M8 · Ra mắt.** Các gạch đầu dòng từ M0 trở xuống là nhật ký đến 12/12, giữ lại để đối chiếu; chỗ nào khác với bảng này thì theo bảng này.

| Phần | Trạng thái ngày 31/12/2026 |
|---|---|
| Code | [PR nhập vai](https://github.com/Goosegoeshonkhonk/kichbantsat_web/pull/6) đã vào `main` |
| Production | Chạy tại [kichbansat.vn](https://kichbansat.vn), deploy bằng tay. `/api/health` báo database tốt và Cron có chạy. Chi tiết: [nhật ký production](../../notes/kichbansat-production.md) |
| Deploy qua GitHub | Chưa bật. Environment `production` còn thiếu 4 secret, biến `SUPABASE_ANON_KEY`, biến `TURNSTILE_SITE_KEY` và người duyệt |
| Backup hằng đêm | **Chưa bật.** Cần R2, environment `backup` và biến `BACKUP_ENABLED` theo [runbook](../../runbooks/khoi-phuc-backup.md) |
| Nội dung | 35 hồ sơ kịch bản và 5 cơ sở đã đăng. Chưa có ca mở bán, địa chỉ cơ sở, hỏi đáp, trang Cọc và huỷ, tin tức, hồ sơ DM |
| Còn chờ quyết định | Q-2: khách huỷ trong vòng 1 ngày thì xử lý cọc thế nào |
| Chưa kiểm tra trên production | Nhân viên xác nhận cọc rồi xuất ca, ghim "Ca của tôi" trên iPhone và Android, Lighthouse, hàng đợi làm mới cache |

### Nhật ký đến 12/12/2026

- **M0 xong.** Repo trên GitHub (`Goosegoeshonkhonk/kichbantsat_web`, public); dự án chuyển sang `~/Code/Kichbantsat_web` vì Documents đồng bộ iCloud làm hỏng `node_modules`.
- **M1 (Đợt 0):** Task 1–10 xong; phần lõi Task 11–12 đã có trong repo. Lượt kiểm tra gần nhất: production build, lint, 179 unit test; full E2E sau lần sửa fixture chưa được chạy lại. OpenNext/Workers đã cấu hình local; `pnpm cf:build` thành công và preview local kết nối Supabase dev (`/api/health` báo `db: ok`). Local Cron `scheduled()` → service binding → `/api/cron/tick` trả `outcome: ok`; heartbeat cập nhật, request thiếu token vào Cron/revalidate bị từ chối 401, revalidate có token local trả 200. Do Cache Components chưa được OpenNext hỗ trợ đầy đủ, cache nội dung dùng `unstable_cache` 24 giờ + tag `content`, vẫn làm mới ngay khi publish. Wrangler được xác thực thành công ở lượt follow-up 12/12. Tài khoản đang ở Workers Free; inventory hiện cho thấy chưa có D1/Hyperdrive và R2 chưa bật. Còn cảnh báo Node.js middleware experimental và hàng đợi Durable Object không chạy trong local preview. Ngân sách JS 100 KiB gzip vẫn chưa đạt.
- **M1 latest check (11/12):** `pnpm cf:build`, Wrangler dry-run, `pnpm typecheck`, `pnpm lint`, 181 unit tests và 11 E2E đều qua. Build Cloudflare lọc `next-env.mjs` còn `NEXT_PUBLIC_*` và tự quét `.next`/`.open-next`; dry-run bundle không chứa giá trị env riêng tư. Integration dev hiện 26 passed, 3 skipped, 1 failed test / 4 failed files vì DB chưa áp 0030–0031 (`bookings.internal_note`, `sheet_sync_log`); đã kiểm tra không còn fixture test. Không tự áp migration lên DB dùng chung. Baseline trước Worker tối ưu: trang chủ 178,2 KiB gzip / 154,8 KiB Brotli (11 script); trang 404 là 176,9 / 153,6 KiB (10 script), đều vượt ngưỡng 100 KiB gzip.
- **M1 update (12/12):** Sentry 11.27.0 đã thêm cho browser; chỉ khởi tạo khi có `NEXT_PUBLIC_SENTRY_DSN`, tắt thu thập user info, cookie, HTTP headers/body, query params và stack variables. Các error boundary ghi nhận exception. DSN chưa có nên chưa gửi sự kiện thật. Bộ unit hiện 185/185 qua; TypeScript, ESLint file liên quan và `drizzle-kit check` qua. E2E header chưa chạy vì Supabase dev trả `ENOTFOUND`; Wrangler không phân giải được API Cloudflare nên chưa xác minh quyền/triển khai. Không có thay đổi dịch vụ từ lượt này.
- **M1 Cloudflare follow-up (12/12):** OAuth MCP hoàn tất; `wrangler whoami` xác nhận tài khoản Cloudflare đúng và quyền API hoạt động. `pnpm cf:build` biên dịch 31 route, đóng gói middleware/server Worker, rồi quét `.next` và `.open-next` không thấy giá trị env riêng tư. Thêm `postgres` vào `serverExternalPackages` để OpenNext chọn conditional export `workerd`. Chưa deploy hoặc thay đổi tài nguyên Cloudflare. Inventory chỉ đọc: chưa có D1 hoặc Hyperdrive; R2 chưa bật trong tài khoản. `pnpm db:check-schema` kết nối được Supabase dev nhưng báo thiếu migration 0030, 0031 và 0032; chưa áp migration.
- **M2 performance follow-up (12/12):** Build preview mới trả 200 cho trang chủ, hồ sơ, đặt lịch, tra cứu và đăng nhập. Worker bỏ các external Next chunks trên trang chủ/thư viện; hai trang này tham chiếu 0 JS ngoài. Trang đặt lịch còn 144,4 KiB gzip JS cho trình duyệt hiện đại (không tính file polyfill `nomodule` 38,6 KiB). Ngưỡng 100 KiB chưa đạt trên luồng đặt lịch; Lighthouse gate vẫn tắt. Sentry được tách thành import động để không kéo SDK vào bundle khi chưa có DSN.
- **M2: code web khách đã build và responsive smoke đã qua.** Smoke hiện tại trên Worker local trả 200 cho 13 route khách/đăng nhập/health; responsive smoke trước đó qua tại 375/768/1440 px, không tràn ngang hoặc lỗi JavaScript; đã sửa hero sân khấu tại breakpoint 721–900 px. Supabase dev đang Healthy; có 6 hồ sơ published, 30 liên kết hồ sơ–cơ sở, 0 cơ sở active, 0 phòng, 0 lịch mở bán, 0 tin hoặc trang nội dung đã đăng. Ảnh công khai chuyển sang render server với `getImageProps`; test trang chủ đối chiếu động với DB. Cần chủ quán xác nhận dữ liệu thật và đo Lighthouse.
- **M2 update (11/12):** thư viện hồ sơ dùng GET form và query URL để lọc; chọn thành phố lưu cookie qua route nội bộ, danh bạ cơ sở lọc server-side. Worker dùng HTMLRewriter bỏ các chunk JavaScript ngoài trên allow-list trang chỉ đọc; đặt lịch, tra cứu, giữ chỗ và portal vẫn giữ script. Worker preview local tải một file JavaScript 6.6 KB (2.3 KiB gzip) trên trang chủ theo đúng cách đo các file external được tham chiếu từ trang; `/dat-lich` vẫn tải 11 file. Form chọn thành phố và lọc hồ sơ hoạt động sau build trong preview; home/library/locations qua kiểm tra viewport 375/768/1440 không tràn ngang. `pnpm lint`, `pnpm typecheck`, `pnpm cf:build` đều qua. Chưa đo Lighthouse; ở thời điểm ghi chú chưa xác thực được Wrangler, nay đã xác thực nhưng chưa deploy Worker production vì còn thiếu tài nguyên Cloudflare.
- **M3: luồng giữ chỗ và lịch mở bán đã có ở code.** Integration test mới kiểm tra hai yêu cầu tranh hai chỗ cuối và xác nhận chỉ một booking thành công; E2E trang đặt lịch có hướng liên hệ khi chưa có cơ sở active. DB dev chưa có cơ sở active, slot hay lịch mẫu; production Turnstile chưa cấu hình. Tích hợp Messenger/Zalo và chính sách cọc vẫn chưa chốt.
- **M4: các màn và luật vận hành đã có trong code.** Integration suite trên Supabase dev xác nhận RLS và tranh chấp ghi cọc với xuất ca; unit test bao phủ xung đột phân công. Chưa có E2E trọn vòng nhân viên, chưa có dữ liệu cơ sở/phòng/lịch để diễn tập và chủ quán vẫn cần chốt chính sách cọc Q-2.
- **M5: lõi thông báo đã được nối cục bộ.** Integration test DB xác nhận claim đồng thời, idempotency, lease hết hạn, retry có giới hạn, dead-letter và trường hợp provider nhận tin trước khi worker mất claim; test mô phỏng provider dedupe bằng stable key. Unit test eSMS xác nhận RequestId và callback HTTPS mang token. Đã thêm referral Messenger gắn mã booking, webhook kiểm chữ ký, mã hóa PSID và cửa sổ nhắn tin; nhân viên vẫn trả lời qua Page Inbox, chưa có gửi tin từ portal. Migration 0032 chưa áp vào DB. Automation vẫn tắt; chưa có cấu hình Telegram/eSMS/Meta webhook, chưa gửi SMS thật và callback chưa được xác minh với eSMS.
- **M6: CMS có nháp, publish/rollback, preview/diff, cảnh báo ảnh hưởng giá và thư viện ảnh.** Integration test trên DB dev xác nhận đổi giá qua draft → publish/revision → rollback. E2E xác nhận đăng nhập → lưu nháp → publish/cache khách cập nhật → rollback/nội dung cũ trở lại; fixture tự dọn. Worker local trên cổng 8788 nhận ảnh thử, tạo ba WebP và dọn ảnh gốc; signed upload UI trên preview Cloudflare local đã trả trạng thái `ready` và URL WebP, fixture DB/Storage được xoá; request thiếu chữ ký trả 401. Chưa kiểm tra giao diện upload mobile; cấu hình Worker production còn thiếu.
- **M7: CSV và Google Sheets sync đã được triển khai trong code local.** Có lọc ngày/cơ sở, audit, chống formula injection, outbox idempotent, webhook HMAC, đồng bộ hai chiều giới hạn vào ghi chú nội bộ và đối soát đêm. DB dev có `export_log.location_id` và `notifications_log.provider_status`, nhưng chưa có `bookings.internal_note` hoặc `sheet_sync_log` (migration 0030–0031); chưa có Sheet do chủ quán duyệt, Apps Script production hay credentials; tính năng mặc định tắt. Payroll/review/nhóm chưa có schema tương ứng.
- Supabase dev `kbs-dev` ở Tokyo đã được khôi phục và dashboard báo **Healthy**; integration suite kết nối DB dev chạy thành công. Số liệu hiện tại: 6 hồ sơ đã đăng, 30 liên kết hồ sơ–cơ sở, 0 cơ sở active, 0 tin đã đăng, 0 mẫu lịch active, 0 phòng. Production cần một project riêng ở Singapore.
- Đo baseline artifact trước Worker tối ưu (11/12) từ script được tham chiếu bởi HTML tĩnh, nén riêng từng file ở gzip level 9 / Brotli quality 11: trang chủ 11 script, tổng **178,2 / 154,8 KiB**; trang 404 10 script, **176,9 / 153,6 KiB**. Worker local hiện chỉ cho trang chủ tải 1 external JavaScript 6.6 KB / **2.3 KiB gzip**; đây là preview local, chưa phải Lighthouse hoặc Worker production. Turbopack analyzer trước đó cho thấy initial client graph 258,7 KiB chưa nén, trong đó Next.js chiếm 245,0 KiB; Wrangler dry-run đóng gói 2.860 KiB gzip.
- `.env.local`, `.dev.vars` của app và `workers/media-processor/.dev.vars` hiện đã có cấu hình local Supabase dev + media processor; các tệp này bị Git bỏ qua. Production vẫn thiếu `NEXT_PUBLIC_SITE_URL`, Turnstile, tài nguyên Cloudflare và bí mật Worker, dự án Supabase Singapore, Telegram/eSMS/Meta/Google Sheets và dữ liệu kinh doanh được duyệt. Wrangler OAuth đã xác thực; D1/Hyperdrive chưa có, R2 chưa bật. Chưa thể mở booking thật. CI migration lên DB `kbs-dev` vẫn cần quyết định riêng vì sẽ thay đổi DB dùng chung.
- Kiến thức, quy ước và việc để lại: `docs/notes/dot-0-kien-thuc.md`; quyết định chi tiết: `docs/notes/dot-0-so-quyet-dinh.md`.

Bảng hiện trạng dưới đây là ảnh chụp lúc bắt đầu (sáng 29/11), giữ lại để đối chiếu.

## 1. Hiện trạng (kiểm 29/11/2026)

| Phần | Trạng thái |
|---|---|
| Prototype `demo-v2.html` + `assets/` | **Xong.** 26 màn (12 khách, 14 portal/admin), chạy không lỗi console. Bản một file ở `exports/`. Dữ liệu, ảnh, review đều là minh hoạ, lưu localStorage |
| Spec nghiệp vụ `spec-v0.1.md` | Xong khung, ~60 BR, 12 AC. Phần kiến trúc (mục 2–4: Directus, Neon, Vercel) đã bị thiết kế kỹ thuật thay |
| Thiết kế kỹ thuật | **Đã duyệt 16/11.** Chốt H-1, bỏ Directus, Telegram cho nội bộ |
| Plan Đợt 0 | **Viết xong, chưa làm task nào.** Chưa có `package.json`, chưa có code bản thật |
| Git | 1 commit (28/10). `docs/` và sửa `README.md` **chưa commit**. **Chưa có remote GitHub** |
| Máy | Node 24, pnpm 12, `gh` có sẵn. Chưa có Docker (đúng giả định F-8), chưa có `wrangler` (cài qua pnpm trong dự án) |
| Rác trong thư mục | 3 file `quantity-*` của dự án Pareto (đã gitignore); `.claude/launch.json` còn 2 cấu hình trỏ vào scratchpad cũ |

---

## 2. Phải sửa trước khi chạy Đợt 0

Các điểm dưới đây là chỗ plan Đợt 0 hoặc thiết kế kỹ thuật còn giả định Vercel trong khi đã chốt Workers (H-1), hoặc thiếu bước mà mốc sau cần. Sửa thẳng vào hai file đó.

**Trạng thái: đã sửa ngày 29/11 (M0).** A-1…A-6 nằm trong plan Đợt 0 và thiết kế kỹ thuật; A-7 xong: đã commit, `origin` là `github.com/Goosegoeshonkhonk/kichbantsat_web` (public theo lựa chọn của Nova; lưu ý CI ở Task 0 bước 4b). Tài liệu đã dọn; 3 file `quantity-*` đã chuyển sang `~/Documents/Quantity-Break-Source-Code/docs/tu-thu-muc-kichbansat/`. Cùng lúc chốt Q-4: **một Page chung, cơ sở là trang con** (thiết kế kỹ thuật mục 5.2 và 11 #7; thêm bảng `scenario_locations` vào Task 3 Đợt 0).

| # | Vấn đề | Sửa |
|---|---|---|
| A-1 | `revalidateTag('content')` trên Workers chỉ chạy khi OpenNext có **incremental cache + tag cache** (R2 / D1 hoặc Durable Object) cấu hình trong `open-next.config.ts` và binding trong `wrangler.jsonc`. Task 6 dùng `cacheTag` nhưng Task 11 không có bước này, nên "Đăng thay đổi" ở M6 có thể không làm trang đổi | Task 11: thêm cấu hình cache theo tài liệu `@opennextjs/cloudflare` bản đang dùng; thêm test e2e: sửa tên một kịch bản trong DB → gọi revalidate → `/` hiện tên mới. Kiểm luôn `'use cache'` có được OpenNext hỗ trợ chưa; chưa thì dùng `unstable_cache` (Task 6 đã có nhánh dự phòng) |
| A-2 | Task 13 và spec 6.2 ghi "DNS grey cloud, không proxy". Workers Custom Domain luôn đi qua proxy Cloudflare, lý do grey cloud ở 6.2 là của Vercel | Sửa spec 6.2 cho H-1: traffic qua Cloudflare là mặc định; IP khách đọc từ `CF-Connecting-IP`; cache HTML do OpenNext quản lý (A-1) |
| A-3 | Spec 7.3 còn: rate limit đọc `x-forwarded-for` của Vercel, upload "Vercel giới hạn 4,5 MB", ảnh xử lý bằng `sharp` | Đổi sang `CF-Connecting-IP`; giữ cách tải thẳng lên Supabase Storage; ảnh dùng photon WASM hoặc Cloudflare Images (6.6 đã nói, 7.3 chưa sửa) |
| A-4 | Meta App Review (Task 0 bước 5) cần **URL chính sách bảo mật công khai**; form giữ chỗ (spec 7.2) cũng phải link tới nó. Đợt 0 không có trang này | Task 6: thêm trang tĩnh `/chinh-sach-bao-mat` (nội dung tạm, Nova duyệt). Có trang này trên prod thì mới nộp Meta review được |
| A-5 | **Hai bảng URL lệch nhau.** Demo: `/kham-pha`, `/tra-cuu`, `/coc-va-huy`, `/nhom-chat`. Spec 5.2: `/kich-ban`, `/dat-cho/[code]`, `/chinh-sach`. Task 6 đã link `/kich-ban/<slug>` | Chốt một bảng ngay (đề xuất ở mục 4) và ghi vào spec 5.2. Đổi URL sau khi đã chạy quảng cáo thì phải redirect |
| A-6 | Seed Task 5 đặt slug `hp-trung-tam`, `bn-trung-tam`; demo dùng `hp-main`, `bn-main`. Cả 5 cơ sở trong demo **chưa có địa chỉ**, 3 cơ sở ngoài Hà Nội là tên tạm | Seed dev giữ đủ 5 để test. Seed prod chỉ chứa cơ sở đã có địa chỉ thật; cơ sở chưa xác minh đặt `active=false` |
| A-7 | Plan Đợt 0 Task 1 sẽ `git mv` cả thư mục trong khi `docs/` chưa commit và chưa có remote | Trước Task 1: commit `docs/` + `README.md`, tạo repo GitHub private (Task 0 bước 4), push `main` |

Dọn tài liệu (một lần, cùng commit với A-7):
- `README.md` dòng cuối còn ghi "Next.js (Vercel) + Directus + Neon + R2": đổi thành H-1 và trỏ tới thiết kế kỹ thuật.
- `spec-v0.1.md`: thêm ghi chú đầu file "Mục 2, 3 (phần Directus), 4 (tên 'collections') và dòng 'Bỏ bot Telegram' ở 5.3b đã được thiết kế kỹ thuật 16/11 thay."
- `PRODUCT.md`: mục Stack (còn demo-v1, Directus) và câu "Demo chỉ gồm 2 luồng…" đã cũ; hướng hình ảnh "tối, bí ẩn, kiểu trinh thám" đã được brief 15/10 thay. Đánh dấu "đã thay".
- Thiết kế kỹ thuật: thêm một dòng đầu file "Hosting hiện hành là H-1 (mục 6.6); chỗ nào nói Vercel thì đọc theo 6.6." Mục 11 #3 ghi "(P-C)" trong khi hosting là H-1.
- Chuyển 3 file `quantity-*` ra thư mục dự án Pareto.

---

## 3. Các mốc

Ước lượng tính cho một người build cùng Claude, làm toàn thời gian. Đây là ước lượng, không phải cam kết; sau Đợt 0 đo tốc độ thật rồi chỉnh.

| Mốc | Nội dung | Plan chi tiết | Ước lượng | Xong khi |
|---|---|---|---|---|
| **M0** | Sửa A-1…A-7, dọn tài liệu, commit, tạo remote | Mục 2 file này | 0,5 ngày | `main` trên GitHub có `docs/`; plan Đợt 0 đã vá |
| **M1** | Đợt 0 · Nền tảng | `2026-11-16-dot-0-nen-tang.md` (có sẵn) | 1–2 tuần | URL prod hiện 6 kịch bản từ DB; đăng nhập portal; `/api/health` có `cronAt` cập nhật 5 phút/lần; CI xanh; backup đêm có file trong R2 |
| **M2** | Web khách đọc: `content` đọc, trang chủ đủ khối, danh sách + lọc (thể loại, thời lượng, giá, số người, cơ sở), chi tiết kịch bản (ghi chơi được ở cơ sở nào), **trang con cơ sở `/co-so/[slug]`** (thông tin, kịch bản có ở cơ sở; khối lịch sắp tới bật ở M3), màn admin gán kịch bản ↔ cơ sở, tin tức, về chúng tôi, người dẫn (chưa có review), hỏi đáp, cọc và huỷ, meta chia sẻ, sitemap | `…-m2-web-khach.md` | 1–1,5 tuần | Mọi trang khách (trừ đặt lịch, tra cứu) render từ DB, khớp ảnh chụp demo ở 375/768/1440; Lighthouse mobile ≥ 0,9 |
| **M3** | Đặt lịch: `booking` domain (phù hợp theo số người + cách đi, BR-01…01c; chỉ kịch bản có ở cơ sở đã chọn), khối "lịch sắp tới" trên trang cơ sở, màn admin "Lịch mở bán" (mẫu tuần → sinh slot 4 tuần), `/dat-lich` (thành phố → cơ sở → số người → ngày → giờ → thông tin), giữ chỗ qua Messenger/Zalo (BR-51), "giờ bạn muốn" ngày thường (BR-52), tra cứu có token, rate limit + Turnstile. Thông tin cơ sở quyết định có thể yêu cầu NPC/trang phục cổ trang; lựa chọn thêm được ghi vào booking và recap, không tự đặt giá, quán xác nhận chi phí | `…-m3-dat-lich.md` | 2 tuần | AC-01, AC-02 có test; khách giữ chỗ trên điện thoại dưới 1 phút; hai người giành chỗ cuối thì đúng một người được; tùy chọn add-on gắn với đúng cơ sở và booking |
| **M4** | Vận hành ca: `deposit` (ghi cọc thực nhận, miễn cọc, `truoc`), `sessions` (5 điều kiện BR-13b, chốt kịch bản, gán DM/phòng với BR-53/55), màn **Cần xử lý**, **Xuất ca**, **Ca của tôi** (mọi màn có bộ chọn cơ sở, nhân viên chỉ thấy cơ sở của mình), dán link nhóm chat của ca, **quản lý nhân viên tối thiểu** (admin tạo tài khoản, gán vai trò, khoá) | `…-m4-van-hanh-ca.md` | 1,5–2 tuần | Nhân viên đi hết vòng: thấy chỗ mới → xác nhận cọc → gán DM, phòng → xuất ca → DM thấy ca của mình |
| **M5** | Tin nhắn tự động: handler outbox, `notifications_log` đúng 1 lần, Telegram bot nội bộ (`/xn`, `/confirm`, tổng hợp ca BR-13a), Messenger 1-1 qua m.me ref, SMS eSMS dự phòng, nhắc T−24h/T−1h khách, T−3h admin+GM, nhắc admin T−12h/T−2h chỗ chưa liên hệ được (BR-49), màn Tự động hoá bật/tắt | `…-m5-tin-nhan.md` | 1,5–2 tuần | AC-06, AC-07 có test; `/xn BK26-0191` từ người không có quyền bị từ chối. **Phụ thuộc Meta duyệt `pages_messaging`**; chưa duyệt thì chạy với SMS + Telegram |
| **M6** | Admin sửa tại chỗ (phạm vi đợt 1 theo quyết định #2): chữ, ảnh, thông số kịch bản, thêm/ẩn kịch bản, thêm/gỡ bài, thông tin quán (BR-57), meta + alt (BR-59); nháp trong DB, đăng có diff, revision, hoàn tác; upload ảnh + xử lý webp | `2026-12-11-m6-content-admin.md` | 2 tuần | Admin đổi giá một kịch bản → thấy diff → đăng → trang khách đổi trong vài giây (dựa vào A-1); nội dung admin không thể chèn script |
| **M7** | Google Sheet đồng bộ (BR-40…42) + xuất CSV (BR-46) | `2026-12-11-m7-export-sheet.md` | 0,5–1 tuần | AC-10 có test. **Có thể dời sau ra mắt** nếu quán chưa cần Sheet ngay |
| **M8** | Ra mắt: xem checklist mục 6 | Checklist mục 6 | 1 tuần | Đặt chỗ thật mở cho 1 cơ sở; chạy song song kênh cũ 1–2 tuần |

**Tổng tới ra mắt: khoảng 11–14 tuần** từ M0, tức quanh giữa tháng 2 đến đầu tháng 3/2027 (chưa trừ nghỉ Tết).

**Nếu muốn mở trước Tết (Tết Đinh Mùi rơi vào 6/2/2027):** cắt phạm vi, ra mắt sau M5 với: nội dung sửa qua form admin đơn giản thay cho sửa tại chỗ (M6 làm sau), không có Sheet (M7 sau). Khoảng 8–10 tuần, sát nút; chỉ chọn nếu có ngày khai trương cố định.

**Sau ra mắt.** Đợt 2 · Portal đầy đủ: `scheduling` (lịch rảnh 3 chế độ, khoá 23:59 D−1, gợi ý chia ca, lịch DM tuần), `inbox` Meta, `payroll`, `reviews` (duyệt review kịch bản và người dẫn, Review của tôi), các lệnh bot còn lại (`/ca`, `/cham`, `/nhom`, `/note`, `/ranh`), sửa nhãn giao diện tại chỗ, màn "Hệ thống" (outbox, backup). Khoảng 5–7 tuần. Đợt 3 · Bot khách: theo dõi kịch bản, ghép nhóm tự động, broadcast nhóm đang gom, Zalo ZNS khi OA được duyệt.

---

## 4. Bảng URL và trang con cơ sở

Đã chốt 29/11, nằm ở thiết kế kỹ thuật mục 5.2. Tóm tắt: `/kich-ban`, `/kich-ban/[slug]`, `/co-so/[slug]`, `/dat-lich?co-so=…`, `/dat-cho/[code]?t=…`, `/tra-cuu`, `/tin-tuc`, `/ve-chung-toi`, `/nguoi-dan`, `/hoi-dap`, `/coc-va-huy`, `/chinh-sach-bao-mat`; portal `/nhan-vien/*`, `/admin/*`. Đường dẫn cũ của demo (`/kham-pha`…) redirect 301.

**Một Page chung, cơ sở là trang con** (quyết định 29/11): khách vào `/co-so/[slug]` thấy kịch bản chơi được ở đó, lịch sắp tới và đặt chỗ ngay tại cơ sở; trong portal mọi màn lọc theo cơ sở. Tin Messenger vào Page chung được gắn cơ sở qua mã chỗ trong `m.me` ref hoặc do nhân viên gán (ảnh hưởng `inbox` ở Đợt 2).

---

## 5. Màn demo → mốc

| Mốc | Màn (id trong demo) |
|---|---|
| M2 | home, list, detail (phần thông tin), news, post, about, gms (chưa có review), faq, policy; trang con cơ sở (mới, demo chưa có) |
| M3 | booking, chat, lookup, detail (khối slot), settings (phần Lịch mở bán) |
| M4 | queue (Cần xử lý), shifts (phần Xuất ca), myshifts, today, staff (tối thiểu) |
| M5 | auto (bật/tắt mẫu) |
| M6 | cms (sửa tại chỗ), settings (Thông tin quán) |
| Đợt 2 | avail, shifts (Lịch DM tuần), inbox, groups, payroll, gmrev, myreviews, staff (đầy đủ), auto (sửa mẫu tin) |

---

## 6. Checklist ra mắt (M8)

Dữ liệu thật thay dữ liệu minh hoạ (PRODUCT.md cấm đưa số liệu, review bịa lên web thật):
- [ ] Danh sách kịch bản thật, ảnh bìa có quyền dùng, giá ngày/tối, số người, thời lượng, đơn giá DM.
- [ ] Cơ sở mở bán: tên, địa chỉ, bản đồ, phòng và sức chứa, mẫu lịch tuần, kịch bản chơi được ở cơ sở.
- [ ] Hotline, link Messenger Page, số Zalo, số tài khoản nhận cọc.
- [ ] Nội dung Cọc và huỷ (cần chốt Q-2 còn mở: huỷ trong vòng 1 ngày), chính sách bảo mật, hỏi đáp.
- [ ] Xoá toàn bộ review minh hoạ khỏi seed prod; trang chưa có review thì ẩn khối review.
- [ ] Danh sách nhân viên, vai trò, cơ sở; mỗi người đã đăng nhập thử và nối Telegram.

Kỹ thuật:
- [ ] Hai luồng e2e chính xanh trên prod: khách giữ chỗ → nhân viên xác nhận cọc → xuất ca.
- [ ] Lighthouse mobile trang chủ ≥ 0,9, LCP ≤ 2,5 giây.
- [ ] Khôi phục backup thử một lần (runbook Task 14).
- [ ] Cân nhắc lên H-2 (Supabase Pro, backup chính thức) ngay khi có booking thật.

Pháp lý (Nova kiểm với bên tư vấn, spec 7.4):
- [ ] Thông báo website TMĐT trên online.gov.vn.
- [ ] Nội dung đồng ý xử lý dữ liệu cá nhân theo Luật BVDLCN 2025.
- [ ] eSMS brandname (cần giấy phép kinh doanh).

Vận hành:
- [ ] Buổi hướng dẫn nhân viên 30 phút: Cần xử lý, `/xn`, xuất ca.
- [ ] Chạy song song kênh cũ 1–2 tuần; mỗi tối so số chỗ giữa web và inbox.

---

## 7. Việc của Nova, làm song song từ bây giờ

Không chặn code ngay, nhưng chặn các mốc sau nếu để muộn. Xếp theo thời gian chờ dài nhất trước.

| Việc | Chặn mốc | Thời gian chờ |
|---|---|---|
| Tạo Meta App, nộp review `pages_messaging` (cần A-4 đã lên prod và video demo) | M5 | 1–3 tuần |
| Thử bằng tay: Page có tạo/đăng được vào nhóm chat Messenger không (F-2), ghi vào `docs/notes/messenger-group-test.md` | M4, M5 | 1 buổi |
| Tài khoản Supabase, Cloudflare Workers Paid, Hyperdrive, R2, GitHub (Task 0) | M1 | 1 buổi |
| Mua tên miền `.vn` (cần CCCD) | M1 Task 13 | vài ngày |
| eSMS: tài khoản, brandname | M5 | vài ngày đến 2 tuần |
| Tạo bot Telegram qua BotFather, nhóm nội bộ mỗi cơ sở | M5 | 1 buổi |
| Thu dữ liệu thật ở mục 6 | M2 (kịch bản), M3 (cơ sở, lịch), M8 | tuỳ quán |
| Chốt Q-2 (huỷ trong vòng 1 ngày trước giờ chơi thì cọc xử lý thế nào). Q-4 đã chốt 29/11: một Page chung | M3 | quyết định |
| Danh sách kịch bản chơi được ở từng cơ sở | M2 | tuỳ quán |

---

## 8. Rủi ro chính

| Rủi ro | Dấu hiệu sớm | Đường lui |
|---|---|---|
| OpenNext trên Workers chưa hỗ trợ đầy đủ Cache Components; local preview cũng không chạy queue DO | OpenNext build/preview ở Task 11 | Hiện dùng `unstable_cache` và đã build/preview local; cần xác minh queue + revalidation trên tài khoản Cloudflare trước deploy. Nếu lỗi còn chặn, chuyển H-3 (Vercel Pro + Supabase Pro), không đổi domain/code nghiệp vụ |
| Meta không duyệt hoặc duyệt chậm | Hết M4 chưa có kết quả | Ra mắt với SMS + Zalo deep link + Telegram; Messenger bật sau |
| Dữ liệu thật về muộn | Đầu M3 chưa có lịch cơ sở | Build bằng seed dev, nhưng M8 không qua được; dời ngày ra mắt chứ không đưa dữ liệu minh hoạ lên |
| Phạm vi sửa tại chỗ phình ra (muốn đủ như demo) | Trong M6 | Giữ quyết định #2; nhãn giao diện sang Đợt 2 |
| Supabase Free (H-1) không có backup chính thức | Có booking thật | Backup đêm tự làm (Task 14); lên H-2 khi có doanh thu đều |

---

## 9. Bước tiếp theo

1. Làm M0 (mục 2): vá plan Đợt 0 và thiết kế kỹ thuật, dọn tài liệu, commit, tạo remote.
2. Nova làm Task 0 của Đợt 0 và các việc mục 7 có thời gian chờ dài.
3. Chạy Đợt 0 theo plan (đề xuất subagent-driven: 15 task có nhiều chỗ phụ thuộc giao diện giữa nhau).
4. Hết Đợt 0: viết plan M2 dựa trên file thật, ghi tốc độ thật vào bảng mục 3.
