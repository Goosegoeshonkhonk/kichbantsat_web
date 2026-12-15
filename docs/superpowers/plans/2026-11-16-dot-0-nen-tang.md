# Đợt 0 · Nền tảng — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dựng nền để một trang chủ thật (dữ liệu từ Postgres) chạy trên Cloudflare Workers và nhân viên đăng nhập được portal, với CI, migration, cron, backup và luật ranh giới module đã ép.

**Architecture:** Một app Next.js (App Router) ở gốc repo, deploy lên Cloudflare Workers qua OpenNext; Supabase (Singapore) cho Postgres, Auth, Storage; Drizzle cho schema và migration; luật nghiệp vụ trong `modules/*` thuần TypeScript, UI trong `app/`, ranh giới ép bằng ESLint. Prototype hiện tại dời vào `prototype/` và giữ nguyên.

**Tech Stack:** pnpm · Next.js (stable mới nhất, hiện 16.x) · React 19 · TypeScript strict · Tailwind 4 · `@opennextjs/cloudflare` + `wrangler` · Drizzle ORM + `drizzle-kit` + driver `postgres` · `@supabase/ssr` + `@supabase/supabase-js` · zod · Vitest · Playwright · ESLint flat config + `eslint-plugin-boundaries` · GitHub Actions.

**Spec:** `docs/superpowers/specs/2026-11-16-kien-truc-ky-thuat-design.md` (mục 4 cấu trúc, 5.1 schema, 5.2 bảng URL, 6.2 và 6.6 hosting H-1, 7.1 auth, 8 và 11 quyết định). Spec nghiệp vụ: `spec-v0.1.md`.

