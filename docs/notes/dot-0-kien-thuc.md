# Kiến thức Đợt 0 · X Kịch Bản Sát

Cập nhật: 29/11/2026. Tài liệu này gom mọi thứ đã học và quyết định khi làm Đợt 0 (Task 1–10), để người sau (hoặc phiên Claude sau) đọc một chỗ là làm tiếp được. Chi tiết từng quyết định kèm lý do và cái giá nếu sai nằm ở [`dot-0-so-quyet-dinh.md`](dot-0-so-quyet-dinh.md).

Tài liệu gốc vẫn là nguồn sự thật: spec nghiệp vụ `spec-v0.1.md`, thiết kế kỹ thuật `docs/superpowers/specs/2026-11-16-kien-truc-ky-thuat-design.md`, plan `docs/superpowers/plans/2026-11-16-dot-0-nen-tang.md`, lộ trình `docs/superpowers/plans/2026-11-29-lo-trinh-hoan-thien-website.md`. Chỗ nào tài liệu này khác các file đó, đã ghi rõ quyết định ở sổ.

---

## 1. Trạng thái

| Việc | Trạng thái |
|---|---|
| M0 (vá plan, dọn tài liệu, repo GitHub) | Xong |
| Đợt 0 Task 1–10 | Xong, nhánh `dot-0-nen-tang`, PR [#1](https://github.com/Goosegoeshonkhonk/kichbantsat_web/pull/1) (Auto-fix bật) |
| Task 11 local core (leased outbox, protected routes, cache invalidation contract) | Đang làm; migration 0004 được thêm, integration cần Supabase network |
| Task 11 Workers/OpenNext + Task 12–15 (CI, deploy, backup, header bảo mật) | Chờ tài khoản Cloudflare (Task 0) |
| Kiểm tra | 148 test unit + tích hợp, 8 test e2e, lint (gồm luật ranh giới), typecheck: xanh |
| Review độc lập | 2 lượt (Task 1–2, Task 3–10), mọi lỗi "Important" đã sửa có test đỏ trước |

Đã có thật: database dev 13 bảng có RLS, seed 6 kịch bản + 5 cơ sở, trang chủ lấy dữ liệu từ DB, trang chính sách bảo mật (bản nháp), trang 404 tiếng Việt, đăng nhập portal (khoá tài khoản, chặn nhân viên bị khoá), `/api/health`.

---

## 2. Bản đồ code

| Thư mục / file | Vai trò |
|---|---|
| `app/(khach)/` | Web khách: `page.tsx` (trang chủ), `home-data.ts` (bản cache `'use cache'` + `cacheTag('content')`), `chinh-sach-bao-mat/`, `layout.tsx` (khung tối + header/footer) |
| `app/(portal)/(auth)/nhan-vien/dang-nhap/` | Trang đăng nhập, `actions.ts` (Server Action `login`, `logout`), `LoginForm.tsx` |
| `app/(portal)/(staff)/` | Portal: `layout.tsx` (khung + badge), `nhan-vien/`, `admin/`. Mỗi page tự gọi `requireRole` |
| `app/api/health/route.ts` | Health check (503 khi DB lỗi) |
| `app/not-found.tsx` | 404 tiếng Việt |
| `modules/content/` | Đọc kịch bản, cài đặt quán; `selectHome` (hàm thuần lọc kịch bản đã đăng) |
| `modules/identity/` | `domain/` (authorize, lockout, routes: thuần), `repo/` (staff, login-attempts), `service/` (session, login) |
| `modules/system/` | Heartbeat |
| `lib/supabase/` | Adapter duy nhất chạm `@supabase/ssr`: `server.ts`, `browser.ts`, `proxy.ts`, `env.ts` |
| `lib/auth/require-role.ts` | Cổng phân quyền phía server (React `cache()`) |
| `proxy.ts` | Next 16 proxy: làm mới phiên, đẩy người chưa đăng nhập về trang đăng nhập (chỉ `/nhan-vien`, `/admin`) |
| `db/schema/` | Drizzle schema 13 bảng; `db/client.ts` (`withService`, `withUser`, `getDb`) |
| `db/migrations/` | 0000 init (bật RLS), 0001 RLS + helper, 0002 tách policy khách/nhân viên, 0003 cấp quyền theo cột |
| `db/seed/` | `data.ts` (dữ liệu prototype), `seed.ts` (`seedDev`, `assertSeedAllowed`), `run.ts` |
| `db/scripts/bootstrap-admin.ts` | Tạo admin đầu tiên |
| `contracts/` | Kiểu và zod dùng chung: `content.ts`, `auth.ts`, `phone.ts` |
| `ui/` | Token (`tokens.css`), surface (`surfaces.css`), Header, Footer, ScriptCard, CSS modules |
| `tests/unit`, `tests/integration`, `tests/e2e`, `tests/fixtures/boundaries` | Vitest (unit, tích hợp chạy trên DB dev), Playwright, fixture cho luật ranh giới |
| `prototype/` | Prototype cũ (demo-v2, bản một file, flow, review thiết kế). Không sửa |

---

## 3. Chạy dự án

### Lần đầu

1. Node 20+, pnpm (máy dùng pnpm 12). `pnpm install`.
2. Chép `.env.example` thành `.env.local` và điền (xem bảng dưới). `.env.local` không bao giờ được commit (repo public).
3. `pnpm drizzle-kit migrate` (dùng `MIGRATION_DATABASE_URL`).
4. `pnpm db:seed` (chỉ chạy khi `APP_ENV=development`).
5. Admin của bạn: `pnpm bootstrap-admin --email ten@vidu.vn --name "Tên"` (viết thẳng giá trị, không có dấu `< >`). Mật khẩu in ra một lần, lưu ngay.
6. `pnpm dev` → `http://localhost:3000`, portal ở `/nhan-vien/dang-nhap`.

### Biến môi trường (`.env.local`)

| Biến | Lấy ở đâu | Dùng cho |
|---|---|---|
| `DATABASE_URL` | Supabase → Connect → **Transaction pooler** (port 6543) | App lúc chạy, test tích hợp |
| `MIGRATION_DATABASE_URL` | Supabase → Connect → **Session pooler** (port 5432) | `drizzle-kit migrate` |
| `NEXT_PUBLIC_SUPABASE_URL` | Project Settings → Data API | Supabase client |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | API Keys → **Publishable key** (`sb_publishable_…`) | Supabase client (công khai được, RLS bảo vệ dữ liệu) |
| `SUPABASE_SERVICE_ROLE_KEY` | API Keys → **Secret key** (`sb_secret_…`) | `bootstrap-admin`, test tích hợp. Chỉ ở server, không gửi qua chat |
| `CRON_SECRET` | `openssl rand -hex 32` | `/api/cron/tick`, `/api/revalidate` (Task 11) |
| `APP_ENV` | `development` cho dev, `production` cho prod | `pnpm db:seed` từ chối nếu khác `development` |
| `E2E_ADMIN_EMAIL`, `E2E_ADMIN_PASSWORD` | Admin thử tạo bằng `bootstrap-admin` | Test e2e đăng nhập |

Mật khẩu database chỉ nên gồm chữ và số: ký tự `@ # / :` làm hỏng chuỗi kết nối.

### Lệnh

| Lệnh | Làm gì |
|---|---|
| `pnpm dev` / `pnpm build` / `pnpm start` | Chạy dev, build production, chạy production. Build **cần `DATABASE_URL`** vì trang chủ được prerender từ DB |
| `pnpm lint` | ESLint, gồm luật ranh giới module |
| `pnpm typecheck` | `next typegen && tsc --noEmit` (Next 16 sinh kiểu `LayoutProps`, `PageProps`) |
| `pnpm test` | Vitest: unit + tích hợp (tích hợp tự bỏ qua nếu thiếu `DATABASE_URL`) |
| `pnpm exec playwright test` | E2E: tự `pnpm build && pnpm start` rồi chạy Chromium. Lần đầu cần `pnpm exec playwright install chromium` |
| `pnpm drizzle-kit generate` | Sinh migration từ schema. `--custom --name <tên>` cho migration SQL viết tay |
| `pnpm drizzle-kit migrate` | Áp migration |
| `pnpm db:seed` | Chèn dữ liệu prototype còn thiếu (không bao giờ ghi đè) |
| `pnpm bootstrap-admin --email … --name …` | Tạo hoặc nối admin, chạy lại không đổi mật khẩu |
| `pnpm demo:apply` / `pnpm demo:remove` | Tạo / xoá dữ liệu demo trên DB dev (chỉ khi `APP_ENV=development`) |

### Bản demo local (12/12)

- `pnpm demo:apply` tạo 3 cơ sở (`demo-hn-nguyen-chi-thanh`, `demo-hn-tran-dai-nghia`, `demo-hcm-nguyen-hue`), mỗi cơ sở 2 phòng, 12 mẫu lịch tuần, lịch 28 ngày, 3 bài tin `demo-…` và 3 yêu cầu giữ chỗ mẫu cho màn Cần xử lý. `pnpm demo:remove` xoá đúng những dòng treo dưới tiền tố `demo-` (kể cả yêu cầu khách thử gửi vào ca demo), không đụng seed prototype. Không có cờ chạy trên prod.
- Mọi môi trường khác `APP_ENV=production` hiện dòng "Bản demo" trên đầu web khách (`lib/demo.ts`); thiếu `APP_ENV` cũng tính là demo.
- Đặt chỗ local cần Turnstile: `.env.local` dùng khoá thử công khai của Cloudflare (`NEXT_PUBLIC_TURNSTILE_SITE_KEY=1x00000000000000000000AA`, `TURNSTILE_SECRET_KEY=1x0000000000000000000000000000000AA`, `TURNSTILE_EXPECTED_HOSTNAME=example.com` vì khoá thử trả hostname `example.com`). Không dùng khoá này ở môi trường public.
- Admin demo: username `admin` (tạo bằng `bootstrap-admin`, email giả `admin@kichbansat.test`); mật khẩu chỉ Nova giữ.
- Chạy demo: `pnpm build && pnpm start`; máy cùng Wi‑Fi mở `http://<IP máy>:3000`.

### Bản demo trên Workers Free (12/12)

- Worker `kichbansat-preview` (wrangler env `preview`) trên workers.dev, dùng chung DB `kbs-dev`. Địa chỉ nằm trong `.env.local` (`PREVIEW_SITE_URL`), không ghi vào repo vì subdomain lấy từ tài khoản Cloudflare.
- Tài nguyên Cloudflare: Hyperdrive `kbs-dev` (session pooler 5432, tắt query cache, 5 kết nối), KV `kbs-next-cache-preview` (incremental cache), D1 `kbs-tag-cache-preview` (tag cache, APAC), Durable Object queue. Chưa bật R2 vì cần thẻ thanh toán.
- Deploy: `pnpm deploy:preview` (build rồi deploy; `--skip-build` để deploy lại bản build cũ). Script đẩy `SUPABASE_SERVICE_ROLE_KEY` và một `CRON_SECRET` mới qua file tạm 0600 rồi xoá. Bản build **ghi đè `.next`**: muốn chạy lại demo local thì `pnpm build` lại.
- Turnstile: bản preview không bao giờ dùng khoá thử. Cần widget thật cho hostname workers.dev: site key ghi vào `.env.local` (`PREVIEW_TURNSTILE_SITE_KEY`), secret đặt một lần bằng `pnpm exec wrangler secret put TURNSTILE_SECRET_KEY --env preview`. Thiếu khoá thì form đặt lịch chặn gửi.
- Preview không có Cron (tránh đua outbox với test integration của CI trên cùng DB). `robots.txt` chặn toàn bộ khi `APP_ENV` khác `production`.
- CPU đo 12/12 bằng `wrangler tail --format json`: mọi route 15–50 ms khi ấm, cao nhất 240 ms lúc nguội, kể cả `/api/health` (9–12 ms); chưa request nào bị cắt. Chi phí nền của Next.js trên Worker đã quá 10 ms của gói Free.

### Production (chuẩn bị 12/12, chưa deploy)

- `wrangler.jsonc` có env `production` (Worker `kichbansat-production`, Cron 5 phút, Observability) với id giả `0000…`; Worker ảnh có env `production` riêng.
- `.github/workflows/deploy.yml`: CI xanh trên `main` → chờ Nova duyệt environment `production` → migrate `kbs-prod` → `db:check-schema` → build → deploy Worker ảnh và site → kiểm `/api/health` trả đúng commit. Tắt cho tới khi biến `PRODUCTION_DEPLOY_ENABLED=true`; từ chối chạy khi còn id giả hoặc site key là khoá thử.
- `.github/workflows/backup.yml`: 02:00 giờ VN, `supabase db dump` (roles, schema, data) → R2 `kbs-backups/prod/<ngày>.tar.gz`, giữ 30 ngày; chạy tay với `restore_drill` để khôi phục thử vào Supabase local trên máy chạy GitHub. Tắt cho tới khi `BACKUP_ENABLED=true`.
- Các bước tài khoản, secret, tên miền, rollback: `docs/runbooks/trien-khai-production.md`; backup và khôi phục: `docs/runbooks/khoi-phuc-backup.md`. Hyperdrive tạo bằng `node scripts/create-hyperdrive.mjs <tên> <BIẾN_TRONG_.env.local>` (che mật khẩu).
- Đăng xuất chỉ thoát máy đang dùng (`signOutThisDevice`, scope `local`).

---

## 4. Hạ tầng và tài khoản

- **Supabase dev** `kbs-dev`, ref `daqfygoavtkvbpwezgwn`, region **Tokyo** (`ap-northeast-1`). Nova chọn giữ ngày 29/11. Đổi lấy: mỗi truy vấn từ VN chậm hơn Singapore khoảng 40–60 ms (ước lượng). **Project prod bắt buộc Singapore** (`ap-southeast-1`), không dùng project Tokyo làm prod.
- Supabase: đã tắt "Allow new users to sign up". Chưa đặt độ dài mật khẩu tối thiểu 8 (xem việc để lại).
- **GitHub** `Goosegoeshonkhonk/kichbantsat_web`, **public** (Nova chọn). `gh` đăng nhập trong terminal của Nova (keychain); git dùng `gh` làm credential helper. Lệnh `gh`/`git push` phải chạy ở terminal của máy, không chạy được trong sandbox của Claude.
- **Thư mục dự án ở `~/Code/Kichbantsat_web`**, không để trong `~/Documents`: Documents đồng bộ iCloud với "Tối ưu dung lượng", iCloud đã gỡ nội dung 2.893 file `node_modules` và 33 file `.git` (build hỏng, test treo, server preview không đọc được thư mục). Bản cũ ở `~/Documents/Kichbantsat_web` đã lỗi thời, chứa `.env.local` cũ: nên xoá. Dấu hiệu nhận biết: `find node_modules -type f -flags +dataless`.
- **Tài khoản thử**: `e2e-admin@example.test` (admin, chỉ trên DB dev, mật khẩu trong `.env.local`). Test tích hợp/e2e tự tạo và xoá tài khoản `…@example.test` khác.
- Cloudflare (Workers Paid, Hyperdrive, R2, D1) **chưa có**: chặn Task 11–15.

---

## 5. Quy ước bắt buộc

1. **Ranh giới module** (spec 4.2), ép bằng `eslint-plugin-boundaries` trong `eslint.config.mjs`, có test `tests/unit/boundaries.test.ts`:
   - `app/` → chỉ `modules/*/index.ts`, `ui/`, `contracts/`, `lib/`. Không đọc `next/headers`, không dùng `@supabase/ssr` (đi qua `lib/`).
   - `modules/*` → `db/`, `contracts/`, `lib/`, `index.ts` của module khác; ruột module khác thì không. Không import `next/*`, `@supabase/ssr`.
   - `modules/*/domain/` → TypeScript thuần: không thư viện, không Node, không lớp khác.
   - `ui/` → `contracts/`; được `next/image`, `next/link`; không `next/headers|server|cache|navigation`.
   - `lib/` → `index.ts` của module, `contracts/`; là nơi duy nhất (ngoài `app/`) chạm `next/*` và `@supabase/ssr`.
   - Mẫu thư mục neo ở gốc repo (`partialMatch: false`): thư mục `lib/` nằm trong module vẫn là module.
   - File ở gốc (`proxy.ts`, sau này `worker.ts`) nằm ngoài luật; quy ước chỉ import `lib/` và `index.ts` của module.
2. **Phân quyền portal**: mọi page, Server Action, route handler của `/nhan-vien`, `/admin` tự gọi `requireRole()` trong component nằm trong `<Suspense>`. Layout gate chỉ để dựng khung: nó không ngăn page xuất hiện trong phản hồi RSC (đã chứng minh bằng test).
3. **Truy cập DB**: dữ liệu theo người dùng đi qua `withUser(claims, fn)` (RLS áp dụng). `withService(fn)` (bỏ qua RLS) chỉ cho cron, webhook, tạo tài khoản, trang công khai tự lọc dữ liệu; mỗi chỗ dùng phải liệt kê khi review.
4. **Cache chỉ ở `app/`**: module không import `next/cache`. Bọc hàm module bằng `'use cache'` + `cacheTag` trong `app/`.
5. **Quyền DB tường minh**: `anon`/`authenticated` không có quyền mặc định; cấp từng bảng, với `scenarios` cấp theo cột (bỏ `gm_rate`). Bảng mới phải tự `grant` và có policy trong migration tạo nó.
6. **Migration đã áp thì không sửa**: sửa bằng migration mới (ví dụ 0002 sửa 0001).
7. **Seed chỉ cho dev**, chỉ chèn dòng thiếu. Prod chỉ nhận dữ liệu thật.
8. **TDD**: viết test, thấy đỏ đúng lý do, rồi mới viết code. Sửa lỗi review cũng vậy.
9. **Test dọn dẹp**: test tích hợp/e2e ghi vào DB dev dùng chung phải xoá dữ liệu của mình (`@example.test`, slug có tag ngẫu nhiên).
10. **Chỉ tiếng Việt** trên giao diện; câu chữ lấy nguyên từ prototype (spec 5.4).
11. **Không có bí mật trong repo**: `.env*` bị ignore (trừ `.env.example`), `.dev.vars*` cũng vậy; có test `tests/unit/gitignore.test.ts`.

---

## 6. Kiến thức Next.js 16 (khác bản cũ)

Next 16.4.6 khác dữ liệu huấn luyện của AI; `AGENTS.md` yêu cầu đọc `node_modules/next/dist/docs/` trước khi viết code.

- **`proxy.ts`** thay `middleware.ts`. Chỉ dùng cho kiểm tra lạc quan; phân quyền thật ở server.
- **Cache Components** (`cacheComponents: true`):
  - Đọc cookie, header, `searchParams` phải nằm trong `<Suspense>`, nếu không build báo `blocking-route`.
  - Không dùng `export const dynamic` hay `export const revalidate` (lỗi build). Dùng `await connection()` (từ `next/server`) để buộc chạy theo request; dùng `cacheLife(...)` cho thời gian cache.
  - `Date.now()` trong lúc prerender bị chặn (`blocking-prerender-current-time`). Thư viện Supabase gọi nó khi khởi tạo, nên `lib/supabase/server.ts` gọi `await connection()` trước.
  - `'use cache'` không được đọc API theo request bên trong; đọc ngoài rồi truyền tham số.
- **Route trước được giữ lại nhưng ẩn** (React `<Activity mode="hidden">`, `display: none`) để Back nhanh. Trong test, tìm phần tử theo role (`getByRole`), không đếm `locator("h1")`.
- `next/image`: `priority` bị bỏ, dùng `preload`.
- `pnpm typecheck` phải chạy `next typegen` trước `tsc`.
- **Tailwind 4 chạy qua PostCSS** (`postcss.config.mjs`). Luật Turbopack mặc định của `create-next-app` (`"*.css" as "*.css"`) biến `*.module.css` thành CSS toàn cục, mất class.
- Biến font của `next/font` đặt tên riêng (`--font-barlow-condensed`…) rồi token `--font-display` đọc lại, để tránh đè nhau trên `<html>`.
- Build in cảnh báo về `~/pnpm-workspace.yaml` nằm ngoài repo: vô hại.

---

## 7. Kiến thức Supabase / Postgres

- Project Supabase mới **không cấp quyền gì** cho `anon`/`authenticated` trên bảng mới; phải `grant`. Migration 0003 còn thu hồi quyền mặc định tương lai để prod giống dev.
- RLS: helper `current_staff_id()`, `has_role()`, `is_admin()` là `security definer`, `search_path = ''`, thu hồi `EXECUTE` khỏi `public`/`anon` (PostgREST sẽ mở chúng làm RPC). `current_staff_id()` đòi `staff.active`, nên nhân viên bị khoá không thấy gì dù JWT còn hạn.
- Postgres **không hứa bỏ qua vế sau của `OR`** trong policy: policy chung cho khách và nhân viên gọi helper mà khách không có quyền thì lỗi. Tách policy theo role.
- **Transaction pooler** (6543) không giữ trạng thái phiên: role và claims phải được đặt trong cùng transaction với truy vấn (`withUser`). Migration dùng session pooler (5432). Driver `postgres` dùng `prepare:false` local; Workers/Hyperdrive dùng `prepare:true` và client mới theo invocation.
- `auth.getClaims()` xác minh chữ ký JWT (nhanh hơn `getUser()`). Supabase trả `error.code === "invalid_credentials"` cho cả sai mật khẩu lẫn email không tồn tại; các lỗi khác (429, 5xx, mạng) không được tính là sai mật khẩu.
- Lỗi Postgres qua drizzle nằm trong `error.cause` (ví dụ `cause.code === "42501"` là thiếu quyền).
- `UNIQUE NULLS NOT DISTINCT` (Postgres 15+) cho `staff_roles` vì admin có `location_id` null; cột khoá chính không được null.
- Bộ đếm khoá đăng nhập: chèn dòng nếu thiếu rồi `SELECT … FOR UPDATE` trong một transaction, để nhiều lần sai cùng lúc đều được đếm.

---

## 8. Công cụ

- **pnpm 12** chặn script cài đặt của thư viện: khai báo trong `pnpm-workspace.yaml` (`allowBuilds`, `esbuild: false` vẫn chạy được drizzle-kit).
- **eslint-plugin-boundaries 7**: luật tên `boundaries/dependencies`, cú pháp `from/allow/disallow` với `element.type(s)`, `fileInternalPath`, `captured` (`{{ from.element.captured.module }}`), `module.source/origin`; policy sau đè policy trước; `checkAllOrigins: true` để xét cả thư viện ngoài. Root path đổi bằng biến `ESLINT_PLUGIN_BOUNDARIES_ROOT_PATH` (test dùng).
- **drizzle-kit 0.31**: `.enableRLS()` trên bảng; `--custom` cho migration viết tay; tách câu bằng `--> statement-breakpoint`.
- **zod 4**: `z.string().trim().toLowerCase().pipe(z.email())`.
- **Vitest 5** đọc `.env.local` qua `vitest.config.ts`, chạy file tuần tự (DB dùng chung). **Playwright 1.65** đọc `.env.local` qua `playwright.config.ts`.

---

## 9. Kết quả hai lượt review

**Lượt 1 (Task 1–2)**, đã sửa: mẫu thư mục chưa neo gốc repo; `app` vào được ruột module; `domain` import được thư viện; `ui` bị chặn `next/image`/`next/link`; `app` đọc được `next/headers`; `.dev.vars.<env>` chưa bị ignore. Sửa plan: cache của Task 6 ở `app/`, Task 10 dùng `connection()`, `proxy.ts` qua `lib/`.

**Lượt 2 (Task 3–10)**, đã sửa: chuyển hướng mở sau đăng nhập (`?next=/%09/evil.example`); `gm_rate` đọc được bằng khoá publishable; phân quyền chỉ ở layout; bộ đếm khoá bị đua; mọi lỗi Supabase bị tính là sai mật khẩu; seed ghi đè dữ liệu admin; 404 tiếng Anh.

Reviewer xác nhận tốt: thiết kế RLS, `withUser` qua pooler, luật ranh giới, proxy chống được các biến thể đường dẫn, test e2e chắc chắn.

---

## 10. Việc để lại (backlog)

| Việc | Nên làm ở |
|---|---|
| ~~Đăng xuất dùng `signOut({ scope: "local" })` và xử lý lỗi~~ | Đã sửa 12/12 (`signOutThisDevice`) |
| `error.tsx`/`global-error.tsx` tiếng Việt; `attemptLogin` ném lỗi (trang lỗi tiếng Anh) khi DB sập | M2 |
| Đặt độ dài mật khẩu tối thiểu 8 trong Supabase, hoặc chỉ kiểm khi tạo mật khẩu (form đăng nhập đang đòi ≥8) | Task 0 |
| `scenario_genres`/`scenario_locations` dùng `using (true)`: lộ id kịch bản ẩn, cơ sở đóng; helper RLS nằm trong schema `public` | M2 |
| `@supabase/ssr` truyền header `Cache-Control: private, no-store` cho `setAll`; proxy đã forward response headers, server-component response cần theo dõi khi triển khai | Task 11 / Workers verification |
| `drizzle.config.ts` bắt buộc `MIGRATION_DATABASE_URL`, không fallback sang runtime transaction pooler | Đã sửa 10/12 |
| Test: lọc theo hash khi kiểm khoá; test bỏ qua im lặng khi thiếu secret (CI phải fail); rò tài khoản nếu `beforeAll` lỗi giữa chừng; test RLS chèn kịch bản đã đăng vào DB chung; e2e sai mật khẩu tăng bộ đếm của admin thử | Task 12 |
| `/api/health` timeout kết nối 5 giây và log loại lỗi không lộ chi tiết kết nối | Đã sửa 10/12; cần verify DB outage |
| `withUser` gộp thiết lập role/claims vào một query | Đã sửa 10/12; cần integration test với Postgres |
| Menu điện thoại bị ẩn ≤720px; `/nhan-vien` chưa hiện thông báo `?loi=khong-co-quyen`; 3 điểm tab cho mỗi thẻ; prefetch trang chưa có (dùng `prefetch={false}`) | M2 |
| Trang chính sách bảo mật thiếu Google Sheets, Telegram, Resend, Sentry; ghi nhầm có thu mã Zalo | Trước khi nộp Meta review |
| `home-data` đặt `cacheLife("days")`; publish dùng immediate expiry | Đã sửa 10/12 |
| `bootstrap-admin` không mở lại tài khoản bị khoá; chỉ ghi audit khi đăng nhập thành công (spec 7.1: mọi lần); `normalizeVnPhone` chưa nhận "+84 0912…", "0084…" | M3/M4 |
| `app` vẫn import được driver DB (`postgres`, `drizzle-orm`, `supabase-js`) | Khi siết luật ranh giới |
| `ui/surfaces.css` ngoài `@layer components`; tải sẵn 12 file font (tắt preload mono, bớt độ đậm); token thiếu `--spacing`, chưa tắt bảng màu mặc định, chưa có typography chi tiết | M2 |
| `next/font/google` tải font lúc build (DNS VN chập chờn): cân nhắc `next/font/local` | Task 12 |
| Script đóng gói prototype làm hỏng 2 ảnh hero trong bản một file (`__asset(...)` trong thuộc tính `src`) | Khi cần gửi prototype |

---

## 11. Lưu ý cho Task 11–15

- **Workers cần client DB theo từng invocation** (không dùng chung đối tượng I/O giữa request): phần adapter Hyperdrive vẫn cần làm cùng cấu hình OpenNext.
- **Hyperdrive**: query cache tắt ban đầu; dùng `prepare:true`, nối transaction pooler và giữ pooling. Đo trước khi tối ưu.
- **OpenNext**: cấu hình incremental cache (R2) + tag cache (D1/DO) để `revalidateTag` chạy; kiểm `'use cache'`, `cacheComponents`, `partialPrefetching` có được hỗ trợ không, không thì tắt cờ.
- **CI**: build cần `DATABASE_URL` của kbs-dev; build prod dùng kbs-prod; PR từ fork không build được. Cần secret `E2E_ADMIN_*`, `SUPABASE_*`. Không dùng `pull_request_target` (repo public).
- **Ngân sách JS**: trang chủ ~141 KB nén so với 100 KB (spec 5.2). Giữ ngưỡng 100 KB và giảm bundle trước khi bật Lighthouse gate ở Task 12; tách ngân sách ảnh/font.
- Ảnh minh hoạ hero 357 KB (spec muốn ≤120 KB).

---

## 12. Đang chờ Nova

1. Tạo tài khoản Cloudflare Workers Paid, Hyperdrive, R2 (Task 0 của plan Đợt 0).
2. Quyết ngân sách JS: nâng, hay dành thời gian giảm ở Task 12.
3. Tạo admin thật bằng `pnpm bootstrap-admin`.
4. Xoá bản cũ `~/Documents/Kichbantsat_web`.
5. Duyệt nội dung trang chính sách bảo mật (đang là bản nháp).
6. Câu hỏi nghiệp vụ còn mở: Q-2 (huỷ trong vòng 1 ngày trước giờ chơi thì cọc xử lý thế nào).
7. Gộp PR #1 khi thấy ổn.
