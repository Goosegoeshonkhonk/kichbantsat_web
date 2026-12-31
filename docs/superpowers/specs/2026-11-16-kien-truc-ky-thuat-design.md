# Thiết kế kỹ thuật · X Kịch Bản Sát (bản thật)

Ngày: 2026-11-16 · Trạng thái: **Đã duyệt 16/11/2026 theo các đề xuất mặc định ở mục 11** · Nguồn: `spec-v0.1.md`, `PRODUCT.md`, `DESIGN.md`, `demo-v2.html`

> **Hosting hiện hành: H-1** (Cloudflare Workers Paid + Supabase Free, chốt 16/11; chi tiết mục 6). Mục 3 giữ lại các phương án lịch sử để đối chiếu; cấu hình vận hành hiện hành nằm ở mục 4–7. **Sửa 10/12**: làm rõ outbox at-least-once, add-on cơ sở trong booking, ngưỡng hiệu năng và luồng release.

Tài liệu này trả lời câu hỏi: **code bản thật như thế nào** để vừa nhanh, vừa an toàn, vừa giữ được UI/UX đã chốt trong demo, vừa dễ nối với bên ngoài (Meta, Zalo, SMS, Google Sheet, bên thứ ba sau này), và **host ở đâu** trong ngân sách dưới 2 triệu/tháng.

Nó không thay spec nghiệp vụ. Mọi luật BR-xx, AC-xx, thuật ngữ mục 1.5 giữ nguyên. Chỗ nào kỹ thuật buộc phải sửa nghiệp vụ, tài liệu nói rõ ở mục 2.

---

## 1. Ý định và lý do

**Mục tiêu.** Đưa prototype `demo-v2.html` (web khách + portal nhân viên + admin sửa nội dung tại chỗ) thành sản phẩm vận hành thật cho 1 cơ sở, mở rộng lên 3 cơ sở trong 12 tháng, hàng trăm ca/tuần, do một người (Nova) build và vận hành cùng Claude, không có dev chuyên.

**Điều đó kéo theo ba ràng buộc chi phối mọi quyết định bên dưới:**

1. **Ít bộ phận chuyển động nhất có thể.** Mỗi dịch vụ thêm vào là một thứ nữa phải cập nhật, backup, debug lúc 23h thứ 7. Một codebase, một ngôn ngữ (TypeScript), một nơi chứa logic nghiệp vụ.
2. **Luật nghiệp vụ là tài sản.** 60 BR trong spec là thứ khó nhất; nó phải nằm ở một chỗ, viết thuần (không dính framework), test được bằng unit test. Framework, DB, hosting đều thay được; luật thì không.
3. **Tích hợp là adapter, không phải lõi.** Meta, Zalo, eSMS, Resend, Telegram, Google Sheet đều có thể đổi API, bị từ chối review, hoặc bị thay. Chúng đứng sau một giao diện chung; lõi không biết Meta là gì.

### 1.1 Mục tiêu (goals)
- Web khách load dưới 2 giây trên 4G điện thoại tầm trung; giữ chỗ xong trong một phút (PRODUCT.md).
- Nhân viên nhìn màn "Cần xử lý" thấy đúng trạng thái trong ≤ 15 giây sau khi có thay đổi.
- Không mất booking, không gửi trùng tin nhắc, không hai khách lấy cùng một chỗ (AC-02, AC-06).
- Admin sửa nội dung web tại chỗ như demo (BR-48, 50, 56, 58, 59), có nháp, có đăng, có nhật ký.
- Thêm kênh/đối tác mới (ví dụ Zalo ZNS, một app POS sau này) mà không sửa lõi.
- Tổng chi phí hạ tầng cố định ≤ 1,3 triệu/tháng ở 1 cơ sở, ≤ 2 triệu ở 3 cơ sở.

### 1.2 Không làm (non-goals)
- Không multi-tenant cho chủ khác, không đa ngôn ngữ, không tài khoản khách, không POS/kho (spec 1.4).
- Không build app di động native; portal là web responsive (đã chốt trong demo).
- Không xây cổng thanh toán ở đợt 1 (spec 5.3b).

### 1.3 Thất bại dù chạy được (anti-goals)
- Logic nghiệp vụ rải trong 3 nơi (DB trigger, CMS flow, route handler) khiến không ai biết vì sao một tin nhắc được gửi.
- Một dịch vụ "free tier" tự ngủ hoặc tự xoá dữ liệu khiến web khách treo tối thứ 7.
- Admin sửa nội dung bằng HTML thô có thể chèn script (XSS) vào web khách.
- Số điện thoại khách lộ qua log, URL hoặc link tra cứu đoán được.

---

## 2. Những điều khảo sát thấy mà spec chưa tính

Đây là các phát hiện làm thay đổi cách build. Mỗi mục ghi rõ ảnh hưởng.

| # | Phát hiện | Ảnh hưởng |
|---|---|---|
| F-1 | **Vercel Hobby cấm dùng thương mại** và chỉ cho cron chạy **1 lần/ngày**. Spec cần cron 5 phút và đây là website kinh doanh. | Phải dùng Vercel Pro (~520k/tháng) hoặc nền tảng khác. Mục 6 tính lại chi phí. |
| F-2 | **Chưa có API để bot đăng vào nhóm chat Messenger.** Tài liệu Send API của Messenger Platform chỉ mô tả gửi 1-1 giữa Page và người dùng (ID người dùng gắn theo Page); không thấy API tạo nhóm, mời vào nhóm hay đăng vào nhóm. Đây chính là GAP-19 spec để ngỏ. Cần thử thật với Page của quán trong đợt 0 trước khi chốt. | BR-13a (bot đăng tổng hợp ca vào nhóm nội bộ) và BR-54 (`/xn` trong nhóm nội bộ) **phải chạy trên Telegram** cho nhóm nội bộ (spec Q-3 đã nghiêng về Telegram). "Nhóm Messenger của ca" cho khách vẫn là nhóm do nhân viên tạo tay; bot chỉ nhắn 1-1 cho từng khách qua m.me ref. BR-45 (link review vào nhóm) → gửi 1-1 cho từng khách. |
| F-3 | Demo là **vanilla JS toàn cục, render bằng chuỗi HTML + innerHTML** (293 KB JS/CSS). Tái dùng được: CSS, token thiết kế, câu chữ, cấu trúc màn. Không tái dùng được: JS (không có kiểm soát XSS, không type, không test). | Port lại từng màn theo cấu trúc demo, viết mới logic. Mục 5.4. |
| F-4 | Demo lưu mọi thứ trong localStorage, kể cả mật khẩu dạng chữ thường (`portal-auth.js`). Đây là prototype, đúng như ghi chú trong file. | Bản thật dùng dịch vụ auth chuẩn (mục 7.1). Không kế thừa gì từ `portal-auth.js`. |
| F-5 | **Directus** (spec mục 2) cho admin CMS sẵn, nhưng demo đã định nghĩa admin là **sửa tại chỗ trên web khách** (BR-48…59) chứ không phải màn CMS bảng. Directus khi đó chỉ còn vai trò "API + phân quyền", trong khi logic transaction (AC-02), cron, bot đều phải viết code ngoài Directus. Directus cũng cần 1 server chạy liên tục (~250–500k/tháng) và là bộ phận thứ hai phải vận hành. | Đề xuất bỏ Directus, gom về một ứng dụng Next.js (mục 3). Đây là **quyết định cần Nova chốt**. |
| F-6 | Google Fonts tải từ bên ngoài (demo). Với mạng VN, fonts.googleapis.com đôi khi chậm hoặc bị chặn DNS. | Bundle Fontsource CSS và font subsets local; build và trình duyệt không gọi Google Fonts. |
| F-7 | Luật Bảo vệ dữ liệu cá nhân 2025 (hiệu lực 01/01/2026) và Nghị định 13/2023: SĐT khách là dữ liệu cá nhân; cần đồng ý rõ, mục đích rõ, có cách xoá khi khách yêu cầu. Web có chức năng đặt chỗ + cọc có thể thuộc diện **thông báo website TMĐT với Bộ Công Thương** (NĐ 52/2013, 85/2021). | Mục 7.4. Phần pháp lý là việc Nova kiểm tra với bên tư vấn; tài liệu này chỉ chuẩn bị kỹ thuật (consent, xoá, log truy cập). |
| F-8 | Máy Nova chưa có Docker. | Không chọn giải pháp cần Docker để dev (Supabase local, Directus local). Dev dùng project cloud riêng. |