**Đã vá 29/11** theo `2026-11-29-lo-trinh-hoan-thien-website.md` mục 2 (A-1…A-7) và quyết định một Page chung + trang con cơ sở (spec mục 11 #7): Task 0, 3, 4, 5, 6, 11, 13.

**Tiến độ (29/11/2026):** Task 1–10 xong trên nhánh `dot-0-nen-tang` (PR #1), qua hai lượt review độc lập; Task 11–15 chưa làm, chờ tài khoản Cloudflare (Task 0 bước 3). Các quyết định lệch plan khi làm nằm ở `docs/notes/dot-0-so-quyet-dinh.md`; tóm tắt kiến thức và việc để lại ở `docs/notes/dot-0-kien-thuc.md`. Khác plan đáng chú ý: 13 bảng (không phải 12), `staff_roles` có id riêng, Tailwind chạy qua PostCSS, proxy chỉ chạy cho `/nhan-vien` và `/admin`, mỗi trang portal tự gọi `requireRole`, có thêm migration 0002–0003. File portal của Task 9 nằm trong route group: `app/(portal)/(auth)/nhan-vien/dang-nhap/*` và `app/(portal)/(staff)/{layout.tsx, nhan-vien/, admin/}` (đường dẫn trong Task 9 bên dưới là bản gốc của plan).

## Global Constraints

- Chỉ tiếng Việt trong UI; thuật ngữ theo `spec-v0.1.md` mục 1.5 (đủ người, kín chỗ, ca, hàng chờ, cọc, người dẫn).
- Tiền lưu `integer` VND; giờ lưu `timestamptz` UTC, hiển thị `Asia/Ho_Chi_Minh`; thời lượng lưu phút.
- Ranh giới import (spec 4.2, bổ sung lớp `lib/`): `app/*` → chỉ `modules/*/index.ts`, `ui/*`, `contracts/*`, `lib/*`; `modules/*` không import `next/*`, `integrations/*` hay `app/*`, nhưng `modules/*/service` và `modules/*/repo` được import `db/*` và `lib/*`; `modules/*/domain/*` không import gì ngoài TS thuần. `lib/*` là lớp adapter nền tảng duy nhất được import `next/headers`, `next/navigation` và `@supabase/ssr`.
- Không có khoá bí mật nào trong bundle client; `SUPABASE_SERVICE_ROLE_KEY` chỉ ở server.
- Supabase: `kbs-dev` (ref `daqfygoavtkvbpwezgwn`) nằm ở `ap-northeast-1` (Tokyo), Nova chọn giữ ngày 29/11 vì chỉ dùng để phát triển; **`kbs-prod` bắt buộc `ap-southeast-1` (Singapore)** (spec 6.2). Đừng dùng project Tokyo làm prod. Workers Paid. Supabase org Free với 2 project: `kbs-dev`, `kbs-prod`.
- Token thiết kế lấy nguyên giá trị từ YAML đầu `DESIGN.md` (ví dụ `primary #AC2F30`, `paper #ECE6D9`, `background #191718`, radius control 4px, font display Barlow Condensed 600, body Be Vietnam Pro 16px/1.7).
- Font tự host qua `next/font` với subset `vietnamese` (spec F-6).
- Mọi bảng bật RLS ngay trong migration tạo bảng.
- URL web khách theo bảng ở spec 5.2 (chốt 29/11): `/kich-ban/[slug]`, `/co-so/[slug]`, `/chinh-sach-bao-mat`…; đường dẫn cũ của demo như `/kham-pha` không dùng nữa (redirect 301 làm ở M2).
- **Phân quyền portal (review 29/11):** mọi page, Server Action và route handler của `/nhan-vien` và `/admin` tự gọi `requireRole()` (hoặc kiểm tra quyền ở lớp dữ liệu) trước khi đọc dữ liệu. Gate ở layout chỉ để dựng khung; nó không ngăn page xuất hiện trong phản hồi RSC (tài liệu xác thực của Next 16).
- IP khách đọc từ `CF-Connecting-IP` (spec 6.2). Không thêm Cache Rule cache HTML của Cloudflare; cache HTML là của OpenNext.

## Review Focus

1. Người dùng gõ email đăng nhập có khoảng trắng hoặc chữ hoa (`" Admin@KBS.vn "`): phải đăng nhập được như email đã lưu. Test ở Task 9.
2. Nhân viên bị khoá (`staff.active = false`) nhưng tài khoản Supabase Auth vẫn tồn tại: không được vào portal. Test ở Task 9.
3. Kịch bản `status = 'hidden'` hoặc `'draft'`: không hiện ở trang chủ và anon không đọc được qua API. Test ở Task 6 (unit) và Task 4 (RLS).
4. Cron tick bị gọi hai lần cùng lúc (Cloudflare có thể retry): heartbeat không được lỗi unique, outbox không xử lý trùng. Test ở Task 11.
5. Hyperdrive dùng transaction pooler: `SET LOCAL ROLE` phải nằm trong cùng transaction với truy vấn, nếu không RLS không áp dụng. Test ở Task 7.

## File Structure

```
.
├─ prototype/                 # toàn bộ prototype cũ (demo-v2.html, assets/, exports/, scripts/, flow.html, prototype-v0.1.html)
├─ app/
│  ├─ layout.tsx              # html lang="vi", fonts, tokens.css
│  ├─ (khach)/layout.tsx      # header + footer surface paper
│  ├─ (khach)/page.tsx        # trang chủ
│  ├─ (khach)/chinh-sach-bao-mat/page.tsx   # trang tĩnh, cần cho Meta App Review
│  ├─ api/revalidate/route.ts # POST có CRON_SECRET → revalidateTag('content', { expire: 0 })
│  ├─ (portal)/nhan-vien/dang-nhap/page.tsx
│  ├─ (portal)/nhan-vien/layout.tsx   # surface ops, yêu cầu đăng nhập
│  ├─ (portal)/nhan-vien/page.tsx     # "Ca của tôi" placeholder
│  ├─ (portal)/admin/layout.tsx       # yêu cầu role admin
│  ├─ (portal)/admin/page.tsx         # "Cần xử lý" placeholder
│  ├─ api/health/route.ts
│  └─ api/cron/tick/route.ts
├─ proxy.ts                   # làm mới session Supabase, chặn /nhan-vien và /admin khi chưa đăng nhập
├─ worker.ts                  # entry OpenNext + handler scheduled → /api/cron/tick
├─ modules/
│  ├─ identity/{domain/authorize.ts, domain/lockout.ts, repo/staff.ts, service/session.ts, service/login.ts, index.ts}
│  ├─ content/{repo/scenarios.ts, service/home.ts, index.ts}
│  └─ system/{service/heartbeat.ts, service/outbox.ts, index.ts}
├─ lib/
│  ├─ supabase/{server.ts, browser.ts, proxy.ts}   # adapter duy nhất chạm next/headers và @supabase/ssr
│  └─ auth/require-role.ts               # redirect theo authorize()
├─ db/
│  ├─ client.ts               # withService(), withUser(session, fn)
│  ├─ schema/{locations.ts, scenarios.ts, staff.ts, system.ts, index.ts}   # scenarios.ts có cả scenario_locations
│  ├─ migrations/             # SQL do drizzle-kit sinh + file RLS viết tay
│  ├─ seed/{data.ts, run.ts}
│  └─ scripts/bootstrap-admin.ts
├─ contracts/{phone.ts, auth.ts}
├─ ui/{tokens.css, surfaces.css, Header.tsx, Footer.tsx, ScriptCard.tsx}
├─ public/covers/*.jpg        # chép từ prototype/assets/covers
├─ tests/{unit/**, integration/**, e2e/**}
├─ .github/workflows/{ci.yml, deploy.yml, backup.yml}
├─ wrangler.jsonc · open-next.config.ts · drizzle.config.ts · eslint.config.mjs · vitest.config.ts · playwright.config.ts
└─ .env.example
```

---

### Task 0: Tài khoản và dịch vụ (Nova làm, không có code)

**Files:** không.

**Produces:** các giá trị cho `.env` và GitHub Secrets: `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `DATABASE_URL` (transaction pooler, port 6543) cho `kbs-dev` và `kbs-prod`; `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`; Hyperdrive config id cho mỗi môi trường; R2 bucket `kbs-backups` với S3 access key; R2 bucket `kbs-next-cache-preview`, `kbs-next-cache-prod` và D1 database `kbs-tag-cache-preview`, `kbs-tag-cache-prod` cho cache của OpenNext (Task 11); `CRON_SECRET` (32 byte ngẫu nhiên).

- [ ] **Step 0 (trước mọi bước, A-7):** commit `docs/` và `README.md` đang dở trên `main` để Task 1 `git mv` trên cây sạch.

- [ ] **Step 1:** Tạo Supabase org Free, 2 project `kbs-dev` và `kbs-prod`, region Singapore, lưu mật khẩu DB vào password manager.
- [ ] **Step 2:** Trong Supabase Auth → Providers: bật Email, **tắt** "Enable sign ups" (spec 7.1: không đăng ký tự do).
- [ ] **Step 3:** Cloudflare: nâng Workers lên Paid; tạo 2 Hyperdrive config (`kbs-dev`, `kbs-prod`) trỏ tới transaction pooler của từng project; tạo R2 bucket `kbs-backups` và một S3 API token chỉ ghi bucket đó; tạo 2 R2 bucket `kbs-next-cache-*` và 2 D1 database `kbs-tag-cache-*` (preview, prod).
- [x] **Step 4a (29/11):** repo `github.com/Goosegoeshonkhonk/kichbantsat_web` đã tạo và nối `origin`. Repo **public** (Nova chọn 29/11).
- [ ] **Step 4b:** Thêm Secrets ở trên theo hai environment `preview` và `production`. Vì repo public: workflow **không bao giờ** dùng `pull_request_target`; job nào cần secret chỉ chạy cho nhánh trong repo (`if: github.event.pull_request.head.repo.full_name == github.repository`); environment `production` bắt buộc Nova duyệt; `.env*` đã nằm trong `.gitignore` và CI grep chặn chuỗi giống khoá (spec 7.3).
- [ ] **Step 5:** Việc song song không chặn code: tạo Meta App (một App cho **một Page chung**, spec 11 #7); thử bằng tay xem Page có đăng được vào nhóm chat Messenger không (spec F-2) và ghi kết quả vào `docs/notes/messenger-group-test.md`. **Nộp review quyền `pages_messaging` sau Task 13**, khi `https://<domain>/chinh-sach-bao-mat` đã chạy (Meta yêu cầu URL chính sách bảo mật công khai).

---

### Task 1: Dời prototype, khởi tạo Next.js và luật ranh giới

**Files:**
- Move: `demo-v2.html`, `demo-v1.html`, `prototype-v0.1.html`, `flow.html`, `assets/`, `exports/`, `scripts/`, `.impeccable/` → `prototype/`
- Modify: `README.md`, `.gitignore`, `prototype/scripts/bundle-prototype.py` (đường dẫn), `.claude/launch.json` (directory → `prototype`)
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `eslint.config.mjs`, `app/layout.tsx`, `app/page.tsx` (tạm), `modules/.gitkeep`, `integrations/.gitkeep`, `ui/.gitkeep`, `contracts/.gitkeep`, `db/.gitkeep`
- Test: `tests/unit/boundaries.test.ts`

**Interfaces:**
- Produces: alias `@/modules/*`, `@/ui/*`, `@/contracts/*`, `@/db/*`, `@/integrations/*` trong `tsconfig.json`; script `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm test:e2e`, `pnpm build`.

- [ ] **Step 1:** `git mv` các file prototype vào `prototype/`; sửa `bundle-prototype.py` để đọc `demo-v2.html` và `assets/` tương đối với thư mục của script; chạy `python3 prototype/scripts/bundle-prototype.py` và mở `prototype/exports/kichbansat-prototype.html` kiểm tra còn chạy.
- [ ] **Step 2:** `pnpm create next-app@latest . --ts --app --tailwind --eslint --no-src-dir --import-alias "@/*"` (chọn Turbopack mặc định). Xoá nội dung mẫu của `app/page.tsx`, để lại `<main>Kịch bản sát</main>`.
- [ ] **Step 3:** Viết test ranh giới: `tests/unit/boundaries.test.ts` dùng `ESLint` API lint 3 file tạm trong `tests/fixtures/boundaries/`: (a) `app/x.ts` import `@/db/client` → có lỗi rule `boundaries/element-types`; (b) `modules/a/domain/x.ts` import `next/headers` → lỗi; (c) `app/y.ts` import `@/modules/identity` → không lỗi.
- [ ] **Step 4:** Chạy `pnpm vitest run tests/unit/boundaries.test.ts` → FAIL (rule chưa cấu hình).
- [ ] **Step 5:** Cấu hình `eslint.config.mjs` với `eslint-plugin-boundaries`: elements `app`, `modules`, `modules-domain` (pattern `modules/*/domain/**`), `integrations`, `db`, `ui`, `contracts`, `lib`; rules theo Global Constraints. Thêm `no-restricted-imports` cấm `next/*` trong `modules/**` và trong `app/**` chỉ cho phép `next/*` cùng các alias đã nêu. Thêm fixture (d) `lib/x.ts` import `next/headers` → không lỗi.
- [ ] **Step 6:** Chạy lại test → PASS. Chạy `pnpm lint` và `pnpm typecheck` → sạch.
- [ ] **Step 7:** Cập nhật `README.md`: mục "Mở prototype" trỏ `prototype/`, mục "Bản thật" với `pnpm install`, `pnpm dev`. `.gitignore` thêm `.open-next/`, `.wrangler/`, `.env*.local`.
- [ ] **Step 8:** Commit `chore: move prototype, init Next.js app with module boundaries`.

---

### Task 2: Token thiết kế, font, layout gốc

**Files:**
- Create: `ui/tokens.css`, `ui/surfaces.css`, `app/layout.tsx` (sửa), `app/fonts.ts`
- Test: `tests/unit/tokens.test.ts`

**Interfaces:**
- Produces: CSS variables `--color-background`, `--color-surface`, `--color-paper`, `--color-text`, `--color-text-muted`, `--color-ink`, `--color-ink-muted`, `--color-primary`, `--color-on-primary`, `--color-accent`, `--color-border`, `--color-paper-border`, `--radius-surface`, `--radius-control`, `--radius-pill`, `--space-xs|sm|md|lg|xl|section`, `--font-display`, `--font-body`, `--font-mono`; class `.surface-paper` và `.surface-ops` trên `<body>` hoặc wrapper; Tailwind theme đọc từ các biến này.

- [ ] **Step 1:** Viết `tests/unit/tokens.test.ts`: đọc `ui/tokens.css` bằng `fs`, parse YAML đầu `DESIGN.md` (gray-matter), assert mỗi màu trong `colors` xuất hiện dưới dạng `--color-<key>: <value>` và `--radius-control: 4px`, `--space-section: 64px`.
- [ ] **Step 2:** Chạy → FAIL (file chưa có).
- [ ] **Step 3:** Viết `ui/tokens.css` từ YAML; `ui/surfaces.css` định nghĩa `.surface-paper` (nền paper, chữ ink) và `.surface-ops` (nền background, chữ text) chỉ bằng biến; `app/fonts.ts` export `display`, `body`, `mono` từ `next/font/google` với `subsets: ['vietnamese','latin']`, `display: 'swap'`, gán vào biến `--font-*`.
- [ ] **Step 4:** `app/layout.tsx`: `<html lang="vi">`, import 2 CSS, gắn class font; `metadata.title.default = 'X Kịch Bản Sát'`, `template = '%s · X Kịch Bản Sát'`.
- [ ] **Step 5:** Chạy test → PASS. `pnpm dev`, mở `/`, kiểm tra trong DevTools `getComputedStyle(document.documentElement).getPropertyValue('--color-primary')` = `#AC2F30` và không có request tới `fonts.googleapis.com`.
- [ ] **Step 6:** Commit `feat(ui): design tokens, self-hosted fonts, root layout`.

---

### Task 3: Schema Drizzle và migration đầu

**Files:**
- Create: `drizzle.config.ts`, `db/schema/locations.ts`, `db/schema/scenarios.ts`, `db/schema/staff.ts`, `db/schema/system.ts`, `db/schema/index.ts`, `db/migrations/0000_init.sql` (sinh), `.env.example`
- Test: `tests/unit/schema.test.ts`

**Interfaces:**
- Produces (tên bảng và cột chính, dùng ở mọi task sau):
  - `locations(id uuid pk, city text, name text, slug text unique, address text, phone text, opening_hours text, map_url text, fb_page_id text, zalo_number text, npc_available bool, costume_available bool, active bool default true, created_at)`
  - `rooms(id, location_id fk, name, capacity int)`
  - `genres(id, name, slug unique)`
  - `scenarios(id, slug unique, name, lede text, description text, badge text, age_min int, difficulty int 1–5, horror int 0–5, players_min int, players_max int, duration_min int phút, duration_max int phút, price_day int, price_night int, gm_rate int, cover_url text, status text in ('draft','published','hidden') default 'draft', created_at, updated_at)`
  - `scenario_genres(scenario_id, genre_id, pk cả hai)`
  - `scenario_locations(scenario_id fk, location_id fk, pk cả hai)`: kịch bản nào chơi được ở cơ sở nào (spec 5.1, 11 #7)
  - `site_settings(id int pk default 1, featured_scenario_id fk null, hotline, opening_hours, messenger_url, zalo_number)`
  - `staff(id uuid pk, auth_user_id uuid unique null, name, email text unique, phone, active bool default true, created_at)`
  - `staff_roles(id uuid pk, staff_id fk, role text in ('admin','page_duty','gm'), location_id fk null, unique NULLS NOT DISTINCT (staff_id, role, location_id))`: cột khoá chính không được null nên admin (location_id null) không thể nằm trong pk
  - `audit_log(id bigserial, actor_staff_id null, source text in ('portal','bot','sheet','cron','system'), table_name, row_id text, action text, before jsonb, after jsonb, at timestamptz default now())`
  - `outbox_events(id bigserial, type text, payload jsonb, status text in ('pending','done','failed','dead') default 'pending', attempts int default 0, run_at timestamptz default now(), last_error text, created_at)`
  - `login_attempts(email_hash text, failed_count int, window_start timestamptz, locked_until timestamptz null, pk email_hash)`
  - `system_heartbeat(key text pk, at timestamptz)`
  - CHECK `scenarios.players_min <= players_max`, `price_day >= 0`, `difficulty between 1 and 5`, `horror between 0 and 5`.

- [ ] **Step 1:** `tests/unit/schema.test.ts`: import `db/schema`, assert `getTableName(scenarios) === 'scenarios'`, cột `scenarios.status` có `enumValues` hoặc check tương ứng, `staff.email` `notNull`, và `Object.keys(schema)` chứa đủ 13 bảng trên.
- [ ] **Step 2:** Chạy → FAIL.
- [ ] **Step 3:** Viết 4 file schema với `pgTable`, `check()` từ Drizzle; `db/schema/index.ts` export tất cả. `drizzle.config.ts`: `dialect: 'postgresql'`, `schema: './db/schema/index.ts'`, `out: './db/migrations'`, `dbCredentials.url = process.env.DATABASE_URL`.
- [ ] **Step 4:** Chạy test → PASS. `pnpm drizzle-kit generate` → tạo `0000_init.sql`; đọc file, xác nhận có 13 `CREATE TABLE`, 13 `ENABLE ROW LEVEL SECURITY` và các CHECK.
- [ ] **Step 5:** `.env.example` liệt kê: `DATABASE_URL` (transaction pooler 6543), `MIGRATION_DATABASE_URL` (session pooler 5432, bắt buộc cho Drizzle migrate), `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `CRON_SECRET`. Tạo `.env.local` thật trỏ `kbs-dev` (không commit). Không cần `APP_URL`; Worker cron dùng service binding nội bộ.
- [x] **Step 6:** `pnpm drizzle-kit migrate` lên `kbs-dev`; trong Supabase Table Editor thấy 13 bảng. (29/11: đã chạy; 13 bảng, đủ RLS, CHECK và unique chặn dữ liệu sai; anon bị từ chối vì chưa có GRANT, Task 4 phải GRANT rõ ràng.)
- [ ] **Step 7:** Commit `feat(db): initial schema and migration`.

---

### Task 4: RLS và helper `withService` / `withUser`

**Files:**
- Create: `db/migrations/0001_rls.sql` (viết tay, thêm vào journal của drizzle bằng `drizzle-kit generate --custom`), `db/client.ts`
- Test: `tests/integration/rls.test.ts` (cần `DATABASE_URL` tới `kbs-dev`; skip nếu thiếu)

**Interfaces:**
- Produces:
  - `withService<T>(fn: (tx: Db) => Promise<T>): Promise<T>` — transaction bằng role service (bypass RLS).
  - `withUser<T>(claims: { sub: string; role: 'authenticated' }, fn: (tx: Db) => Promise<T>): Promise<T>` — transaction, bên trong chạy `SET LOCAL ROLE authenticated` và `SELECT set_config('request.jwt.claims', $json, true)` trước `fn`.
  - Helper SQL `public.current_staff_id()` trả `staff.id` theo `auth.uid()`, `public.has_role(role text)`, `public.is_admin()`.
  - Type `Db = PostgresJsDatabase<typeof schema>`.

- [ ] **Step 1:** Viết `tests/integration/rls.test.ts` với 3 case: (a) `withUser` claims của một GM giả (insert staff + auth-less sub ngẫu nhiên qua `withService` trước) `select * from staff` chỉ trả về chính mình; (b) cùng claims nhưng chạy `SET LOCAL ROLE` **ngoài** transaction (gọi 2 query rời qua pool) → `staff` trả 0 hàng hoặc lỗi, chứng minh Review Focus 5; (c) anon (role `anon`) `select` `scenarios` chỉ thấy `status='published'`.
- [ ] **Step 2:** Chạy → FAIL (chưa có policy/helper).
- [ ] **Step 3:** Viết `0001_rls.sql`: RLS đã bật cho cả 13 bảng ngay ở `0000_init.sql` (Task 3, `.enableRLS()`), file này chỉ thêm helper functions ở trên (`security definer`, `stable`); policies: `scenarios`/`genres`/`scenario_genres`/`scenario_locations`/`locations`/`site_settings` select cho `anon, authenticated` (scenarios thêm điều kiện `status='published'` với anon; authenticated thấy tất cả); `staff` select `id = current_staff_id() OR is_admin()`; `staff_roles` select tương tự; `rooms` select authenticated; `audit_log`, `outbox_events`, `login_attempts`, `system_heartbeat` **không** policy cho anon/authenticated (chỉ service role). `GRANT` select tương ứng cho `anon`, `authenticated`.
- [ ] **Step 4:** Viết `db/client.ts` với driver `postgres` (`prepare: false`, `max: 5`), `withService`, `withUser` như Interfaces. Trên Workers lấy connection string từ binding Hyperdrive (`env.HYPERDRIVE.connectionString`) qua `getCloudflareContext()` của OpenNext, fallback `process.env.DATABASE_URL` khi local.
- [ ] **Step 5:** Migrate lên `kbs-dev`; chạy test → PASS cả 3 case.
- [ ] **Step 6:** Commit `feat(db): RLS policies and withUser/withService helpers`.

---

### Task 5: Seed dữ liệu từ prototype

**Files:**
- Create: `db/seed/data.ts`, `db/seed/run.ts`, `public/covers/{nyc,timnguoi,thuocduoc,nienluan,nhaquan,yandere}.jpg` (chép từ `prototype/assets/covers/`)
- Test: `tests/unit/seed-data.test.ts`

**Interfaces:**
- Produces: `SEED_LOCATIONS`, `SEED_GENRES`, `SEED_SCENARIOS`, `SEED_SCENARIO_LOCATIONS` (mảng `{ scenarioSlug, locationSlug }`) (typed theo insert type của Drizzle); script `pnpm db:seed` idempotent (upsert theo `slug`, cặp kịch bản–cơ sở upsert theo khoá chính).
- Dữ liệu cơ sở trong demo chưa có địa chỉ, 3 cơ sở ngoài Hà Nội là tên tạm (A-6). Slug trong seed đổi id demo `hp-main` → `hp-trung-tam`, `bn-main` → `bn-trung-tam`. Cơ sở có `address` rỗng thì `active = false`; seed prod chỉ chạy khi `data.ts` đã có địa chỉ thật của cơ sở mở bán.

- [ ] **Step 1:** `tests/unit/seed-data.test.ts`: assert `SEED_SCENARIOS.length === 6`, slug `nien-luan` có `badge = 'Kịch bản top 1 suy luận logic'`, `price_day 229000`, `price_night 269000`, `players_min 5`, `duration_min 240`, `duration_max 270`, `status 'published'`; slug `vu-nha-quan` có `players_min 6`; `SEED_LOCATIONS` có 5 cơ sở ở 4 thành phố (Hà Nội 2, TP.HCM 1, Hải Phòng 1, Bắc Ninh 1) với slug `hn-tran-dai-nghia`, `hn-nguyen-chi-thanh`, `hcm-nguyen-hue`, `hp-trung-tam`, `bn-trung-tam`; `SEED_GENRES` chứa các tag duy nhất gom từ 6 kịch bản; mọi cơ sở có `address === ''` đều có `active === false`; `SEED_SCENARIO_LOCATIONS` có 30 cặp (dev: mọi kịch bản ở mọi cơ sở, vì chưa có dữ liệu thật) và mọi `scenarioSlug`, `locationSlug` trong đó đều tồn tại trong hai mảng kia.
- [ ] **Step 2:** Chạy → FAIL.
- [ ] **Step 3:** Viết `db/seed/data.ts` chuyển từ `prototype/demo-v2.html` (object `SCN` dòng ~858–866, `LOCATIONS` dòng ~900–905, `SITE.featured = 'nienluan'`): giờ → phút, `lede` giữ nguyên, `cover_url = '/covers/<id>.jpg'`, `gm_rate = rate`. `site_settings`: `featured_scenario_id` = Niên Luân, hotline `0989 896 833`, opening_hours `09:00 đến 23:00`.
- [ ] **Step 4:** `db/seed/run.ts`: dùng `withService`, `insert ... onConflictDoUpdate` theo slug; chạy được bằng `pnpm tsx db/seed/run.ts`. Thêm script `db:seed` vào `package.json`.
- [ ] **Step 5:** Chạy test → PASS; chạy seed 2 lần lên `kbs-dev`, `select count(*) from scenarios` = 6 và `select count(*) from scenario_locations` = 30 cả hai lần.
- [ ] **Step 6:** Commit `feat(db): seed scenarios, genres, locations from prototype`.

---

### Task 6: Module `content` và trang chủ thật

**Files:**
- Create: `modules/content/repo/scenarios.ts`, `modules/content/service/home.ts`, `modules/content/index.ts`, `ui/Header.tsx`, `ui/Footer.tsx`, `ui/ScriptCard.tsx`, `ui/home.module.css` (port từ `prototype/assets/theatre.css` + `playbill.css`, phần hero và card), `app/(khach)/layout.tsx`, `app/(khach)/page.tsx`, `app/(khach)/home-data.ts`, `app/(khach)/chinh-sach-bao-mat/page.tsx`, `contracts/content.ts`
- Delete: `app/page.tsx` tạm
- Test: `tests/unit/content-home.test.ts`, `tests/e2e/home.spec.ts`, `tests/e2e/privacy.spec.ts`

**Interfaces:**
- Produces: `getHomeData(): Promise<{ featured: ScenarioCard | null; scenarios: ScenarioCard[]; venue: { hotline: string; openingHours: string } }>` trong `modules/content` (không cache, module không được import `next/*`), với type `ScenarioCard = { slug, name, lede, badge, coverUrl, priceDay, priceNight, playersMin, playersMax, durationMin, durationMax, genres: string[] }` khai báo ở `contracts/content.ts` (để `ui/ScriptCard` dùng được: `ui/` không import `modules/`). Bản cache `getCachedHomeData()` nằm ở `app/(khach)/home-data.ts` (sửa 29/11 theo review: luật ranh giới chặn `next/cache` trong `modules/`). Chỉ trả kịch bản `published`, sắp xếp `name`. Hàm thuần `selectHome(rows, featuredId)` trong `modules/content/service/home.ts` nhận mảng rows và trả cấu trúc trên (để unit test không cần DB).

- [ ] **Step 1:** `tests/unit/content-home.test.ts`: `selectHome` với 3 rows (1 `hidden`, 1 `draft`, 1 `published` là featured) → `scenarios.length === 1`, `featured.slug` đúng, `featured` cũng nằm trong `scenarios`; với featuredId trỏ kịch bản `hidden` → `featured === null`.
- [ ] **Step 2:** Chạy → FAIL.
- [ ] **Step 3:** Viết `selectHome`, repo `listScenariosWithGenres(tx)` (join `scenario_genres`, `genres`), `getHomeData()` dùng `withService` (trang công khai, dữ liệu đã lọc trong `selectHome`). Trong `app/(khach)/home-data.ts`: `getCachedHomeData()` gọi `getHomeData()` và bọc bằng `'use cache'` + `cacheTag('content')` (Cache Components đang bật trong `next.config.ts`); `page.tsx` gọi hàm này. Type `ScenarioCard` viết ở `contracts/content.ts`, `modules/content` re-export.
- [ ] **Step 4:** Chạy unit → PASS.
- [ ] **Step 5:** `tests/e2e/home.spec.ts` (Playwright, baseURL `http://localhost:3000`, DB `kbs-dev` đã seed): trang `/` có `h1` chứa `Kịch Bản Sát`, có đúng 6 phần tử `[data-testid="script-card"]`, card Niên Luân hiện chữ `Kịch bản top 1 suy luận logic` và `229.000đ`, `document.documentElement.lang === 'vi'`, không có lỗi console. Dùng `pnpm playwright test` với `webServer` chạy `pnpm build && pnpm start`.
- [ ] **Step 6:** Chạy → FAIL.
- [ ] **Step 7:** Viết `Header` (logo chữ X Kịch Bản Sát, nav: Khám phá, Tin tức, Về chúng tôi; nút Đặt lịch bên phải như DESIGN.md "Header"), `Footer` (hotline, giờ mở cửa từ `venue`), `ScriptCard` (`data-testid="script-card"`, ảnh `next/image` từ `coverUrl`, tên, lede, badge nếu có, giá định dạng `229.000đ` bằng `Intl.NumberFormat('vi-VN')` + `đ`, nút "Đọc hồ sơ" là link `/kich-ban/<slug>` dù trang đó chưa có), `(khach)/layout.tsx` gắn `.surface-paper`, `(khach)/page.tsx` là server component gọi `getHomeData()`.
- [ ] **Step 8:** Chạy e2e → PASS. Chạy Lighthouse local (`pnpm dlx @lhci/cli autorun --collect.url=http://localhost:3000`) ghi LCP và JS size vào commit message; chưa ép ngưỡng ở task này.
- [ ] **Step 9 (A-4):** `tests/e2e/privacy.spec.ts`: `/chinh-sach-bao-mat` trả 200, có `h1` `Chính sách bảo mật`, footer của `/` có link tới trang này. Chạy → FAIL.
- [ ] **Step 10:** Viết `app/(khach)/chinh-sach-bao-mat/page.tsx` (tĩnh, `metadata.title = 'Chính sách bảo mật'`) với 6 mục theo spec 7.2: dữ liệu thu (tên, SĐT, ghi chú, mã Messenger nếu khách nhắn Page), mục đích (giữ chỗ, nhắn lịch, cọc), nơi lưu và bên xử lý (Supabase Singapore, Cloudflare, Meta, eSMS), thời gian lưu (24 tháng sau ca rồi ẩn danh), cách yêu cầu xem hoặc xoá (hotline, Messenger), ngày cập nhật. Đầu trang ghi "Bản nháp, chờ quán duyệt" cho tới khi Nova duyệt nội dung. Thêm link vào `Footer`. Chạy e2e → PASS.
- [ ] **Step 11:** Commit `feat(content): home page from database, privacy page`.

---

### Task 7: Module `identity` — luật thuần (authorize, lockout, chuẩn hoá email)

**Files:**
- Create: `modules/identity/domain/authorize.ts`, `modules/identity/domain/lockout.ts`, `contracts/auth.ts`, `contracts/phone.ts`
- Test: `tests/unit/identity-domain.test.ts`, `tests/unit/contracts.test.ts`

**Interfaces:**
- Produces:
  - `type Role = 'admin' | 'page_duty' | 'gm'`; `type Principal = { staffId: string; active: boolean; roles: { role: Role; locationId: string | null }[] }`.
  - `authorize(p: Principal, action: Action, ctx?: { locationId?: string }): boolean` với `Action = 'portal.enter' | 'admin.enter'` (đợt 0; mở rộng sau). Luật: `active === false` → luôn false; `admin.enter` cần role `admin`; `portal.enter` cần ít nhất một role.
  - `nextLockoutState(s: LockoutState | null, now: Date, outcome: 'fail' | 'success'): LockoutState` với `LockoutState = { failedCount: number; windowStart: Date; lockedUntil: Date | null }`; hằng `LOCKOUT_MAX_FAILS = 10`, `LOCKOUT_WINDOW_MS = 15*60*1000`, `LOCKOUT_DURATION_MS = 15*60*1000`; `isLocked(s, now): boolean`.
  - `contracts/auth.ts`: `loginSchema = z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(8) })`.
  - `contracts/phone.ts`: `normalizeVnPhone(input: string): string | null` — bỏ khoảng trắng, dấu chấm, gạch; `+84x` → `0x`; hợp lệ khi đúng 10 số bắt đầu `0`, ngược lại `null`. (Dùng cho booking ở đợt 1; viết ở đây vì AC-01 và Global Constraints.)

- [ ] **Step 1:** Viết test: `authorize` 5 case (inactive admin → false; gm → portal true, admin false; admin → cả hai true; không role → portal false); `nextLockoutState`: 9 lần fail trong cửa sổ → chưa khoá, lần 10 → `lockedUntil = now + 15 phút`; fail sau khi cửa sổ 15 phút trôi → `failedCount` về 1; `success` → reset; `isLocked` đúng theo `lockedUntil`. `contracts`: `loginSchema.parse({email:' Admin@KBS.vn ',password:'12345678'}).email === 'admin@kbs.vn'`; `normalizeVnPhone('+84 912 345 678') === '0912345678'`, `('0912.345.678') === '0912345678'`, `('123') === null`, `('09123456789') === null`.
- [ ] **Step 2:** Chạy → FAIL.
- [ ] **Step 3:** Viết 4 file theo chữ ký trên.
- [ ] **Step 4:** Chạy → PASS. `pnpm lint` xác nhận `modules/identity/domain/*` không import gì ngoài TS.
- [ ] **Step 5:** Commit `feat(identity): authorize, lockout and auth contracts`.

---

### Task 8: Supabase Auth, session, `proxy.ts`

**Files:**
- Create: `modules/identity/domain/routes.ts`, `modules/identity/service/session.ts`, `modules/identity/repo/staff.ts`, `modules/identity/index.ts`, `lib/supabase/server.ts`, `lib/supabase/browser.ts`, `lib/supabase/proxy.ts`, `lib/auth/require-role.ts`, `proxy.ts`
- Test: `tests/unit/proxy-routes.test.ts`

**Interfaces:**
- Produces:
  - `getPrincipal(): Promise<Principal | null>` trong `modules/identity/service/session.ts`: lấy user qua `createServerSupabase().auth.getUser()` (import từ `lib/`, được phép), tìm `staff` theo `auth_user_id` qua `withUser`, trả `Principal` (roles từ `staff_roles`).
  - `requireRole(action: Action): Promise<Principal>` trong `lib/auth/require-role.ts` (vì cần `redirect` của Next): gọi `getPrincipal()` + `authorize()`; chưa đăng nhập → `redirect('/nhan-vien/dang-nhap?next=<path>')`, không quyền → `redirect('/nhan-vien?loi=khong-co-quyen')`.
  - `isProtectedPath(pathname: string): 'portal' | 'admin' | null` trong `modules/identity/domain/routes.ts` (thuần): `/admin*` → `'admin'`, `/nhan-vien*` trừ `/nhan-vien/dang-nhap` → `'portal'`.
  - `lib/supabase/server.ts`: `createServerSupabase()` dùng `@supabase/ssr` với cookie adapter của Next (đọc `cookies()`); `lib/supabase/browser.ts`: `createBrowserSupabase()`.

- [ ] **Step 1:** `tests/unit/proxy-routes.test.ts`: `isProtectedPath('/admin')==='admin'`, `('/admin/xuat-ca')==='admin'`, `('/nhan-vien')==='portal'`, `('/nhan-vien/dang-nhap')===null`, `('/')===null`, `('/kich-ban/nien-luan')===null`.
- [ ] **Step 2:** Chạy → FAIL.
- [ ] **Step 3:** Viết `routes.ts`, `proxy.ts` (export `proxy(request)`; nếu bản Next đang dùng vẫn gọi `middleware.ts`, dùng tên đó): làm mới session qua `createProxySupabase(request)` trong `lib/supabase/proxy.ts` (`proxy.ts` ở gốc không thuộc lớp nào nên luật ranh giới không ép được; quy ước: nó chỉ import từ `lib/` và `modules/*/index.ts`, không import `@supabase/ssr` trực tiếp) rồi `getUser()`, nếu `isProtectedPath` khác null và không có user → redirect `/nhan-vien/dang-nhap?next=<pathname>`; `matcher` loại `_next/static`, `_next/image`, `favicon.ico`, `covers/*`.
- [ ] **Step 4:** Viết `session.ts`, `repo/staff.ts` (`findStaffByAuthUser(tx, authUserId)` kèm roles), `index.ts` export `getPrincipal`, `requireRole`, `authorize`, `Role`, `Principal`, `Action`.
- [ ] **Step 5:** Chạy unit → PASS; `pnpm typecheck` sạch. Mở `/admin` khi chưa đăng nhập → bị chuyển về `/nhan-vien/dang-nhap?next=%2Fadmin`.
- [ ] **Step 6:** Commit `feat(identity): Supabase session, proxy protection`.

---

### Task 9: Đăng nhập portal, khoá tài khoản, bootstrap admin

**Files:**
- Create: `modules/identity/service/login.ts`, `modules/identity/repo/login-attempts.ts`, `app/(portal)/nhan-vien/dang-nhap/actions.ts`, `app/(portal)/nhan-vien/dang-nhap/page.tsx`, `app/(portal)/nhan-vien/dang-nhap/LoginForm.tsx`, `app/(portal)/nhan-vien/layout.tsx`, `app/(portal)/nhan-vien/page.tsx`, `app/(portal)/admin/layout.tsx`, `app/(portal)/admin/page.tsx`, `ui/ops.module.css` (port phần `.pa-card`, `.pa-field` từ `prototype/assets/portal-auth.js` sang biến token), `db/scripts/bootstrap-admin.ts`
- Test: `tests/integration/login.test.ts`, `tests/e2e/login.spec.ts`

**Interfaces:**
- Produces:
  - `attemptLogin(input: unknown): Promise<{ ok: true; principal: Principal } | { ok: false; error: string }>` trong `modules/identity/service/login.ts` (không redirect, không import Next). Luồng: parse `loginSchema` → nếu `isLocked` theo `login_attempts` (email_hash = sha256(email)) → error `'Tài khoản tạm khoá 15 phút vì đăng nhập sai nhiều lần.'` → `createServerSupabase().auth.signInWithPassword` → sai → `nextLockoutState('fail')`, error `'Email hoặc mật khẩu chưa đúng.'` → đúng → tìm staff; `active=false` hoặc không có staff → `signOut()` + error `'Tài khoản đã bị khoá. Liên hệ admin.'` → thành công → `nextLockoutState('success')`, ghi `audit_log(source 'portal', action 'login')`.
  - Server Action `login(prev: LoginState, formData: FormData): Promise<LoginState>` trong `app/(portal)/nhan-vien/dang-nhap/actions.ts`, `LoginState = { error?: string }`: gọi `attemptLogin`, `ok` → `redirect(next ?? '/nhan-vien')` (chỉ chấp nhận `next` bắt đầu bằng `/` và không bắt đầu `//`), ngược lại trả `{ error }`.
  - Server Action `logout()` cùng file: `signOut()` rồi `redirect('/')`.
  - Script `pnpm bootstrap-admin --email <e> --name <n>`: dùng service role tạo auth user (password ngẫu nhiên in ra một lần, `email_confirm: true`), insert `staff` + `staff_roles(admin, null)`. Idempotent theo email.
  - `app/(portal)/nhan-vien/layout.tsx` gọi `requireRole('portal.enter')`, gắn `.surface-ops`, hiện badge "Tên · Admin/Nhân viên" + nút Đăng xuất (như `.pa-session` của demo). `admin/layout.tsx` gọi `requireRole('admin.enter')`.
  - Trang placeholder: `/nhan-vien` tiêu đề `Ca của tôi`, `/admin` tiêu đề `Cần xử lý`, mỗi trang một đoạn "Sẽ có ở đợt 1".

- [ ] **Step 1:** `tests/integration/login.test.ts` (dùng `kbs-dev`, tạo user test qua service role trước, xoá sau; mock `lib/supabase/server` bằng client tạo từ `@supabase/supabase-js` với anon key để không cần cookie Next): gọi `attemptLogin` 10 lần sai → lần 11 với mật khẩu **đúng** vẫn trả error khoá; `login_attempts.locked_until` khác null. Case Review Focus 2: user đúng mật khẩu nhưng `staff.active=false` → error `'Tài khoản đã bị khoá. Liên hệ admin.'` và không có session.
- [ ] **Step 2:** Chạy → FAIL.
- [ ] **Step 3:** Viết `login.ts`, `login-attempts.ts` (`getLockout(tx, emailHash)`, `saveLockout(tx, emailHash, state)` qua `withService`), `bootstrap-admin.ts`.
- [ ] **Step 4:** Chạy integration → PASS. Chạy `pnpm bootstrap-admin --email <email của Nova> --name "Admin"` lên `kbs-dev`, lưu mật khẩu in ra.
- [ ] **Step 5:** `tests/e2e/login.spec.ts`: (a) vào `/admin` → redirect tới trang đăng nhập có `h1` `Đăng nhập`; (b) nhập email có khoảng trắng + chữ hoa của admin test (Review Focus 1) và mật khẩu đúng → URL thành `/admin`, thấy `h1` `Cần xử lý` và badge chứa `Admin`; (c) sai mật khẩu → thấy chữ `Email hoặc mật khẩu chưa đúng.`; (d) bấm Đăng xuất → về `/`. Thông tin đăng nhập test đọc từ `E2E_ADMIN_EMAIL`, `E2E_ADMIN_PASSWORD`.
- [ ] **Step 6:** Chạy → FAIL. Viết các trang và layout. Form dùng `useActionState`, input `autocomplete="username"` / `current-password`, lỗi trong `<p aria-live="polite">`, nút ≥ 44px.
- [ ] **Step 7:** Chạy e2e → PASS. Kiểm tra bằng tay trên viewport 375px.
- [ ] **Step 8:** Commit `feat(identity): portal login with lockout, admin bootstrap, portal shells`.

---

### Task 10: `/api/health`

**Files:**
- Create: `app/api/health/route.ts`, `modules/system/service/heartbeat.ts`, `modules/system/index.ts`
- Test: `tests/e2e/health.spec.ts`

**Interfaces:**
- Produces: `GET /api/health` → 200 `{ ok: true, db: 'ok', cronAt: string | null, version: string }` (`version` = `process.env.GIT_SHA ?? 'dev'`); DB lỗi → 503 `{ ok: false, db: 'error' }`. `getHeartbeat(key: 'cron.tick'): Promise<Date | null>` và `touchHeartbeat(key)` trong `modules/system` (upsert `system_heartbeat`). Route không cache: gọi `await connection()` (từ `next/server`) đầu handler. Không dùng `export const dynamic`: Next 16 với `cacheComponents: true` báo lỗi build khi gặp nó (review 29/11).

- [ ] **Step 1:** `tests/e2e/health.spec.ts`: `GET /api/health` trả 200, `ok === true`, `db === 'ok'`, header `cache-control` chứa `no-store`.
- [ ] **Step 2:** Chạy → FAIL. Viết route và module.
- [ ] **Step 3:** Chạy → PASS. Commit `feat(system): health endpoint`.

---

### Task 11: Cron tick và outbox drain tối thiểu

> **Quyết định review 10/12:** tách phần chạy và kiểm tra được tại máy khỏi cấu hình Cloudflare. Làm trước outbox/route/schema và contract; chờ tài khoản Cloudflare cho Wrangler, OpenNext bindings/cache, deploy và smoke test production. Trong cùng Task 11, `db/client.ts` phải tạo client theo từng invocation trên Workers (`prepare: true` với Hyperdrive, `prepare: false` cho pooler local); không bật query cache Hyperdrive ban đầu. Forward cả headers từ Supabase SSR `setAll`; đặt `connect_timeout=5`, log lỗi health; gộp thiết lập role/claims trong `withUser`; đặt cache rõ cho home data. Kiểm hỗ trợ OpenNext cho `cacheComponents`/`partialPrefetching`; tắt cờ không hỗ trợ. Revalidation dùng `revalidateTag('content', { expire: 0 })`.

**Files:**
- Create locally: `app/api/cron/tick/route.ts`, `app/api/revalidate/route.ts`, `modules/system/service/outbox.ts`, migration/schema updates
- Defer until Cloudflare account: `worker.ts`, `open-next.config.ts`, `wrangler.jsonc`, OpenNext bindings/cache and production smoke tests
- Test: `tests/integration/outbox.test.ts`, route tests; local `scheduled()` check when Wrangler config is available; production Cron smoke test in Task 13

**Interfaces:**
- Produces:
  - `POST /api/cron/tick` với header `Authorization: Bearer <CRON_SECRET>`; sai → 401. Đúng → `touchHeartbeat('cron.tick')`, `drainOutbox({ limit: 50 })`, trả `{ processed, failed }`.
  - `drainOutbox(opts): Promise<{ processed: number; failed: number }>`: claim một lô ngắn trong transaction (`FOR UPDATE SKIP LOCKED`), gán lease/token rồi commit; gọi handler **ngoài transaction**; hoàn tất/retry bằng transaction ngắn, chỉ khi claim token còn khớp. Event được giao theo **at-least-once**; handler nhận khóa idempotency ổn định từ event ID và provider phải dùng khóa đó khi hỗ trợ. Sau crash/lease hết hạn event được giao lại; gửi xong nhưng crash trước khi đánh dấu done có thể gửi lại nếu provider không hỗ trợ idempotency. Event lạ → `dead`; lỗi handler → retry với backoff 1, 5, 30, 120 phút rồi `dead` sau 5 lần. Đợt 0 đăng ký `'system.noop'`.
  - `enqueue(tx, type, payload)` để module khác dùng sau.
  - `worker.ts`: `scheduled()` gọi `/api/cron/tick` qua binding nội bộ `SELF.fetch(...)`, không public `APP_URL`; `ctx.waitUntil(...)`. Cron event kiểm tra local trước deploy; Task 13 smoke-test Cron Trigger production.
  - `wrangler.jsonc`: `name: kichbansat`, `main: .open-next/worker.js` (hoặc `worker.ts` theo hướng dẫn OpenNext bản đang dùng), `compatibility_flags: ["nodejs_compat"]`, `triggers.crons: ["*/5 * * * *", "30 23 * * *"]`, bindings `HYPERDRIVE`, internal self-service, `ASSETS`; disable Hyperdrive query caching initially; env `preview` và `production` với Hyperdrive id riêng; secrets `CRON_SECRET`, `SUPABASE_SERVICE_ROLE_KEY` đặt bằng `wrangler secret put`.
  - **Cache của OpenNext (A-1, spec 6.2):** `open-next.config.ts` dùng `defineCloudflareConfig` với incremental cache trên R2, tag cache trên D1 (hoặc Durable Object sharded nếu tài liệu bản đang dùng khuyên), queue trên Durable Object. Tên override và tên binding (hiện là `r2IncrementalCache`, `d1NextTagCache`, `doQueue`; binding `NEXT_INC_CACHE_R2_BUCKET`, `NEXT_TAG_CACHE_D1`, `NEXT_CACHE_DO_QUEUE`) lấy theo tài liệu `@opennextjs/cloudflare` bản đang cài, không chép mù. Mỗi env trỏ bucket `kbs-next-cache-*` và D1 `kbs-tag-cache-*` riêng (Task 0).
  - `POST /api/revalidate` với `Authorization: Bearer <CRON_SECRET>`: gọi `revalidateTag('content', { expire: 0 })`, trả `{ ok: true }`; sai → 401. Dùng cho test dưới đây và chạy sau `pnpm db:seed`; đợt 1 thay bằng nút "Đăng thay đổi".

- [ ] **Step 1:** `tests/integration/outbox.test.ts`: enqueue 3 event (`system.noop` ×2, `unknown.type` ×1) → event lạ `dead`; gọi drain song song trên 20 event, không event nào bị claim đồng thời; handler chạy ngoài transaction; lỗi retry đúng backoff; hết lease sau crash thì event chạy lại với cùng idempotency key; stale claim không thể ghi đè claim mới. `touchHeartbeat` gọi 2 lần song song không ném lỗi.
- [ ] **Step 2:** Chạy → FAIL. Viết `outbox.ts`, route.
- [ ] **Step 3:** Chạy → PASS.
- [ ] **Step 4:** `tests/e2e/cron.spec.ts`: POST không header → 401; đúng secret → 200 và sau đó `/api/health` có `cronAt` trong 10 giây gần nhất.
- [x] **Step 5 (local only):** `opennextjs-cloudflare build` và `wrangler dev`; `/api/health` trả `db: ok`, trang chủ và các trang công khai smoke-test trả 200. Cron `scheduled()` với lịch `*/5 * * * *` → service binding → `/api/cron/tick` trả `outcome: ok`, `cronAt` cập nhật; request thiếu token vào Cron/revalidate trả 401, token local vào revalidate trả 200. Queue Durable Object không chạy trong local preview; cần kiểm chứng trên Worker thật.
- [ ] **Step 6:** `tests/e2e/revalidate.spec.ts` (chạy với `E2E_BASE_URL`, ở bước này là `http://localhost:8787` của `wrangler dev`; Task 13 chạy lại trên URL preview): đọc tên Niên Luân trên `/`; đổi `scenarios.name` của nó trong DB qua `withService`; tải lại `/` → **vẫn tên cũ** (đang cache); `POST /api/revalidate` có secret; tải lại `/` → tên mới; cuối test trả tên cũ và revalidate lần nữa. Thêm case POST không secret → 401.
- [x] **Step 7 (local fallback):** OpenNext 1.20.20 cảnh báo Cache Components chưa hỗ trợ đầy đủ; đã tắt `cacheComponents`/`partialPrefetching`, chuyển cache DB công khai sang `unstable_cache` 24 giờ + tag `content`. Lý do và giới hạn ghi tại `docs/notes/opennext-issues.md`. Build/preview đã qua; test end-to-end xuất bản → làm mới cache vẫn cần chạy.
- [ ] **Step 8:** Local core checks pass. Commit `feat(system): cron tick and leased outbox core`; Worker/OpenNext deployment artifacts hoàn tất sau khi có Cloudflare account.

---

### Task 12: CI (GitHub Actions)

> **Quyết định review 10/12:** mở rộng `vitest.config.ts` và `playwright.config.ts` hiện có, không viết lại. Thiếu DB: local integration skip; same-repo CI fail sớm khi thiếu secrets; PR fork skip job cần secrets kèm thông báo rõ. `MIGRATION_DATABASE_URL` bắt buộc, không fallback sang `DATABASE_URL`. JS ngân sách giữ 100 KB: Task 12 phải giảm JS trước khi bật Lighthouse gate; đo JS tách khỏi ảnh/font. Build CI cần DB secret.

**Files:**
- Create: `.github/workflows/ci.yml`, `lighthouserc.json`; Modify: `vitest.config.ts` (tách project `unit`/`integration`), `playwright.config.ts` (giữ `vi-VN`, webServer, tuần tự DB)

**Interfaces:**
- Produces: workflow `ci` chạy trên PR và `main`: `pnpm install --frozen-lockfile` → `typecheck` → `lint` → `vitest run --project unit` → `vitest run --project integration` (secret `DATABASE_URL` của `kbs-dev`, `SUPABASE_*`) → `next build` → `playwright test` (webServer `next start`, secrets `E2E_ADMIN_*`) → `lhci autorun` với assertions: `categories:performance >= 0.9`, `largest-contentful-paint <= 2500` ms (mobile), `total-byte-weight` JS ≤ 100 KB nén (cấu hình `budgets` trong `lighthouserc.json`). Thêm bước `pnpm audit --audit-level high`.

- [x] **Step 1 (phần cục bộ):** Vitest có project `unit`/`integration`; local thiếu DB thì integration skip theo từng suite, CI nội bộ validate secrets và fail sớm, fork PR bỏ qua job cần secrets kèm thông báo. Playwright giữ `vi-VN`, webServer và chỉ một worker để tránh đua DB.
- [x] **Step 2 (phần cục bộ):** `.github/workflows/ci.yml` chạy local checks, integration, production build, OpenNext Cloudflare build + Wrangler dry-run và e2e; cache pnpm store và Playwright browsers. Chưa thêm Lighthouse config/gate vì bundle chưa đạt ngưỡng. CI có preflight schema read-only; không tự áp migration vào DB; `kbs-dev` cần được cập nhật schema trước để test integration.
- [ ] **Step 3:** Tối ưu bundle JavaScript thực tế xuống ≤100 KB nén trước khi bật Lighthouse gate. Đo 11/12 sau OpenNext: trang chủ 143.0 KiB gzip, 404 141.6 KiB. Analyzer xác nhận initial client graph 258.7 KiB, trong đó Next.js chiếm 245.0 KiB; app code khoảng 14 KiB. Ngưỡng chưa đạt; không nới gate. Cần quyết định có đổi kiến trúc web khách hay giữ Next.js và điều chỉnh tiêu chí sau khi đo Lighthouse thật.
- [ ] **Step 4:** Commit `ci: typecheck, lint, tests, build, lighthouse budgets`.

---

### Task 13: Deploy lên Cloudflare Workers và migration prod

**Files:**
- Create: `.github/workflows/deploy.yml`
- Modify: `wrangler.jsonc` (env), `README.md` (mục Deploy)

**Interfaces:**
- Produces:
  - Job `preview` (trên PR): `drizzle-kit migrate` lên `kbs-dev` → `opennextjs-cloudflare build` → `wrangler versions upload --env preview` → comment URL preview vào PR.
  - Job `production` (push `main`, environment `production` có "required reviewers" = Nova): `drizzle-kit migrate` lên `kbs-prod` → build → `wrangler deploy --env production`; `GIT_SHA` truyền vào build.
  - Tên miền: `kichbansat.vn` (hoặc tên Nova mua) gắn vào Worker production qua Workers Custom Domain (Cloudflare tự tạo bản ghi DNS và chứng chỉ; luôn đi qua proxy, spec 6.2 bản 29/11). Không thêm Cache Rule cache HTML.

- [ ] **Step 1:** Viết `deploy.yml`; dùng `cloudflare/wrangler-action`. Secrets theo environment từ Task 0.
- [ ] **Step 2:** Mở PR → có URL preview; mở URL, `/` hiện 6 card, đăng nhập `/admin` được với admin dev; chạy `tests/e2e/revalidate.spec.ts` với `E2E_BASE_URL=<URL preview>` → PASS (chứng minh cache OpenNext chạy trên Workers thật, không chỉ `wrangler dev`).
- [ ] **Step 3:** Merge `main` → Nova duyệt environment → prod deploy. Chạy `pnpm bootstrap-admin` với `DATABASE_URL`/`SUPABASE_*` của `kbs-prod` **từ máy Nova**, rồi `pnpm db:seed` lên prod.
- [ ] **Step 4:** `curl https://<domain>/api/health` → 200; sau 5 phút `cronAt` cập nhật (Cron Trigger thật chạy). Trong Cloudflare dashboard → Workers → Logs thấy request.
- [ ] **Step 5:** Ghi mục "Deploy" vào README: cách rollback (`wrangler rollback` hoặc "Deployments → Rollback" trên dashboard), cách xoay `CRON_SECRET`.
- [ ] **Step 5b:** Báo Nova: `https://<domain>/chinh-sach-bao-mat` đã chạy, có thể nộp Meta App Review (Task 0 bước 5).
- [ ] **Step 6:** Commit `ci: preview and production deploy to Cloudflare Workers`.

---

### Task 14: Backup hằng đêm lên R2

**Files:**
- Create: `.github/workflows/backup.yml`, `docs/runbooks/khoi-phuc-backup.md`

**Interfaces:**
- Produces: workflow chạy `0 19 * * *` UTC (02:00 VN): `pg_dump --format=custom` `kbs-prod` (dùng session pooler port 5432 hoặc direct) → `aws s3 cp` lên `s3://kbs-backups/prod/<YYYY-MM-DD>.dump` với endpoint R2; bước cuối xoá file cũ hơn 30 ngày. Thất bại → workflow fail → GitHub gửi email cho Nova (đợt 1 nối Telegram).

- [ ] **Step 1:** Viết workflow; chạy bằng `workflow_dispatch` một lần, thấy file trong R2.
- [ ] **Step 2:** Viết runbook: tải dump về, `pg_restore --clean --if-exists` vào `kbs-dev`, chạy `/api/health` và đăng nhập để xác nhận. Thực hiện thật một lần vào `kbs-dev` và ghi ngày vào runbook.
- [ ] **Step 3:** Commit `ops: nightly pg_dump to R2 with restore runbook`.

---

### Task 15: Sentry client, header bảo mật, kiểm tra cuối đợt

**Files:**
- Modify: `next.config.ts` (headers), `app/layout.tsx`
- Create: `instrumentation-client.ts` (Sentry browser), `docs/notes/dot-0-ket-qua.md`
- Test: `tests/e2e/headers.spec.ts`

**Interfaces:**
- Produces: header trên mọi response: `Strict-Transport-Security: max-age=63072000; includeSubDomains`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()`, `X-Frame-Options: DENY`. CSP để plan module content (spec 7.3) vì phụ thuộc cách nhúng ảnh/Turnstile. Sentry chỉ browser (`@sentry/nextjs` phần client, DSN qua `NEXT_PUBLIC_SENTRY_DSN`, `tracesSampleRate 0`).

- [ ] **Step 1:** `tests/e2e/headers.spec.ts`: GET `/` có đủ 5 header trên với giá trị đúng.
- [x] **Step 2:** Thêm `headers()` vào `next.config.ts`; thêm Sentry client trong `instrumentation-client.ts`, chỉ khởi tạo khi có `NEXT_PUBLIC_SENTRY_DSN`.
- [ ] **Step 3:** Chạy → PASS. Ném lỗi thử ở một nút tạm trên `/nhan-vien` → thấy trong Sentry; gỡ nút.
- [ ] **Step 4:** Viết `docs/notes/dot-0-ket-qua.md`: URL prod, số Lighthouse, thời gian response `/api/health` từ VN (dùng `curl -w '%{time_total}'` 5 lần), các giới hạn OpenNext gặp phải, mục nào của spec 9 đợt 0 chưa làm.
- [ ] **Step 5:** Commit `feat: security headers, client Sentry, phase 0 report`.

**Cập nhật 12/12/2026:** Sentry 11.27.0 chỉ chạy phía trình duyệt; tắt thu thập user info, cookie, HTTP headers/body, query params và stack variables. Các error boundary khách/portal/site gọi `captureException`. SDK chưa gửi sự kiện vì chưa có Sentry project/DSN. Unit test, TypeScript, ESLint các file liên quan và `drizzle-kit check` đã qua ở lượt trước. Follow-up: OAuth MCP và Wrangler CLI xác thực được; `pnpm cf:build` cùng Wrangler dry-run qua, và Worker preview hiện có trả 200 cho `/`, `/kich-ban`, `/co-so`, `/dat-lich`, `/tin-tuc`, `/api/health` (`db: ok`). Supabase dev hiện truy cập được nhưng schema thiếu migration 0030–0032; chưa chạy lại integration/E2E. R2 chưa bật, D1/Hyperdrive chưa tạo; chưa deploy hoặc đổi dịch vụ từ lượt này.

---

## Sau đợt 0

Mỗi module đợt 1 có plan riêng, viết sau khi đợt 0 chạy thật (khi đó plan tham chiếu được file thật):
1. `content` đọc + web khách tĩnh (kịch bản, trang con cơ sở `/co-so/[slug]`, tin tức, trang tĩnh, meta chia sẻ)
2. `booking` domain + `/dat-lich` + lịch mở bán (slot template)
3. `deposit` + Telegram `/xn`
4. `sessions` 5 điều kiện + Cần xử lý + Xuất ca
5. `notifications` outbox handlers + Messenger 1-1 + SMS
6. `content` sửa tại chỗ + nháp/đăng + media (photon WASM hoặc Cloudflare Images)
7. `integrations/sheets`
