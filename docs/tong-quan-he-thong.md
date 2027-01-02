# Tổng quan hệ thống · X Kịch Bản Sát

Cập nhật 02/01/2027, đối chiếu với code ở `main` (`8b9a8fb`), GitHub, Cloudflare và số dòng trong database production. Đọc file này đầu tiên. Nó nói hệ thống gồm gì, chạy thế nào, vận hành ra sao và còn việc gì.

Lý do của từng quyết định nằm ở [sổ quyết định](notes/dot-0-so-quyet-dinh.md). Các bước deploy và khôi phục nằm ở hai [runbook](#11-tài-liệu-khác).

**Tình trạng:** web khách chạy tại [kichbansat.vn](https://kichbansat.vn) với 36 kịch bản và 5 cơ sở. **Chưa nhận khách đặt được**: chưa có ca, chưa nhập phòng, chưa có tin báo cho nhân viên và chưa có backup. Xem [mục 10](#10-việc-còn-lại).

## 1. Hệ thống gồm những gì

```mermaid
flowchart LR
  K[Khách và nhân viên] --> W["Worker chính<br/>kichbansat-production"]
  W --> C[("Bản trang dựng sẵn<br/>Cache API")]
  W --> N["Next.js 16<br/>qua OpenNext"]
  N --> KV[("KV + D1<br/>cache dữ liệu")]
  N --> H[Hyperdrive] --> DB[("Supabase kbs-prod<br/>Postgres, Singapore")]
  N --> A["Supabase Auth<br/>và Storage"]
  N --> M["Worker xử lý ảnh"] --> A
  T["Cron 5 phút"] --> W
  N -. "chưa cấu hình" .-> X["Telegram, eSMS,<br/>Messenger, Google Sheets"]
```

| Thành phần | Dùng để | Ghi chú |
|---|---|---|
| Worker `kichbansat-production` | Chạy cả web khách, trang nhân viên và trang quản trị | `worker.ts`, cấu hình ở `wrangler.jsonc` → `env.production` |
| Worker `kbs-media-processor-production` | Nén ảnh tải lên thành WebP 480, 960, 1600 px | `workers/media-processor/`, deploy riêng |
| Supabase `kbs-prod` | Database, đăng nhập nhân viên, kho ảnh | Gói Free, Singapore |
| Hyperdrive | Nối Worker với Postgres | Tắt query cache |
| KV, D1, Durable Object | Cache dữ liệu của Next, dấu hết hạn, hàng đợi làm mới | Tạo bởi OpenNext |
| Turnstile | Chặn máy gửi form đặt chỗ | |

Cả web là **một app duy nhất**, chia module bên trong. Không có server riêng, không có CMS ngoài: nội dung sửa ngay trong `/admin`.

## 2. Cấu trúc thư mục

| Thư mục | Nội dung |
|---|---|
| `app/(khach)/` | Trang cho khách: trang chủ, `kich-ban`, `co-so`, `dat-lich`, `ghep-keo`, `tra-cuu`, `dat-cho/[code]`, `doi-ngu-dm`, `bang-xep-hang`, `tin-tuc`, `tu-van`, `hoi-dap`, `huong-dan-tan-thu`, trang thông tin |
| `app/(portal)/` | `nhan-vien` (Ca của tôi, Đăng ký ca, đăng nhập) và `admin` (Cần xử lý, Xếp ca, Lịch mở bán, Nội dung web, Bộ sưu tập & DM, Chiến dịch, Tự động, Nhân sự, Xuất dữ liệu) |
| `app/api/` | `booking`, `city`, `cron/tick`, `health`, `revalidate`, `fonts`, `admin/exports`, webhook Messenger, Sheets, eSMS |
| `modules/booking` | Ca, đặt chỗ, ghép kèo, cọc, xuất ca, lịch nhân viên, DM, bộ sưu tập, chiến dịch |
| `modules/content` | Kịch bản, cơ sở, tin, trang, hỏi đáp, cài đặt, ảnh, font |
| `modules/identity` | Đăng nhập, khoá khi sai nhiều lần, vai trò, tài khoản nhân viên |
| `modules/notifications` | Mẫu tin, lịch nhắc, gửi qua eSMS và Telegram, Messenger |
| `modules/exports` | Xuất CSV, đồng bộ Google Sheets |
| `modules/system` | Hàng đợi việc (outbox), dấu sống của Cron |
| `lib/` | Phần chạm Next, Supabase, Cloudflare: `page-cache.ts`, `auth/`, `supabase/`, `seo.ts`, `city.ts` |
| `ui/` | Component và CSS dùng chung |
| `contracts/` | Kiểu dữ liệu và zod dùng chung |
| `db/` | Schema Drizzle, 43 migration, seed cho dev, script quản trị |
| `public/` | Ảnh bìa, tranh, script của trang khách, `_headers` |
| `scripts/` | Build và deploy Cloudflare, kiểm tra production và SEO |
| `tests/` | `unit`, `integration` (ghi vào database dev), `e2e` (Playwright) |
| `prototype/` | Bản demo cũ, chỉ để đối chiếu, không sửa |

`integrations/` chỉ có chỗ giữ chỗ. Phần nối dịch vụ ngoài nằm trong từng module.

### Ai được import ai

`eslint.config.mjs` ép các luật này, `pnpm lint` báo lỗi khi vi phạm.

| Lớp | Được dùng | Không được dùng |
|---|---|---|
| `app/` | `index.ts` của module, `ui`, `contracts`, `lib` | Ruột module, `next/headers`, `@supabase/ssr` |
| `modules/*` | `db`, `contracts`, `lib`, `index.ts` của module khác | `next/*`, ruột module khác |
| `modules/*/domain` | TypeScript thuần | Mọi thư viện và lớp khác |
| `ui/` | `contracts`, `next/image`, `next/link` | Các phần khác của `next/*` |
| `lib/` | `index.ts` của module, `contracts` | |

## 3. Một lượt xem trang đi qua đâu

Trang khách có ba tầng nhớ. Khi thấy dữ liệu cũ, kiểm tra theo thứ tự này.

| Tầng | Ở đâu | Giữ bao lâu | Làm mới khi |
|---|---|---|---|
| 1. File tĩnh | `public/_headers` | `/_next/static` 1 năm; ảnh bìa, tranh 1 ngày | Deploy mới |
| 2. Trang dựng sẵn | `lib/page-cache.ts` | Trang nội dung: dùng ngay 1 phút, vừa dùng vừa dựng lại tới 10 phút. `/dat-lich`, `/ghep-keo`: 15 giây và 1 phút | Hết giờ hoặc deploy mới |
| 3. Dữ liệu từ database | `content-data.ts`, `home-data.ts`, `discovery.ts` | Nội dung 24 giờ (tag `content`), danh mục theo thành phố 1 giờ (tag `catalog`) | Đăng nội dung trong `/admin`, hoặc gọi `/api/revalidate` |

- Tầng 2 giữ một bản cho mỗi trang, bộ lọc và thành phố, riêng ở từng trung tâm dữ liệu của Cloudflare. Đầu phản hồi `x-kbs-cache` cho biết trang từ đâu ra: `HIT`, `STALE`, `MISS`, hay `FALLBACK` (dựng lỗi nên đưa bản cũ, tối đa 24 giờ, trang chỗ trống tối đa 10 phút).
- Nhân viên đang đăng nhập luôn bỏ qua tầng 2, nên thấy nội dung mới ngay.
- Worker gỡ gói JavaScript của Next khỏi hầu hết trang khách (danh sách ở đầu `worker.ts`). Tương tác của khách chạy bằng `public/roleplay.js` và `public/booking-thumbs.js`. **Component `"use client"` ở các trang đó không chạy trên web thật**, dù chạy đúng khi `pnpm dev`.

## 4. Các luồng nghiệp vụ

### Khách đặt chỗ đến khi xuất ca

1. Admin nhập **phòng** của từng cơ sở rồi tạo **mẫu lịch tuần**, cả hai ở Lịch mở bán. Cron sinh sẵn ca cho 28 ngày tới.
2. Khách chọn ca trong 14 ngày tới và gửi form. Web kiểm Turnstile, giới hạn 10 lần gửi trong 15 phút, rồi khoá ca và giữ chỗ trong cùng một giao dịch, nên hai người không thể cùng lấy chỗ cuối.
3. Yêu cầu ở trạng thái `awaiting_contact` và tin `booking_new` được xếp để báo nhóm nhân viên. Khách nhận mã và link xem lại dùng được 30 ngày. Tra cứu bằng mã và số điện thoại, tối đa 5 lần trong 15 phút.
4. Admin (`/admin`) hoặc người trực page (`/nhan-vien`) liên hệ rồi bấm xác nhận hoặc huỷ. Huỷ thì chỗ được trả lại.
5. Admin ghi cọc hoặc miễn cọc, gán kịch bản, người dẫn và phòng. Web chặn trùng giờ của người dẫn và phòng.
6. **Xuất ca** chỉ bấm được khi đủ năm điều kiện: đủ người, mọi đặt chỗ đã xác nhận và có cọc, đã chốt kịch bản, đã gán người dẫn, đã gán phòng. Xuất rồi thì không đổi được nữa.

Ghép kèo dùng chung luồng này. Chủ kèo mở ca chung, người khác vào được tới 30 phút trước giờ chơi.

Yêu cầu chưa xác nhận **không tự hết hạn**: chỗ vẫn bị giữ cho tới khi có người xác nhận hoặc huỷ.

### Sửa nội dung

Nội dung web → Lưu nháp → Đăng. Mỗi lần đăng giữ một bản cũ để **Hoàn tác**. Bộ sưu tập ở trang chủ có ngày bắt đầu và kết thúc riêng, sửa ở Bộ sưu tập & DM.

Ảnh tải lên đi vào kho riêng `media-uploads`, Worker ảnh nén rồi lưu ở `public-media`.

### Việc chạy nền

Cron gọi `/api/cron/tick` mỗi 5 phút, và thêm một lượt lúc 06:30 giờ Việt Nam. Mỗi lượt: ghi dấu sống, sinh ca, dọn bộ đếm giới hạn, xếp tin nhắc đến hạn, rồi xử lý tối đa 50 việc trong `outbox_events`. Việc lỗi được thử lại sau 1, 5, 30 và 120 phút, sau đó chuyển `dead` và báo Telegram.

| Tin tự động | Gửi cho | Kênh |
|---|---|---|
| Nhận yêu cầu, xác nhận, chốt ca, nhắc 24 giờ, nhắc 1 giờ | Khách | eSMS |
| Khách vừa đặt (`booking_new`), còn 12 giờ và 2 giờ mà chưa liên hệ khách, tóm tắt ca trước 3 giờ | Nhân viên | Telegram |

Tin khách vừa đặt đến nhóm trong vòng 5 phút, theo nhịp cron. Tin chỉ có mã, kịch bản, số người, cơ sở và giờ, không có tên hay số điện thoại của khách. Nếu đã có người xác nhận hoặc huỷ trước khi tin đi thì web bỏ tin đó. Mọi cơ sở dùng chung một nhóm.

Trên production mọi tin đang **tắt** và chưa có kênh nào. Web không cho bật một tin khi kênh của nó chưa cấu hình.

## 5. Database

Mọi bảng đều bật RLS. Production đã có đủ 42 migration (`0000` đến `0041`), nặng 14 MB.

| Nhóm | Bảng |
|---|---|
| Nội dung | `scenarios`, `genres`, `scenario_genres`, `scenario_locations`, `locations`, `rooms`, `news_posts`, `content_pages`, `faq_entries`, `site_settings`, `media`, `content_drafts`, `content_revisions`, `web_fonts`, `typography` |
| Bộ sưu tập, cộng đồng | `shelf_entries`, `promotions`, `ranking_issues`, `venue_figures`, `dm_profiles`, `dm_scripts`, `guest_reviews` |
| Ca và đặt chỗ | `slot_templates`, `slots`, `bookings`, `booking_payments`, `booking_access_tokens`, `booking_submit_limits`, `booking_lookup_limits`, `sessions` |
| Nhân viên | `staff`, `staff_roles`, `staff_calendar`, `login_attempts` |
| Hệ thống | `outbox_events`, `automations`, `notifications_log`, `messenger_referral_links`, `export_log`, `sheet_sync_log`, `audit_log`, `system_heartbeat` |

- Migration đã áp thì không sửa. Sửa sai bằng migration mới, và bản code đang chạy vẫn phải chạy được với database mới.
- `bookings` chứa tên, số điện thoại khách. Không đưa dữ liệu này vào log, test hay chat.

## 6. Phân quyền và bảo mật

| Vai trò | Vào được |
|---|---|
| `admin` | Toàn bộ `/admin` |
| `page_duty` (theo cơ sở) | `/nhan-vien`: xác nhận, huỷ yêu cầu của cơ sở mình; đăng ký giờ rảnh |
| `gm` (theo cơ sở) | `/nhan-vien`: ca của mình, đăng ký giờ rảnh |

- `proxy.ts` chỉ đẩy người chưa đăng nhập đi chỗ khác. Chốt thật là `requireRole()`, gọi trong từng trang và từng action. Trang Xếp ca và Đăng ký ca gọi trong `CalendarPage.tsx` dùng chung.
- **Thực tế của code:** các module đọc ghi bằng `withService()`, tức bỏ qua RLS, sau khi `requireRole()` đã kiểm. `withUser()` chỉ dùng khi đọc phiên đăng nhập. RLS là lớp chặn cho khoá công khai của Supabase, **không** đỡ được nếu một action quên gọi `requireRole()`.
- Đăng nhập sai 10 lần trong 15 phút thì khoá 15 phút.
- Cron và `/api/revalidate` cần `CRON_SECRET`. Webhook Sheets và Messenger kiểm chữ ký.
- Repo **công khai**. Không commit giá trị bí mật, mã tài khoản Cloudflare hay subdomain workers.dev.

## 7. Môi trường và cấu hình

| | Máy dev | CI | Bản thử | Production |
|---|---|---|---|---|
| Chạy ở | `pnpm dev` | GitHub Actions | `kichbansat-preview` | `kichbansat-production` |
| Database | `kbs-dev` | `kbs-dev` | `kbs-dev` | `kbs-prod` |
| Cấu hình | `.env.local` | Secret của repo | `.env.local` | `.env.kbs-prod.local` và secret của Worker |
| Cron | Không | Không | Không | Có |
| Cho Google đọc | Không | | Không | Có |

- Máy dev, CI và bản thử **dùng chung một database**. Không chạy test tích hợp hay e2e trên máy khi CI đang chạy.
- Secret của Worker đã có: `CRON_SECRET`, `SUPABASE_SERVICE_ROLE_KEY`, `TURNSTILE_SECRET_KEY`, `MEDIA_PROCESSOR_URL`, `MEDIA_PROCESSOR_SECRET`. Chưa có: nhóm `TELEGRAM_*`, `ESMS_*`, `MESSENGER_*`, `SHEETS_*`, và Sentry.
- `cacheComponents` đang **tắt** vì OpenNext chưa hỗ trợ đủ. Vì vậy `'use cache'`, `cacheLife()` không dùng được; dùng `unstable_cache` với tag, và `connection()` để buộc dựng theo từng lượt.

## 8. Vận hành hằng ngày

### Đưa bản mới lên

1. Mở PR, chờ CI xanh (khoảng 13 phút), gộp vào `main`, chờ CI của `main` xanh.
2. Chạy lệnh dưới đây. `caffeinate` giữ máy không ngủ giữa chừng.

   ```bash
   caffeinate -is pnpm deploy:production
   ```

3. Có migration mới thì thêm `--migrate`. Lệnh tự dừng nếu bạn quên.
4. Lệnh in sẵn câu quay lại bản trước. Quay lại chỉ đổi code, không đổi database.

Không deploy bằng lệnh khác: build thẳng trong thư mục dự án sẽ lẫn dữ liệu dev.

### Kiểm tra nhanh

| Xem | Tốt là |
|---|---|
| [kichbansat.vn/api/health](https://kichbansat.vn/api/health) | `"ok":true`, `cronAt` cách hiện tại dưới 10 phút, `version` đúng commit vừa lên |
| `/admin` → Cần xử lý | Không còn yêu cầu nào để lâu |
| `/admin/tu-dong-hoa` | Không có tin `failed` (sau khi bật kênh) |
| Cloudflare → Worker → Metrics | Không có `Exceeded CPU` |
| Google Search Console | Sitemap trạng thái Success |

### Khi có sự cố

| Triệu chứng | Nguyên nhân thường gặp | Làm gì |
|---|---|---|
| Khách thấy lỗi 503 | Quá 10 ms CPU của gói Free, thường ở trang chưa có bản dựng sẵn | Chờ vài phút. Xem `wrangler tail`. Lặp lại thì nâng Workers Paid |
| Sửa nội dung mà khách chưa thấy | Tầng 2 chưa hết giờ | Chờ 1 đến 10 phút |
| Sửa thẳng trong database mà web không đổi | Tầng 3 giữ tới 24 giờ | Gọi `POST /api/revalidate` với `CRON_SECRET` |
| Deploy lỗi ở bước ghi cache | Hết 1.000 lượt ghi KV trong ngày | Chờ tới 7:00 sáng. Web vẫn chạy |
| Deploy báo quá giờ ở bước kiểm tra web | Máy Mac ngủ | Kiểm `/api/health`, rồi chạy lại `node scripts/check-public-seo.mjs https://kichbansat.vn` |
| `login.test` đỏ trên CI, không có mã lỗi | Supabase chặn tạm vì đăng nhập quá nhiều | Chờ rồi chạy lại riêng phần đỏ |
| `cronAt` đứng yên | Cron hoặc `CRON_SECRET` lỗi | Xem log Worker. Trong lúc đó ca mới không được sinh, tin không được gửi |
| Nhân viên bị khoá đăng nhập | Sai 10 lần | Chờ 15 phút. Đặt lại mật khẩu ở Nhân sự không mở khoá sớm hơn |

Không thử tải dồn dập lên web thật: ngày 01/01/2027 việc đó đã làm khách gặp 503 trong một lúc.

### Giới hạn của gói miễn phí

| Dịch vụ | Giới hạn | Hiện tại |
|---|---|---|
| Workers CPU | 10 ms mỗi lượt | Lượt xem có bản sẵn 1–6 ms; dựng trang 26–589 ms |
| Workers lượt gọi | 100.000 mỗi ngày | Khoảng 1.900 trong 24 giờ tới tối 01/01 |
| Ghi KV | 1.000 mỗi ngày | Mỗi lần deploy ghi khoảng 5 |
| Dung lượng Worker | 3 MiB sau khi nén | 2,5 MiB, lệnh deploy tự kiểm |
| Supabase Free | Không có backup, tối đa 2 project | Đã có `kbs-dev` và `kbs-prod` |

Gửi form đặt chỗ, tra cứu và mọi trang quản trị **không** dùng được bản dựng sẵn. Chưa đo riêng từng trang, nhưng mọi lượt dựng đã đo đều vượt 10 ms. Đây là lý do nên nâng Workers Paid (từ 5 USD mỗi tháng) trước khi nhận khách thật.

## 9. Làm việc trên code

```bash
pnpm typecheck && pnpm lint && pnpm test --project unit
```

- Test tích hợp: `pnpm test --project integration`. Test trình duyệt: `pnpm test:e2e`, tự build trước khi chạy.
- CI chạy đủ: kiểu, lint, unit, kiểm migration, `pnpm audit` mức cao, tích hợp, build Next, build Worker, e2e.
- `pnpm build` dùng Webpack vì Turbopack bị treo ở Next 16.4.6.
- Trước khi sửa phần Next, đọc tài liệu trong `node_modules/next/dist/docs/`: bản này khác các bản cũ.

## 10. Việc còn lại

GitHub ngày 02/01/2027: không có issue hay PR nào mở, CI của `main` xanh. Danh sách dưới đây lấy từ code, database production và các ghi chú còn mở.

### A. Phải xong trước khi nhận khách đặt

| # | Việc | Vì sao | Ai làm |
|---|---|---|---|
| A2 | Đưa **tin báo nhân viên khi có khách đặt** lên web thật | Đã làm trong code ngày 02/01/2027, có migration `0042`. Chưa bật thì nhân viên chỉ biết khi tự mở portal | Claude, khi Nova cho lên |
| A3 | Tạo bot Telegram và nhóm nội bộ ([cách làm](runbooks/trien-khai-production.md#bot-telegram-cho-nhóm-nhân-viên)), rồi bật `booking_new` ở Tự động hoá | Chưa có kênh nào | Nova |
| A4 | Nhập phòng và mẫu lịch tuần của từng cơ sở, ở Lịch mở bán | Production có 0 phòng và 0 ca, trang đặt lịch đang trống. Thiếu phòng thì không gán được ca, không xuất được ca | Nova gửi danh sách phòng và lịch |
| A5 | Tạo tài khoản nhân viên: trực page và người dẫn ở từng cơ sở | Production mới có 1 tài khoản | Nova |
| A6 | Bật **backup hằng đêm** | Chưa có bản sao nào. Mất database là mất hết đặt chỗ | Nova mở R2, Claude làm phần còn lại |
| A7 | Trang Cọc và huỷ; chốt Q-2: khách huỷ trong vòng 1 ngày thì cọc xử lý thế nào | Trang chưa có nội dung | Nova quyết |
| A8 | Nâng Workers Paid | Gửi form đặt chỗ không dùng được bản dựng sẵn, nên dễ gặp 503 lúc đông | Nova quyết và thanh toán |
| A9 | Chạy thử trọn vòng trên production: đặt, xác nhận, cọc, gán, xuất ca | Chưa ai thử trên web thật | Claude và Nova |

### B. Nội dung và kênh liên hệ (Nova)

- Link Messenger và số Zalo của tiệm.
- Địa chỉ Hải Phòng và Bắc Ninh.
- Thông tin và poster "Tự sự lưu manh". Kệ **Mới ra** chỉ có London và hết hạn ngày 31/01/2027.
- Hỏi đáp (chưa có câu nào công khai), tin tức, hồ sơ DM, duyệt trang chính sách bảo mật.
- Thông báo website trên online.gov.vn, tên thương hiệu eSMS: hỏi bên tư vấn.

### C. An toàn của repo và quy trình

| # | Việc | Hiện tại |
|---|---|---|
| C1 | Bật **secret scanning** và **push protection** | Đang tắt, trong khi repo công khai |
| C2 | Bật cảnh báo Dependabot | Đang tắt |
| C3 | Bảo vệ nhánh `main`: bắt buộc PR và CI xanh | Chưa bảo vệ, đẩy thẳng được |
| C4 | Xoá 10 nhánh đã gộp, bật tự xoá nhánh sau khi gộp | Nhánh cũ còn nguyên |
| C5 | Deploy qua GitHub | Chưa bật: environment `production` thiếu 4 secret, 2 biến và người duyệt; repo thiếu biến `PRODUCTION_DEPLOY_ENABLED`. Lệnh trên máy Nova vẫn đủ dùng |
| C6 | Theo dõi web sập và lỗi | Chưa có Sentry hay công cụ báo khi `/api/health` hỏng |

### D. Kỹ thuật, làm sau

- Yêu cầu chưa xác nhận nên tự hết hạn để trả chỗ.
- Mở một ca lẻ: hàm `openSlot` có sẵn nhưng chưa có màn nào gọi, hiện chỉ mở được bằng mẫu tuần.
- Lệnh deploy nên tự giữ máy không ngủ.
- Nâng Next 16.4.6 lên 16.5, OpenNext 1.20 lên 1.21, thử ở bản thử trước. `pnpm audit` còn 10 cảnh báo mức thấp và vừa, không có mức cao.
- Dọn `public/booking.js` và `public/booking-menu35.js`: trang chỉ nạp `booking-thumbs.js`, nhưng `scripts/free-preview` còn sửa `booking.js`.
- Sao nửa điểm cho độ khó: "Thông báo tìm người" và "Ngôi Nhà Ngọt Ngào" trên poster là 4,5.
- Kiểm tra trên production: ghim "Ca của tôi" lên iPhone và Android, Lighthouse, hàng đợi làm mới cache.
- Hai chỗ trong `CLAUDE.md` lệch với code: quy ước `withUser` (xem mục 6) và phần Cache Components (xem mục 7). Cần chốt là sửa code hay sửa quy ước.

## 11. Tài liệu khác

| File | Khi nào đọc |
|---|---|
| [Triển khai production](runbooks/trien-khai-production.md) | Deploy, secret, tên miền, quay lại bản trước |
| [Backup và khôi phục](runbooks/khoi-phuc-backup.md) | Bật backup, khôi phục dữ liệu |
| [Sổ quyết định](notes/dot-0-so-quyet-dinh.md) | Muốn biết vì sao làm thế này |
| [Kiến thức Đợt 0](notes/dot-0-kien-thuc.md) | Cài máy lần đầu, kiến thức Supabase và công cụ |
| [Ghi chú OpenNext](notes/opennext-issues.md) | Lỗi riêng của Next trên Cloudflare |
| [Lộ trình](superpowers/plans/2026-11-29-lo-trinh-hoan-thien-website.md) | Các mốc M0–M8, checklist ra mắt |
| [Spec nghiệp vụ](../spec-v0.1.md), [thiết kế kỹ thuật](superpowers/specs/2026-11-16-kien-truc-ky-thuat-design.md) | Luật nghiệp vụ và thiết kế gốc |
| [`PRODUCT.md`](../PRODUCT.md), [`DESIGN.md`](../DESIGN.md) | Nguyên tắc sản phẩm, hệ thiết kế |