---

## 3. Các phương án kiến trúc

Bốn phương án đã cân nhắc. Hai phương án đầu bị loại, hai phương án sau được so sánh chi tiết.

### Bị loại

**P-A · Giữ nguyên spec: Next.js + Directus + Neon + R2.** Bị loại vì F-5: hai hệ thống, logic tách đôi, thêm một server phải nuôi, và lợi ích chính của Directus (admin UI bảng) không phải thứ demo cần. Chi phí cao hơn P-C khoảng 300–500k/tháng mà không bớt việc.

**P-B · VPS Việt Nam tự host tất cả (Vietnix/AZDIGI ~200–300k, Docker + Postgres + Caddy).** Rẻ nhất và độ trễ tốt nhất, nhưng toàn bộ việc vận hành (vá bảo mật OS, backup, giám sát, hết đĩa, SSL) rơi lên một người không phải dev. Một đêm thứ 7 mất server là mất doanh thu. Loại cho đợt 1; có thể xem lại khi có người vận hành kỹ thuật.

### So sánh hai phương án còn lại

| Tiêu chí | **P-C · Next.js + Supabase (khuyến nghị)** | P-D · Next.js trên Cloudflare Workers + Neon |
|---|---|---|
| Ứng dụng | Một app Next.js (App Router) chứa web khách, `/nhan-vien`, `/admin`, API, cron, webhook | Như P-C, build qua OpenNext cho Workers |
| CSDL | Supabase Postgres (Singapore), có backup ngày, PITR tuỳ chọn | Neon Postgres (Singapore), scale-to-zero |
| Auth nhân viên | Supabase Auth (email + mật khẩu, MFA tuỳ chọn, rate limit sẵn) | Tự dựng với Auth.js hoặc Better Auth |
| Lưu ảnh | Supabase Storage (S3-compatible) hoặc Cloudflare R2 | Cloudflare R2 |
| Cron 5 phút | Vercel Cron (Pro) gọi `/api/cron/tick` | Workers Cron Triggers (có sẵn, miễn phí) |
| Realtime màn "Cần xử lý" | Supabase Realtime (Postgres changes) | Polling 15 giây |
| Hosting web | Vercel Pro, function ở `sin1` (Singapore) | Cloudflare Workers Paid, chạy ở PoP Hà Nội / TP.HCM |
| Chi phí cố định (1 cơ sở) | ~1,17 triệu (Vercel Pro 20 $ + Supabase Pro 25 $) | ~0,65 triệu (Workers 5 $ + Neon Launch 19 $) |
| Độ chín với Next.js | Rất cao; Claude và cộng đồng có nhiều tài liệu nhất | OpenNext cho Workers còn trẻ, một số tính năng Next (ISR, image) có giới hạn |
| Rủi ro free-tier ngủ | Supabase Free ngủ sau 7 ngày không dùng; **phải lên Pro khi ra mắt** | Neon Free cold-start ~0,5–1 giây sau 5 phút rảnh; **phải lên Launch** |
| Ops cho một người | Thấp nhất: dashboard, log, backup đều có sẵn | Thấp, nhưng debug Workers khó hơn Node thường |

**Khuyến nghị: P-C.** Lý do: với một người build cùng Claude, thứ đắt nhất là thời gian debug, không phải 500k/tháng. P-C là tổ hợp có nhiều tài liệu nhất, ít bất ngờ nhất, và có sẵn auth, storage, realtime, backup mà không phải tự ghép. Chi phí vẫn trong ngân sách. Khi doanh thu ổn và muốn tối ưu chi phí, chuyển sang P-D là chuyện của phần hosting, không đụng code nghiệp vụ (xem mục 6.5 về tính di động).

**Cái gì KHÔNG phụ thuộc vào lựa chọn P-C/P-D:** cấu trúc module (mục 4), luật nghiệp vụ, schema DB (Postgres cả hai), adapter tích hợp, UI. Nova có thể chốt P-C bây giờ và đổi sau với chi phí thấp.

---

## 4. Kiến trúc: modular monolith

### 4.1 Hình tổng thể

```
                 ┌──────────────────────────── Cloudflare (DNS, proxy, WAF) ──────────────────────────────────┐
Khách (điện thoại) ──►  kichbansat.vn           ──►  Next.js qua OpenNext trên Cloudflare Workers               │
Nhân viên / Admin ──►  kichbansat.vn/nhan-vien   ──►    ├─ app/           (web khách · portal · admin)          │
                       kichbansat.vn/admin       ──►    ├─ modules/       (lõi nghiệp vụ, thuần TypeScript)     │
Meta · Zalo · Telegram · Sheets ──► /api/webhooks/*     ├─ integrations/  (adapter từng dịch vụ ngoài)          │
Đối tác sau này ──────────────► /api/v1/*               └─ api/cron/tick (Workers Cron → service binding)      │
                                                              │                                                 │
                                                              ▼                                                 │
                                                   Supabase (Singapore)                                         │
                                                   Postgres · Auth · Storage · Realtime                          │
                                                                                                                │
Gửi ra: Meta Send API · Zalo ZNS · eSMS · Resend · Telegram Bot API · Google Apps Script (qua adapter)          │
└───────────────────────────────────────────────────────────────────────────────────────────────────────────────┘
```

Một repo, một app, một lần deploy. "Modular" nằm ở **ranh giới import được ép bằng lint**, không ở số lượng dịch vụ.

### 4.2 Cấu trúc thư mục

