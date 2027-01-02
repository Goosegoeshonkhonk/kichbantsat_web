# X Kịch Bản Sát · hướng dẫn cho Claude

@AGENTS.md

Trả lời và viết tài liệu bằng tiếng Việt. Giao diện chỉ tiếng Việt, câu chữ lấy từ prototype (`prototype/demo-v2.html`).

## Đọc trước khi làm

1. `docs/tong-quan-he-thong.md`: hiện trạng, cấu trúc, kiến trúc, vận hành, sự cố thường gặp, việc còn lại. Cài máy và kiến thức Supabase: `docs/notes/dot-0-kien-thuc.md` (trạng thái trong đó đã cũ).
2. Đang ở M8 · Ra mắt: mục 10 của file tổng quan. Lộ trình: `docs/superpowers/plans/2026-11-29-lo-trinh-hoan-thien-website.md`.
3. Nguồn sự thật: thiết kế kỹ thuật `docs/superpowers/specs/2026-11-16-kien-truc-ky-thuat-design.md`, spec nghiệp vụ `spec-v0.1.md`, `PRODUCT.md`, `DESIGN.md`.
4. Mỗi quyết định lệch plan ghi vào `docs/notes/dot-0-so-quyet-dinh.md` (dạng `Ruling: quyết định — lý do — cái giá nếu sai`).

## Quy ước bắt buộc

- Ranh giới module (spec 4.2) do `eslint.config.mjs` ép; `pnpm lint` phải sạch. `modules/*` không import `next/*`; `modules/*/domain` là TypeScript thuần; chỉ `lib/` (và `app/` cho `next/*`) chạm `next/headers`, `@supabase/ssr`.
- Mọi page, Server Action, route handler của `/nhan-vien` và `/admin` tự gọi `requireRole()` (trong `<Suspense>`); layout gate không đủ.
- Dữ liệu theo người dùng qua `withUser`; `withService` chỉ cho cron, webhook, tạo tài khoản, trang công khai tự lọc.
- Bảng mới: bật RLS, `grant` tường minh (theo cột nếu có cột nhạy cảm), policy trong cùng migration. Migration đã áp thì không sửa, viết migration mới.
- Next 16 + Cache Components: đọc cookie/header/searchParams trong `<Suspense>`; không `export const dynamic|revalidate`, dùng `connection()` / `cacheLife()`; cache chỉ ở `app/`.
- TDD: test đỏ đúng lý do trước, rồi mới viết code. Test ghi vào DB dev dùng chung phải tự dọn.
- Không bao giờ in, commit hay gửi qua chat giá trị trong `.env.local` (repo public).

## Môi trường

- Dự án ở `~/Code/Kichbantsat_web`. Không làm trong `~/Documents/Kichbantsat_web` (bản cũ, bị iCloud gỡ file).
- `gh` và `git push` chạy trong terminal của máy (đã đăng nhập), không chạy được trong sandbox.
- Server preview của app không đọc được thư mục ngoài quyền; chạy `pnpm dev` / `pnpm start` trong tab terminal rồi mở `http://localhost:3000` bằng browser pane.
- Lệnh: `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm exec playwright test`, `pnpm drizzle-kit migrate`, `pnpm db:seed`, `pnpm bootstrap-admin --email … --name …`.