```
kichbansat/
├─ app/                         # Next.js App Router: chỉ UI và wiring, không có luật nghiệp vụ
│  ├─ (khach)/                  # web khách: /, /kich-ban, /kich-ban/[slug], /co-so/[slug], /dat-lich, /dat-cho/[code], /tin-tuc, ... (bảng đủ ở 5.2)
│  ├─ nhan-vien/                # portal nhân viên: ca của tôi, lịch rảnh, review của tôi, inbox, nhóm ghép
│  ├─ admin/                    # admin: cần xử lý, xuất ca, lịch DM, lương, tự động, nội dung web, settings
│  └─ api/
│     ├─ webhooks/{meta,zalo,telegram,sheets}/route.ts
│     ├─ cron/tick/route.ts
│     └─ v1/                    # API công khai có khoá, cho đối tác (mục 4.5)
├─ modules/                     # LÕI. Mỗi module: domain/ (luật thuần) · repo/ (truy vấn DB) · service/ (use case) · index.ts (API công khai của module)
│  ├─ content/                  # kịch bản, thể loại, bài tin, trang tĩnh, FAQ, thông tin quán, meta chia sẻ; nháp → đăng; revisions
│  ├─ booking/                  # slot, giữ chỗ, nhóm ghép, yêu cầu giờ, tra cứu; tính "phù hợp" theo số người + cách đi
│  ├─ deposit/                  # cọc: ghi nhận thực nhận, miễn cọc, cọc trước (`truoc`), phí còn lại; parser lệnh /xn
│  ├─ sessions/                 # "ca": 5 điều kiện (BR-13b), chốt kịch bản, gán DM/phòng, xuất ca, tổng hợp ca
│  ├─ scheduling/               # lịch rảnh 3 chế độ, khoá 23:59 D−1, gợi ý chia ca, chặn/cảnh báo trùng giờ (BR-53/55), duty roster
│  ├─ notifications/            # catalog tự động hoá (5.5b), mẫu tin có biến, outbox, chọn kênh theo ưu tiên, notifications_log
│  ├─ inbox/                    # hội thoại Meta, gán người trực, khớp booking, trả lời
│  ├─ reviews/                  # review kịch bản và người dẫn, duyệt/xuất
│  ├─ payroll/                  # bảng lương tháng, lock, paid
│  ├─ identity/                 # nhân sự, vai trò, quyền; map Supabase user ↔ staff; liên kết Telegram
│  ├─ audit/                    # nhật ký thay đổi (ai, lúc nào, cũ → mới) dùng chung
│  └─ exports/                  # CSV theo khoảng ngày, export_log (BR-46)
├─ integrations/                # ADAPTER. Mỗi thư mục cài một interface khai báo trong modules/notifications hoặc modules/inbox
│  ├─ meta/                     # Graph API: send, webhook verify, referral
│  ├─ zalo/                     # ZNS (sau), OA webhook
│  ├─ esms/                     # SMS
│  ├─ resend/                   # email
│  ├─ telegram/                 # bot nội bộ: nhóm, lệnh /xn /ca /cham /nhom /note /ranh
│  └─ sheets/                   # Apps Script đồng bộ hai chiều
├─ db/                          # schema (Drizzle), migrations, seed, RLS policies (SQL)
├─ ui/                          # token từ DESIGN.md, component dùng chung, 2 "surface": paper (khách) và ops (portal)
├─ contracts/                   # zod schema + OpenAPI cho /api/v1 và payload webhook ra ngoài
├─ tests/                       # unit (modules), integration (DB), e2e (Playwright)
└─ docs/
```

**Luật ranh giới (ép bằng `eslint-plugin-boundaries`):**
- `app/*` chỉ import `modules/*/index.ts`, `ui/*`, `contracts/*`, `lib/*`. Không import `db/` trực tiếp, không import `integrations/`.
- `lib/*` (bổ sung khi lập plan đợt 0): lớp adapter nền tảng mỏng, nơi **duy nhất** được chạm `next/headers`, `next/navigation`, `@supabase/ssr` (client Supabase theo cookie, `requireRole` có redirect). `app/` và `modules/*/service|repo` được import `lib/`.
- `modules/*` chỉ import `db/`, `contracts/`, `lib/`, và các module khác qua `index.ts`. Không import `next/*`, không import `integrations/`, không import `app/`.
- `integrations/*` chỉ import `contracts/` và interface từ `modules/notifications`, `modules/inbox`. Không import `app/`.
- `modules/*/domain/*` không import gì ngoài TypeScript thuần: đây là nơi viết BR-xx và unit test.

Khi nào tách thành monorepo nhiều package: chỉ khi xuất hiện app thứ hai (ví dụ worker chạy dài). Hiện không cần.

### 4.3 Module giao tiếp với nhau thế nào

Hai cách, không có cách thứ ba:

1. **Gọi trực tiếp qua `index.ts`** khi cần kết quả ngay (booking hỏi sessions "slot này còn chỗ không").
2. **Sự kiện qua bảng `outbox_events`** khi không cần kết quả ngay và không được mất (booking tạo xong → notifications gửi xác nhận, sheets đồng bộ, audit ghi).

Outbox là trái tim của độ tin cậy:
- Ghi sự kiện **trong cùng transaction** với thay đổi dữ liệu. Không bao giờ "lưu xong rồi gọi API ngoài": nếu API ngoài chết, dữ liệu vẫn nhất quán và sự kiện chờ xử lý.
- `/api/cron/tick` (5 phút) và trigger sau mỗi request quan trọng rút sự kiện chưa xử lý, giao cho handler, ghi kết quả. Handler **idempotent** (chạy 2 lần cho cùng sự kiện cho cùng kết quả), khoá bằng `SELECT ... FOR UPDATE SKIP LOCKED`.
- Mỗi tin nhắn gửi ra ghi `notifications_log` với unique `(automation_key, target_id, event_id)` → đúng 1 lần (AC-06, BR-47).
- Thất bại → retry theo backoff (1, 5, 30 phút, 2 giờ), sau 5 lần → `dead` và báo admin qua Telegram.

### 4.4 Tích hợp ngoài: cổng (port) và adapter

Trong `modules/notifications` khai báo:

```ts
interface MessageChannel {
  key: 'messenger' | 'zalo_zns' | 'sms' | 'email' | 'telegram'
  canReach(target: Recipient): boolean          // có psid? có SĐT? trong cửa sổ 24h?
  send(msg: RenderedMessage): Promise<SendResult> // ok | rejected(reason) | transient_error
}
```

Mỗi thư mục trong `integrations/` cài một `MessageChannel`. Nhắc lịch khách ưu tiên SMS CSKH; Messenger chỉ khi đang trong cửa sổ tiêu chuẩn hoặc use case còn được Meta cho phép; không dùng `CONFIRMED_EVENT_UPDATE` từ 27/04/2026. ZNS có thể được ưu tiên sau khi OA/provider được duyệt. Kênh nội bộ dùng Telegram. Chọn kênh nằm trong lõi, không trong adapter.

Webhook vào (`/api/webhooks/*`): mỗi route chỉ làm ba việc: **xác thực chữ ký → chuẩn hoá thành sự kiện nội bộ → ghi `inbound_events` và trả 200 ngay**. Xử lý thật chạy sau qua outbox. Lý do: Meta yêu cầu trả lời trong vài giây và sẽ gửi lại nếu không, nên xử lý nặng trong webhook là nguồn lỗi trùng.

### 4.5 API cho đối tác (chuẩn bị, chưa mở ở đợt 1)

- `/api/v1/*` phiên bản hoá bằng đường dẫn; `contracts/` sinh OpenAPI từ zod để đối tác đọc.
- Xác thực bằng API key dạng `kbs_live_...`, lưu hash, gắn scope (`bookings:read`, `slots:read`, `content:read`), rate limit theo key.
- Webhook ra (bảng `webhook_endpoints`): đối tác đăng ký URL + secret; mỗi sự kiện gửi kèm `X-KBS-Signature` HMAC-SHA256 và `X-KBS-Event-Id` để chống trùng; retry như outbox.
- Mọi thứ trên dùng lại outbox và audit, nên khi cần mở, việc là viết route, không phải sửa lõi.

---

## 5. Dữ liệu, hiệu năng, UI

### 5.1 Schema (Postgres, Drizzle)

Giữ tên bảng theo spec mục 4 (`scenarios`, `slots`, `bookings`, `payments`, `groups`, `staff`, `availability`, `shifts`, `payroll`, `duty_roster`, `conversations`, `messages`, `reviews`, `gm_reviews`, `automations`, `notifications_log`, `settings`, `site_settings`, `sheet_sync_log`, `export_log`) và thêm:

| Bảng mới | Vì sao |
|---|---|
| `outbox_events`, `inbound_events` | Mục 4.3, 4.4 |
| `content_revisions` | Nháp → đăng (BR-56/58): mỗi lần "Đăng thay đổi" là một revision có diff cũ → mới, ai đăng, hoàn tác được |
| `audit_log` | Mọi thay đổi do nhân viên/admin: bảng, id, cột, cũ, mới, ai, lúc nào, từ đâu (portal / bot / sheet) |
| `booking_access_tokens` | Link tra cứu/huỷ của khách không chỉ dựa vào mã BK-xxxx (mục 7.2) |
| `api_keys`, `webhook_endpoints`, `webhook_deliveries` | Mục 4.5 |
| `media` | Ảnh: đường dẫn gốc, các biến thể webp đã sinh, alt, dùng ở đâu |
| `scenario_locations` | Kịch bản nào chơi được ở cơ sở nào (spec 4.1 `scenarios.locations` M2M), nền của trang con cơ sở và bộ lọc theo cơ sở (mục 11 #7) |

Ràng buộc quan trọng đặt **trong DB**, không chỉ trong code:
- `bookings.phone` CHECK đúng 10 số VN sau chuẩn hoá (AC-01).
- Booking lưu lựa chọn add-on `npc_requested` và `costume_requested` theo cơ sở; chỉ hiện/cho chọn khi `locations.npc_available` / `locations.costume_available` bật. Lưu yêu cầu cùng booking và hiển thị lại trong recap/portal; chưa đặt giá trong app, cơ sở xác nhận chi phí.
- `slots.seats_held <= slots.seats_max` CHECK; giữ chỗ bằng `UPDATE slots SET seats_held = seats_held + $n WHERE id = $id AND seats_held + $n <= seats_max RETURNING *` trong transaction cùng `INSERT bookings`. Hai khách giành chỗ cuối → đúng một người được (AC-02), không cần khoá bảng.
- `notifications_log` UNIQUE `(automation_key, target_type, target_id, event_id, channel)` để lưu cả lần gửi kênh chính và fallback, chống gửi lặp cùng kênh.
- `shifts`: EXCLUDE constraint theo `staff` × khoảng giờ (`tstzrange`) để chặn hẳn ca chồng giờ (BR-55); cảnh báo "dưới 4 giờ" làm trong code.
- Tiền lưu `integer` đồng, không `float`. Giờ lưu `timestamptz`, hiển thị theo `Asia/Ho_Chi_Minh`.

Index: `slots(location_id, start_at)`, `bookings(code)`, `bookings(phone)`, `bookings(slot_id, status)`, `outbox_events(status, run_at)`, `outbox_events(status, lease_until)`, `conversations(assigned_to, status, last_message_at)`.

**Outbox delivery contract.** Claim rows in a short transaction with `FOR UPDATE SKIP LOCKED` and a lease; commit before calling any external provider. Finish or schedule retry in a new short transaction guarded by a claim token. Provider timeouts should be shorter than the lease. Delivery is **at-least-once**: the stable event ID is the idempotency key passed to handlers/providers. A crash after a provider accepts a message but before the event is marked done can cause a retry; providers that support idempotency must receive the same key. Expired leases are eligible for reclaim. Unknown event types become dead; transient failures retry with bounded backoff.

### 5.2 Hiệu năng web khách

Nguyên tắc: **khách lướt web tĩnh, chỉ bước giữ chỗ là động.**

| Trang | Cách render | Cache |
|---|---|---|
| `/`, `/kich-ban`, `/kich-ban/[slug]`, `/co-so`, `/co-so/[slug]`, `/tin-tuc/*`, `/ve-chung-toi`, `/nguoi-dan`, `/hoi-dap`, `/coc-va-huy`, `/chinh-sach-bao-mat` | Static (SSG), tạo lại khi admin bấm "Đăng thay đổi" qua `revalidateTag('content', { expire: 0 })` | OpenNext incremental cache (6.2); dữ liệu DB công khai dùng `unstable_cache` có tag `content`, TTL 24 giờ |
| Khối "nhóm đang gom" và "lịch sắp tới" trên trang chủ, chi tiết kịch bản, trang cơ sở | Dữ liệu lịch đọc động; khi bật cache cần TTL ngắn ≤60 giây. Luồng giữ chỗ luôn kiểm tra lại sức chứa trong transaction | Chưa cache các truy vấn lịch trong bản hiện tại |
| `/tra-cuu` | Form tĩnh nhập mã + SĐT, dẫn sang `/dat-cho/[code]` | CDN |
| `/dat-lich` (chọn ngày, số người, khung giờ) | Server component tải lịch 2 tuần của cơ sở (một truy vấn, ~vài KB); chọn khung là client, tính "phù hợp" bằng hàm thuần từ `modules/booking/domain` chạy ở cả server và client | Không cache HTML; dữ liệu slot cache 30 giây |
| Bấm "Giữ chỗ qua Messenger/Zalo" | Server Action: kiểm tra lại chỗ trong transaction, tạo booking, trả link m.me/zalo có mã | Không |
| `/dat-cho/[code]` | Động, cần token | Không |

Ngân sách: trang chủ ≤ 100 KB JavaScript nén (đo riêng với ảnh/font), LCP ≤ 2 giây trên 4G, CLS ≈ 0. Mốc đo hiện tại khoảng 141 KB JS nén; phải tối ưu xuống ≤100 KB trước khi bật Lighthouse CI gate, không nâng ngân sách để khớp baseline.

**Bảng URL web khách (chốt 29/11).** Lấy tiếng Việt không dấu, ưu tiên từ khoá khách tìm. Đường dẫn cũ của demo được redirect 301.

| Màn demo | URL | Ghi chú |
|---|---|---|
| home | `/` | |
| list | `/kich-ban` | Lọc theo thể loại, thời lượng, giá, số người, **cơ sở**. Redirect `/kham-pha` → `/kich-ban` |
| detail | `/kich-ban/[slug]` | Ghi rõ chơi được ở cơ sở nào |
| (mới) | `/co-so`, `/co-so/[slug]` | Trang con của từng cơ sở (mục 11 #7) |
| booking | `/dat-lich` | Cơ sở trong query `?co-so=hn-tran-dai-nghia`; từ trang cơ sở vào thì đã chọn sẵn |
| chat (kết quả giữ chỗ) | `/dat-cho/[code]?t=…` | Gộp với trang trạng thái chỗ khi tra cứu |
| lookup | `/tra-cuu` | |
| news, post | `/tin-tuc`, `/tin-tuc/[slug]` | |
| about | `/ve-chung-toi` | Giới thiệu chung, danh sách cơ sở dẫn sang `/co-so/[slug]` |
| gms | `/nguoi-dan` | |
| faq | `/hoi-dap` | |
| policy | `/coc-va-huy` | |
| (mới) | `/chinh-sach-bao-mat` | Cần cho Meta App Review và form đồng ý dữ liệu (7.2) |

**Trang con cơ sở `/co-so/[slug]`** gồm: địa chỉ, bản đồ, giờ mở cửa, NPC/trang phục có hay không; **kịch bản chơi được ở cơ sở này** (bảng `scenario_locations`); **lịch sắp tới**: khung còn chỗ và nhóm đang gom 2 tuần tới (khối động 60 giây); nút "Đặt lịch ở cơ sở này" → `/dat-lich?co-so=<slug>`. Kịch bản chỉ đặt được ở cơ sở có nó trong `scenario_locations`; hàm "phù hợp" của `modules/booking` lọc theo bảng này.

Ảnh: khi admin tải lên, server sinh sẵn 3 cỡ webp (480/960/1600) bằng `@cf-wasm/photon` hoặc Cloudflare Images (Workers không chạy `sharp`; chọn trong plan M6), mã hoá lại nên EXIF bị bỏ (mục 7.3), lưu Storage, ghi `media`. Trang dùng `next/image` với loader trỏ thẳng CDN, không resize lúc request. Illustration hiện tại (257 KB và 357 KB webp) cần ép lại xuống ≤ 120 KB mỗi ảnh cho mobile.

Font: bundle local Barlow Condensed, Be Vietnam Pro và JetBrains Mono qua Fontsource CSS với subset Vietnamese, `font-display: swap`; không phụ thuộc Google Fonts trong lúc build hoặc runtime.

### 5.3 Hiệu năng portal

- Màn "Cần xử lý", "Xuất ca", "Ca của tôi": server component tải lần đầu. Realtime chỉ dùng làm **tín hiệu "có thay đổi"**, không chở dữ liệu: trigger ghi vào bảng nhẹ `change_feed(location_id, entity, entity_id, at)`; client subscribe bảng này (RLS theo cơ sở) và khi có tin thì gọi lại Server Action để lấy dữ liệu đã **che cột theo vai** (GM chỉ thấy 4 số cuối SĐT). Lý do: Realtime Postgres Changes gửi nguyên hàng, RLS chỉ lọc hàng chứ không che cột. Nếu Realtime lỗi → fallback polling 15 giây. Không reload cả trang.
- Hành động (xác nhận cọc, gán DM, xuất ca) là Server Action, optimistic UI, trả về trạng thái mới + lý do nếu từ chối (ví dụ BR-55 chồng giờ).
- Lịch DM theo tuần: một truy vấn gom `availability` + `shifts` + `slots` của tuần, tính gợi ý trong `modules/scheduling/domain` (thuần, test được).

### 5.4 UI/UX: port demo thế nào

- **Token**: phần YAML đầu `DESIGN.md` → `ui/tokens.css` (CSS variables) + Tailwind theme đọc từ đó. Hai surface: `paper` (khách) và `ops` (portal), như demo.
- **CSS demo tái dùng**: `theatre.css`, `playbill.css`, `story-library.css`, `booking-flow.css`, `signature.css` chuyển thành CSS Modules theo component; giữ class name để so sánh ảnh chụp với demo.
- **Cấu trúc màn giữ nguyên** (26 view trong demo → route tương ứng). Câu chữ lấy nguyên từ demo, đặt trong `content` seed để admin sửa được.
- **Component primitives**: dùng Radix (qua shadcn/ui, copy vào `ui/`) cho dialog, combobox, popover, tabs trong portal để có focus trap, phím tắt, aria đúng mà không tự viết. Web khách giữ markup riêng của demo, không ép vào thư viện.
- **Sửa tại chỗ (BR-48…59)**: giữ trải nghiệm demo nhưng đổi cơ chế: mỗi đoạn chữ/ảnh sửa được là một **content block có id** (không khoá theo "nguyên văn gốc" như demo), lưu dạng **JSON có cấu trúc** (portable text: đoạn, đậm, nghiêng, link), **không phải HTML thô**. Render ra HTML ở server qua renderer có whitelist. Nháp lưu DB (không localStorage), đăng = tạo `content_revisions` + revalidate. Diff cũ → mới hiện như demo.
- **Form**: zod schema dùng chung client/server (`contracts/`); lỗi hiện tại chỗ; SĐT chuẩn hoá (bỏ khoảng trắng, +84 → 0).
- **Meta chia sẻ (BR-59)**: `generateMetadata` từng route đọc `content`; OG image từ cover; schema.org `Event` cho slot mở.
- **Accessibility** theo PRODUCT.md: tương phản ≥ 4,5:1, chạm ≥ 44px, không truyền trạng thái chỉ bằng màu, `prefers-reduced-motion`. Kiểm bằng axe trong e2e.

---

## 6. Hosting và vận hành

### 6.1 Thành phần và chi phí

Hosting đã chốt là **H-1**; xem bảng hiện hành ở mục 6.6. Mọi kế hoạch chi phí cũ dựa trên Vercel/Supabase Pro trong bản P-C này đã thay thế, không dùng làm ngân sách đăng ký. Trước khi ra mắt, xác minh lại giá Cloudflare Workers, Supabase và tên miền theo thời điểm mua.

### 6.2 Vùng và độ trễ (viết lại 29/11 cho H-1)

- Supabase project ở **Singapore (ap-southeast-1)**. Worker chạy ở PoP Cloudflare gần khách (Hà Nội, TP.HCM) và nối DB qua **Hyperdrive** tới transaction pooler Singapore. Mỗi truy vấn vẫn tốn một vòng VN ↔ Singapore, nên: trang tĩnh không chạm DB (phục vụ từ cache), trang động gom truy vấn thành ít lượt nhất. Nếu đo thấy route động chậm, thử **Smart Placement** của Workers (chạy Worker gần DB) trong Đợt 0 và ghi kết quả.
- Mọi request đi qua Cloudflare (Workers Custom Domain luôn ở chế độ proxy). IP khách đọc từ header **`CF-Connecting-IP`**, dùng cho rate limit (7.3).
- Cache HTML do **OpenNext** quản lý: incremental cache trên R2, tag cache trên D1 hoặc Durable Object, hàng đợi revalidate trên Durable Object (cấu hình trong `open-next.config.ts`, binding trong `wrangler.jsonc`). `revalidateTag('content', { expire: 0 })` khi "Đăng thay đổi" hết hạn dữ liệu ngay; không phục vụ stale response. **Không** thêm Cache Rule cache HTML của Cloudflare, vì khi đó có hai tầng cache và tầng thứ hai không biết khi nào nội dung đổi.
- Ảnh phục vụ qua Supabase Storage CDN (đã có cache toàn cầu) hoặc đưa R2 sau nếu băng thông lớn.
- (Đường lui H-3: Vercel function `sin1` cùng vùng với DB, Cloudflare chỉ làm DNS.)

### 6.3 Môi trường

| Môi trường | Ứng dụng | DB | Dùng để |
|---|---|---|---|
| `local` | `next dev` trên máy Nova | Supabase project **dev** (org Free) | Phát triển hằng ngày; không cần Docker (F-8) |
| `preview` | Cloudflare Workers preview version từ PR | Supabase project **dev/staging** theo tài khoản sẵn có, seed dữ liệu mẫu | Nova bấm thử; CI chạy kiểm tra nếu secrets được cấp |
| `production` | Cloudflare Worker production, nhánh `main` | Supabase project **prod** ở Singapore | Thật |

Biến môi trường chỉ đặt trong Workers/Supabase secrets hoặc `.env.local` trên máy dev, không bao giờ commit. `.env.example` liệt kê tên biến. Khoá service-role của Supabase **chỉ** ở server; client dùng anon key + RLS.

### 6.4 Quy trình phát hành

1. Nhánh feature → PR → GitHub Actions: typecheck, lint, unit/integration tests, build; Lighthouse gate chỉ bật sau khi bundle đạt ngân sách; PR có Workers preview version.
2. Migration DB: `drizzle-kit generate` tạo file SQL để review; CI migrate dev/staging ở PR và prod khi merge `main`, trước khi deploy Worker. `MIGRATION_DATABASE_URL` là bắt buộc và dùng session pooler. Migration theo expand → migrate → contract.
3. Rollback ứng dụng qua Cloudflare Worker deployment versions; DB rollback bằng migration tiến tương thích hoặc khôi phục backup.
4. Backup ngoài Supabase: GitHub Actions hằng đêm `pg_dump` → Cloudflare R2 (giữ 30 ngày), mỗi quý thử khôi phục vào project staging một lần và ghi lại.

### 6.5 Giám sát và tính di động

- Sentry (lỗi server + client), BetterStack Free ping `/api/health` mỗi 3 phút → Telegram nhóm admin khi down.
- Dashboard admin có màn "Hệ thống": hàng đợi outbox (chờ/lỗi/dead), tin nhắn 24h qua theo kênh, lỗi Sheet (BR-42), lần backup gần nhất.
- Tính di động: Postgres chuẩn (không dùng extension riêng Supabase trong schema), Storage qua S3 API, auth cô lập trong `modules/identity` sau một interface `AuthProvider`. Đổi sang P-D hoặc VPS sau này là thay 3 adapter.

---

### 6.6 Các mức hosting rẻ hơn (bổ sung 16/11 theo câu hỏi của Nova)

Nova hỏi có combo miễn phí hoàn toàn không. Có, nhưng mỗi mức rẻ hơn đổi lấy một thứ. Cùng một codebase, chỉ khác lớp deploy.

| Mức | Thành phần | Cố định/tháng | Đổi lấy gì |
|---|---|---|---|
| **H-0 · 0đ** | Cloudflare Pages (Next **static export**) + Supabase Free (Postgres, Auth, Storage, Edge Functions, pg_cron, Realtime) + GitHub Actions Free (backup `pg_dump` hằng đêm lên R2 Free, ping giữ project thức, rebuild khi đăng nội dung) | 0 (chỉ tên miền) | Không có Server Actions: logic giữ chỗ, webhook, cron chuyển sang **Supabase Edge Functions** (Deno). `modules/` thuần TS dùng lại được, phần `app/` và `db/` wiring viết khác. "Đăng thay đổi" = rebuild 1–2 phút thay vì tức thì. Không backup sẵn (tự làm). Chỉ 2 project Free/org nên bỏ staging. DB 500 MB (đủ nhiều năm booking). |
| **H-1 · ~130k** | Cloudflare Workers Paid 5 $ (Next.js qua OpenNext, Cron Triggers sẵn, chạy ở PoP VN) + Supabase Free + backup tự làm như H-0 | ~130k | Giữ nguyên kiến trúc mục 4–5. Workers **Free** không dùng được: giới hạn bundle 3 MiB và 10 ms CPU mỗi request, Next.js vượt cả hai. OpenNext cho Workers còn trẻ, một số tính năng Next có giới hạn; nếu gặp lỗi khó, đổi sang Vercel chỉ là đổi cấu hình deploy. Không backup sẵn, không staging. |
| **H-2 · ~780k** | H-1 + Supabase Pro | ~780k | Có backup ngày 7 bản, không lo ngủ, có staging. |
| **H-3 · ~1,23tr** | Vercel Pro + Supabase Pro (mục 6.1) | ~1,23tr | Ít rủi ro vận hành nhất, Next.js chạy đúng như tài liệu. |
| VPS miễn phí | Oracle Cloud Always Free (4 vCPU ARM, 24 GB RAM, Singapore) tự host toàn bộ | 0 | Là phương án P-B: tự vá OS, backup, SSL, giám sát. Đăng ký cần thẻ tín dụng, máy ARM thường "hết chỗ". Không khuyến nghị cho một người không chuyên vận hành. |

**Nova chốt H-1 ngày 16/11/2026.** Workers Cron gọi `/api/cron/tick` qua **service binding nội bộ**, không public `APP_URL`; kết nối Postgres qua **Hyperdrive** tới Supabase transaction pooler. `postgres.js` dùng `prepare:true` trên Workers/Hyperdrive và tạo client mới theo invocation; local pooler dùng `prepare:false`. Tắt Hyperdrive query cache ban đầu để không phục vụ dữ liệu RLS cũ; vẫn giữ pooling. Workers **không chạy được `sharp`** nên xử lý ảnh (7.3) dùng `@cf-wasm/photon` (WASM, resize + webp) hoặc Cloudflare Images (5.000 biến đổi/tháng miễn phí), quyết định trong plan module content; môi trường: `local` và `preview` dùng Supabase project **dev**, `production` dùng project **prod**, cả hai trong một org Free (chưa có staging riêng cho tới H-2); log server dùng Workers Logs (có trong Paid), Sentry chỉ phía client ở đợt 0; backup: GitHub Actions `pg_dump` hằng đêm lên R2 Free. Vercel Pro + Supabase Pro (H-3) vẫn là đường lui nếu OpenNext gây lỗi không giải được: đổi cấu hình deploy, không đổi code.

**Khuyến nghị khi ngân sách là ưu tiên: ra mắt với H-1, lên H-2 khi có doanh thu đều** (backup chính thức đáng 520k/tháng khi mỗi tuần có hàng trăm booking). H-0 chỉ chọn nếu 0đ là điều kiện cứng, vì nó đổi cách viết lớp server và làm chậm việc đăng nội dung.

**Tách cơ sở bằng subdomain?** Làm được, rẻ: wildcard DNS `*.kichbansat.vn` + `proxy.ts` đọc `Host` → đặt cơ sở mặc định. Nhưng **không khuyến nghị cho web khách** ở giai đoạn này: SEO bị chia nhỏ (mỗi subdomain là một "site" với Google), nội dung kịch bản trùng nhau giữa các subdomain, link quảng cáo FB/TikTok phải tách theo cơ sở, và demo đã chốt trải nghiệm một site với bộ chọn thành phố. Cách tách đúng nằm ở **dữ liệu**: mọi bảng vận hành có `location_id`, RLS lọc theo cơ sở, nhân viên chỉ thấy cơ sở của mình; URL chia sẻ mang cơ sở trong đường dẫn (`/dat-lich?co-so=hn-tran-dai-nghia`). Subdomain hợp lý cho `portal.kichbansat.vn` (tách cookie và CSP khỏi web khách) hoặc khi một cơ sở thành pháp nhân riêng (franchise, ngoài phạm vi). Thêm subdomain sau là một luật routing, không phải viết lại.

## 7. Bảo mật

### 7.1 Đăng nhập và phân quyền nhân sự

- Supabase Auth, email + mật khẩu; admin tạo tài khoản từ portal (service role, server-side), gửi link đặt mật khẩu lần đầu qua email hoặc Telegram. Không có đăng ký tự do.
- Phiên: cookie Secure, SameSite=Lax theo mặc định của `@supabase/ssr` (cookie **không** httpOnly vì browser client cần đọc để nối Realtime; bù bằng CSP chặt trên portal và access token ngắn 1 giờ, refresh token xoay). Phiên hết hạn 7 ngày không dùng. Admin bật MFA (TOTP) tuỳ chọn, khuyến nghị bắt buộc cho role admin.
- Vai trò: `admin`, `page_duty` (Trực page), `gm` (Người dẫn); một người có thể có nhiều vai trò, theo cơ sở. Quyền kiểm tra ở **hai lớp**: (1) `authorize(user, action, resource)` trong mỗi Server Action/route handler, tập trung ở `modules/identity`; (2) **RLS** trên Postgres cho mọi bảng, để một lỗi quên kiểm tra ở lớp 1 không làm lộ dữ liệu.
- RLS với Drizzle: Drizzle nối Postgres bằng một role cố định nên RLS không tự áp dụng. `db/` cung cấp `withUser(session, fn)`: mở transaction qua pooler (transaction mode), `SET LOCAL ROLE authenticated` + `select set_config('request.jwt.claims', …, true)`, rồi chạy `fn(tx)`. Mọi truy vấn trong `modules/*/repo` theo người dùng đều đi qua `withUser`; cron, webhook, tạo tài khoản dùng `withService()` (role service, không RLS) và được liệt kê rõ trong code review.
- Khoá đăng nhập: Supabase chỉ rate-limit theo IP, không khoá theo tài khoản. `modules/identity` tự đếm trong bảng `login_attempts`: 10 lần sai trong 15 phút → khoá 15 phút, báo admin; mọi lần đăng nhập ghi `audit_log`.

### 7.2 Khách và dữ liệu cá nhân

- Khách không có tài khoản. Link tra cứu/huỷ: `/dat-cho/BK-0191?t=<token 128-bit>`; mã BK không đủ bí mật (đếm được). Token lưu hash, tạo lúc giữ chỗ, đi kèm trong tin nhắn. Vào bằng mã mà không có token → yêu cầu nhập đúng SĐT, rate limit 5 lần/15 phút/IP.
- SĐT: chuẩn hoá và validate ở DB; **không bao giờ** đưa vào URL, query string hay log. Log ghi `bookings.id`, không ghi SĐT. Trong portal, SĐT hiện đầy đủ chỉ cho `admin` và `page_duty`; `gm` thấy 4 số cuối (đủ để nhận khách).
- Đồng ý: form giữ chỗ ghi rõ dùng SĐT để nhắn lịch và cọc, link tới trang chính sách; lưu `consent_at`, `consent_text_version`. Có hành động admin "Xoá dữ liệu khách theo SĐT" (ẩn danh hoá booking cũ, giữ số liệu tổng) để đáp ứng yêu cầu xoá. Lưu trữ: booking đã kết thúc > 24 tháng tự ẩn danh hoá (cron tháng).
- Export CSV (BR-46) ghi `export_log` ai xuất, bảng nào, bao nhiêu dòng; chỉ admin.

### 7.3 Bề mặt tấn công và cách chặn

| Bề mặt | Cách chặn |
|---|---|
| Nội dung admin sửa tại chỗ (XSS) | Lưu JSON có cấu trúc, render server với whitelist; không có đường nào từ input admin thành HTML thô. Đây là lớp phòng thủ chính. |
| CSP | Portal và admin là trang động → CSP nonce theo request với `'strict-dynamic'` qua proxy/middleware của Next. Web khách là trang tĩnh nên không dùng nonce (nonce ép trang thành động); dùng `script-src 'self'` + hash cho các inline script hydration Next tự sinh (Next hỗ trợ xuất hash) và `object-src 'none'`, `base-uri 'self'`. Nếu hash tỏ ra khó duy trì, chấp nhận CSP web khách không chặn inline và dựa vào lớp trên. |
| Upload ảnh | **Không upload qua app** (giữ request nhỏ). Trình duyệt xin signed upload URL từ Server Action → tải thẳng bản gốc vào bucket private `media-uploads` (tối đa 10 MB, chỉ JPG/PNG/WebP) → Server Action gọi Worker xử lý ảnh riêng. Worker kiểm magic bytes và đọc kích thước header **trước khi giải mã** (tối đa 16 MP), chỉ xử lý một ảnh mỗi isolate để ở trong giới hạn bộ nhớ Workers 128 MB, **mã hoá lại** bằng Photon WASM (bỏ EXIF, không phục vụ file gốc), sinh 3 cỡ WebP vào bucket public `public-media`; app đánh dấu ảnh `ready` rồi mới xoá bản gốc riêng để việc xoá có thể thử lại khi Storage lỗi. Bảng `media` ghi trạng thái `uploading → uploaded → ready`. Vì Next 16/Turbopack không build được entry `.wasm` của Photon ổn định, không import Photon vào bundle Next. |
| Webhook giả | Meta: `X-Hub-Signature-256` HMAC với app secret; Telegram: `secret_token` trong header; Zalo: chữ ký theo tài liệu OA; Sheets: shared secret + timestamp ≤ 5 phút. Sai → 401, không ghi gì. |
| Lệnh `/xn` giả danh | Ánh xạ `telegram_user_id` ↔ `staff` lúc liên kết (BR-35); chỉ `page_duty`/`admin`; mọi lệnh ghi `audit_log` kèm chat id; số tiền parse chặt (`150k`, `150000`), từ chối giá trị lạ. |
| Spam giữ chỗ | Rate limit trong app bằng Upstash Redis hoặc binding Rate Limiting của Workers (10 lần/phút/IP, 3 lần/giờ/SĐT), đọc IP từ `CF-Connecting-IP` (6.2); Turnstile (CAPTCHA ẩn, miễn phí, không cần proxy Cloudflare) khi vượt ngưỡng; chặn SĐT có > 3 chỗ đang giữ chưa cọc. |
| CSRF | Server Actions kiểm tra Origin sẵn; route handler nhận POST ngoài chỉ qua webhook có chữ ký. |
| Header | HSTS, `X-Content-Type-Options`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` tắt camera/mic/geo. |
| Phụ thuộc | Renovate tự mở PR cập nhật; `pnpm audit` trong CI fail nếu lỗ hổng high. Lockfile commit. |
| Bí mật | Không có khoá nào trong client bundle (CI grep pattern `sk_`, `service_role`); xoay app secret Meta/Telegram mỗi 6 tháng. |
| Supabase Storage | Bucket `public-media` chỉ đọc công khai; bucket `private` (CSV export, ảnh chuyển khoản nếu sau này lưu) chỉ qua signed URL 10 phút. |

### 7.4 Pháp lý cần Nova kiểm tra (không phải tư vấn pháp luật)

- Luật Bảo vệ dữ liệu cá nhân 2025 và NĐ 13/2023: nội dung đồng ý, chính sách bảo mật trên web, hồ sơ đánh giá tác động nếu thuộc diện.
- Thông báo website TMĐT với Bộ Công Thương (online.gov.vn) cho web có đặt chỗ + cọc.
- Hợp đồng/điều khoản eSMS brandname, Zalo OA xác thực cần giấy phép kinh doanh.

---

## 8. Các phần đã chốt theo hướng nào

| Việc | Chốt |
|---|---|
| Ngôn ngữ, framework | TypeScript, **Next.js bản stable mới nhất lúc bắt đầu đợt 0 (hiện là 16)**, App Router, React 19, Server Components + Server Actions. OpenNext Cloudflare 1.20.20 chưa hỗ trợ Cache Components đầy đủ; hiện dùng `unstable_cache` cho truy vấn DB công khai, TTL 24 giờ và tag `content`. Bật lại `cacheComponents`/`use cache` sau khi kiểm chứng upstream trên Worker thật; không pin bản 15 |
| ORM / migration | Drizzle (SQL rõ ràng, migration là file SQL đọc được) |
| Validation | zod, schema chung client/server trong `contracts/` |
| Style | CSS variables từ DESIGN.md + Tailwind cho layout tiện ích + CSS Modules cho phần đặc thù port từ demo |
| Primitives portal | Radix qua shadcn/ui, copy vào repo |
| Test | Vitest (domain), Vitest + DB staging (integration), Playwright (e2e 2 luồng chính + axe) |
| Package manager | pnpm (đã có trên máy) |
| Realtime | Supabase Realtime, fallback polling |
| Cron | Workers Cron Triggers gọi `/api/cron/tick` qua service binding nội bộ; outbox claim/delivery/retry dùng contract ở 5.1; lịch production được smoke-test sau deploy |
| Deploy | Cloudflare Workers Paid qua `@opennextjs/cloudflare` + `wrangler`; GitHub Actions chạy migration rồi `wrangler deploy`; PR → `wrangler versions upload` cho URL preview |
| Bot nội bộ | Telegram (F-2). Messenger chỉ 1-1 với khách |
| Nội dung sửa tại chỗ | Block có id, JSON có cấu trúc, nháp trong DB, revision, revalidate khi đăng |
| Nhật ký | `audit_log` chung, ghi từ service layer, không từ trigger DB (để biết "từ đâu": portal / bot / sheet / cron) |
| Múi giờ | Lưu UTC, hiển thị `Asia/Ho_Chi_Minh`; mọi "T−24h" tính từ `start_at` UTC |
| Messenger reminder | Không dùng `CONFIRMED_EVENT_UPDATE`: Meta ngừng chấp nhận tag này từ 27/04/2026; dùng SMS CSKH đến khi có kênh khác được duyệt và cấu hình |
| Giữ chỗ qua Zalo (đợt 1) | Deep link `zalo.me/<số Zalo của quán>` như demo, chưa có OA nên **không có webhook**: booking giữ trạng thái "chờ khách nhắn" cho tới khi nhân viên bấm "Đã nhắn" trong Cần xử lý. Khách đi kênh Zalo chỉ nhận tự động qua SMS (ước ~4–6 tin/khách ≈ 3.000–5.000đ/khách, tính vào "theo dùng"). Adapter Zalo chỉ viết khi có OA |
| Link "nhóm chat của ca" | Vì Page không tạo được nhóm (F-2), nhân viên tạo nhóm tay rồi dán link vào slot trong Cần xử lý (trường `slots.group_chat_url`). Màn kết quả giữ chỗ **không hứa link ngay** mà ghi "Quán sẽ nhắn bạn link nhóm"; khi link được dán, outbox gửi 1-1 (Messenger hoặc SMS) tới mọi khách của slot. Mẫu tin "giữ chỗ xong" và "xin cọc" đổi theo |
| Mã đặt chỗ | `BK26-0191`: tiền tố năm + số tăng dần theo năm |

---

## 9. Lộ trình build (theo đợt của spec)

**Đợt 0 · Nền (1–2 tuần).** Repo, lint ranh giới, CI, 3 môi trường, schema + migration đầu, seed từ dữ liệu demo, auth nhân sự, `ui/tokens`, khung layout khách và portal, `/api/health`, Sentry. Kết quả: deploy được một trang chủ tĩnh thật và đăng nhập portal.

**Đợt 1 · Web khách + giữ chỗ + cọc + xuất ca (spec đợt 1).** Thứ tự: `content` (đọc) → web khách tĩnh → `booking` domain + test AC-01/02 → `/dat-lich` → `deposit` + Telegram `/xn` → `sessions` 5 điều kiện + "Cần xử lý" + "Xuất ca" → `notifications` outbox + Messenger 1-1 + SMS → `content` sửa tại chỗ + đăng → Sheets đồng bộ. Mỗi mục là một PR có Preview để Nova bấm thử.

**Đợt 2 · Portal nhân viên đầy đủ.** `scheduling` (lịch rảnh, gợi ý, lịch DM), `inbox` Meta, `payroll`, `reviews`, bot lệnh còn lại.

**Đợt 3 · Bot khách và ghép nhóm tự động.** Trên nền `notifications` và `booking` đã có; thêm adapter Zalo ZNS khi OA được duyệt.

Việc nộp Meta App Review (quyền `pages_messaging`) mất 1–3 tuần, cần bắt đầu **ngay đợt 0** với video demo từ Preview.

---

## 10. Để lại cho người build

- Tên biến, tên bảng chi tiết ngoài danh sách trên; thứ tự cột; cách chia component trong mỗi màn.
- Chọn thư viện lịch tuần kéo thả cho Lịch DM (hoặc tự viết nếu thư viện nặng).
- Chi tiết mẫu tin, câu chữ: lấy từ demo và seed, admin sửa sau.
- Bảng `tasks`/`reminders` suy ra từ `automations`; `locations`/`rooms` cho N cơ sở với một Page mặc định; hoàn cọc là `payments` âm; nháp nội dung dùng chung có kiểm tra revision khi hai admin cùng sửa.
- Ngưỡng cụ thể rate limit, kích thước cache, có thể chỉnh khi đo thật.

---

## 11. Câu hỏi đã chốt (16/11/2026)

Nova chốt "theo đề xuất mặc định" cho cả sáu mục. Kết quả:

| # | Quyết định |
|---|---|
| 1 | Admin đặt mẫu lịch tuần theo cơ sở (phòng × giờ bắt đầu); hệ thống sinh slot trước 4 tuần; slot là khung trống, kịch bản do booking đầu tiên đề xuất, admin chốt; không gate theo GM rảnh lúc giữ chỗ. Thêm màn admin "Lịch mở bán". |
| 2 | Đợt 1 sửa tại chỗ phần nội dung (kịch bản, bài tin, trang tĩnh, thông tin quán, meta, alt, thêm/ẩn kịch bản, thêm/gỡ bài). Nhãn giao diện sang đợt 2. |
| 3 | Bỏ Directus. Một app Next.js + Supabase; hosting H-1 (mục 6.6). |
| 4 | Nhóm nội bộ và bot nhân viên dùng Telegram. |
| 5 | Tên miền: mặc định `.vn` (không ảnh hưởng code; đổi được lúc đăng ký). |
| 6 | Nhân viên đăng nhập bằng email thật khi có; ai không có thì admin tạo alias nội bộ `ten@staff.kichbansat.vn` và đặt lại mật khẩu qua portal admin thay vì qua email. |
| 7 | (29/11, spec Q-4) **Một Facebook Page chung** cho mọi cơ sở. Cơ sở quản lý như **trang con** trên cùng một site: `/co-so/[slug]` cho khách (kịch bản chơi được ở đó, lịch sắp tới, đặt chỗ tại cơ sở, 5.2); trong portal mọi màn vận hành lọc theo cơ sở (`location_id`, RLS). Hệ quả: tin Messenger vào không suy ra cơ sở từ `page_id` (BR-21) mà từ booking (`m.me` ref mang mã chỗ) hoặc nhân viên gán tay; một Meta App, một webhook. |

Câu hỏi gốc giữ lại bên dưới để đối chiếu.

1. **Khung giờ (slot) sinh ra từ đâu?** Spec và demo chưa nói ai tạo slot cuối tuần. Đề xuất của tôi: admin đặt **mẫu lịch tuần** cho từng cơ sở (phòng × giờ bắt đầu, ví dụ T6–CN 14:00 và 19:30), hệ thống sinh slot trước 4 tuần; slot là **khung trống**, kịch bản do booking đầu tiên đề xuất và admin "chốt kịch bản" (đúng điều kiện 3 của BR-13b); **không** gate theo GM rảnh lúc giữ chỗ (như demo; GM là điều kiện 4 khi xuất ca). Nếu Nova muốn admin tạo slot tay từng tuần, hoặc gắn sẵn kịch bản cho slot, hoặc chỉ hiện khung có GM rảnh (BR-01 nguyên bản), nói rõ: mỗi lựa chọn đổi schema `slots`, hàm "phù hợp" và thêm/bớt một màn admin "Lịch mở bán".
2. **Phạm vi sửa tại chỗ ở đợt 1.** Demo cho sửa gần như mọi chữ trên web khách (cả nhãn nút, bước form, màn chọn thành phố). Đề xuất: đợt 1 sửa tại chỗ **nội dung** (kịch bản, bài tin, trang tĩnh, thông tin quán, meta chia sẻ, alt ảnh, thêm/ẩn kịch bản, thêm/gỡ bài) với nháp → đăng → diff như demo; **nhãn giao diện** (nút, bước form, chip) để đợt 2 vì cần registry block-id cho toàn bộ UI, khối lượng ngang luồng đặt chỗ. Nếu Nova cần đủ như demo ngay đợt 1, lộ trình mục 9 dài thêm khoảng 2–3 tuần.
3. **Bỏ Directus, gom về một app Next.js + Supabase (P-C)?** Đây là thay đổi so với spec mục 2 "đã chốt". Nếu Nova vẫn muốn Directus vì một lý do chưa nêu (ví dụ đã quen dùng, hoặc muốn người khác không biết code vẫn vào sửa bảng), nói rõ để tài liệu này điều chỉnh.
4. **Nhóm nội bộ chuyển hẳn sang Telegram** (F-2)? Nhân viên có sẵn sàng cài Telegram không?
5. **Tên miền**: `.vn` (uy tín hơn với khách VN, cần CCCD, ~700k/năm) hay `.com`?
6. **Email cho nhân viên đăng nhập**: mỗi nhân viên có email thật không, hay cần đăng nhập bằng username như demo? (Supabase Auth cần email; có thể dùng `username@kichbansat.local` nội bộ nhưng mất khả năng gửi link đặt lại mật khẩu.)

Hai điểm tôi đã tự chốt sau khi người build độc lập đọc tài liệu, Nova phản đối thì sửa: cách xử lý "Giữ chỗ qua Zalo" khi chưa có OA, và cách đưa link nhóm chat của ca tới khách (cả hai ở mục 8).
