# X Kịch Bản Sát · web và hệ vận hành

**Mục tiêu hiện hành · 13/12/2026** — [Sẵn sàng lên production, ưu tiên UI trên điện thoại](docs/superpowers/plans/2026-12-13-san-sang-production.md). Khách thấy Mới ra, Đang hot và Dễ nhập môn trước. Admin quản lý tiêu điểm, banner và popup theo lịch. Nhân viên ghim “Ca của tôi” trên điện thoại. Kế hoạch này bổ sung các tiêu chí ra mắt M2–M8.

Web cho quán board game nhập vai kịch bản: web khách (khám phá kịch bản, đặt lịch, giữ chỗ qua Messenger/Zalo), portal nhân viên và admin (hàng đợi, xuất ca, lịch rảnh, sửa nội dung trực tiếp trên web).

Repo gồm hai phần:
- **Bản thật** (thư mục gốc): app Next.js đang xây theo lộ trình trong `docs/superpowers/plans/`.
- **Prototype** (`prototype/`): bản demo đã chốt UI/UX. Dữ liệu, ảnh minh hoạ, đánh giá và tài khoản đều là mẫu, lưu trong trình duyệt. Không dùng cho vận hành thật.

## Bản thật

**Đọc trước:** [`docs/tong-quan-he-thong.md`](docs/tong-quan-he-thong.md): hiện trạng, cấu trúc, kiến trúc, vận hành và việc còn lại. Cài máy lần đầu: [`docs/notes/dot-0-kien-thuc.md`](docs/notes/dot-0-kien-thuc.md).

Trạng thái 31/12/2026: code M2–M7 và bản nhập vai đã vào `main`. Production chạy tại [kichbansat.vn](https://kichbansat.vn), deploy từ máy Nova bằng `pnpm deploy:production`; bản demo vẫn chạy trên Workers Free (`pnpm deploy:preview`). Workflow deploy và backup hằng đêm trên GitHub chưa bật: làm theo [`docs/runbooks/trien-khai-production.md`](docs/runbooks/trien-khai-production.md) (tài khoản, secret, tên miền, rollback) và [`docs/runbooks/khoi-phuc-backup.md`](docs/runbooks/khoi-phuc-backup.md) (backup hằng đêm, khôi phục).

Xem [tiến độ kỹ thuật và các phụ thuộc](docs/superpowers/plans/2026-11-29-lo-trinh-hoan-thien-website.md) và [bảng kiểm nội dung thật](docs/notes/noi-dung-ra-mat.md). Chưa mở bán thật: web chưa có ca nào để khách đặt.

Cần Node 20 trở lên, pnpm, và `.env.local` (chép từ `.env.example`, trỏ tới Supabase dev). Để thư mục dự án ngoài `~/Documents` và `~/Desktop` nếu hai thư mục đó đồng bộ iCloud.

```bash
pnpm install
```

```bash
pnpm dev
```

Rồi mở `http://localhost:3000` (portal: `/nhan-vien/dang-nhap`). Các lệnh kiểm tra: `pnpm lint` (gồm luật ranh giới module), `pnpm typecheck`, `pnpm test` (gồm test tích hợp trên database dev), `pnpm exec playwright test`, `pnpm build`. Database: `pnpm drizzle-kit migrate`, `pnpm db:seed`, `pnpm bootstrap-admin --email … --name …`.

### Preview Cloudflare và upload ảnh local

Luồng upload ảnh cần chạy app và Worker xử lý ảnh ở hai terminal. `pnpm media:dev` chạy Worker ở cổng 8788; `pnpm cf:build && pnpm cf:preview` chạy website ở cổng 8787. Với preview này, các biến máy chủ dùng bởi Worker phải có trong `.dev.vars` ở thư mục gốc; Worker ảnh dùng `workers/media-processor/.dev.vars`. Chép `.dev.vars.example` thành `.dev.vars` ở thư mục gốc, điền các giá trị từ `.env.local`; chép `workers/media-processor/.dev.vars.example` thành `workers/media-processor/.dev.vars` và dùng chung `MEDIA_PROCESSOR_SECRET`. Không commit hai tệp `.dev.vars`. Preview kết nối Supabase dev, vì vậy chỉ dùng ảnh thử nghiệm và dọn sau khi kiểm tra.

Cấu trúc thư mục và luật import giữa các lớp (`app/`, `modules/`, `lib/`, `db/`, `integrations/`, `ui/`, `contracts/`): xem thiết kế kỹ thuật mục 4.2. Luật được ép bằng `eslint-plugin-boundaries` trong `eslint.config.mjs`.

## Mở prototype

- **Một file, không cần cài gì:** mở `prototype/exports/kichbansat-prototype.html` bằng Chrome, Safari hoặc Edge.
  - Vào thẳng admin: thêm `#/admin/queue` vào cuối đường dẫn.
  - Tài khoản admin mẫu hiện trên màn đăng nhập của portal; đổi mật khẩu sau khi vào.
- **Bản nguồn:** `prototype/demo-v2.html` + thư mục `prototype/assets/`, cần server tĩnh:
  ```bash
  python3 -m http.server 8765 --directory prototype
  ```
  rồi mở `http://localhost:8765/demo-v2.html`.
- **Đóng gói lại một file** sau khi sửa nguồn:
  ```bash
  python3 prototype/scripts/bundle-prototype.py
  ```

## Tài liệu

| File | Nội dung |
|---|---|
| `docs/tong-quan-he-thong.md` | Đọc đầu tiên: hệ thống gồm gì, chạy thế nào, vận hành ra sao, còn việc gì |
| `spec-v0.1.md` | Spec nghiệp vụ: kiến trúc, data model, luật (BR), thuật ngữ (mục 1.5) |
| `docs/superpowers/specs/2026-11-16-kien-truc-ky-thuat-design.md` | Thiết kế kỹ thuật bản thật: module, hiệu năng, bảo mật, hosting (đã duyệt 16/11/2026, phương án H-1) |
| `docs/superpowers/plans/2026-11-29-lo-trinh-hoan-thien-website.md` | Lộ trình từ prototype tới ra mắt: các mốc M0–M8, việc của chủ dự án, checklist ra mắt |
| `docs/superpowers/plans/2026-11-16-dot-0-nen-tang.md` | Plan triển khai Đợt 0: repo, DB, auth, trang chủ thật, cron, CI, deploy Cloudflare Workers, backup |
| `docs/notes/dot-0-kien-thuc.md` | Kiến thức Đợt 0: cách cài, biến môi trường, quy ước, kiến thức Supabase và công cụ. Phần trạng thái đã cũ |
| `docs/notes/dot-0-so-quyet-dinh.md` | Sổ quyết định Đợt 0: từng quyết định lệch plan kèm lý do, bằng chứng kiểm tra, kết quả hai lượt review |
| `CLAUDE.md`, `AGENTS.md` | Hướng dẫn cho AI làm việc trên repo (AGENTS.md do Next.js sinh) |
| `PRODUCT.md` | Người dùng, mục tiêu, nguyên tắc sản phẩm |
| `DESIGN.md` | Hệ thiết kế và nhật ký quyết định theo từng đợt |
| `prototype/flow.html` | Sơ đồ vận hành |
| `prototype/prototype-v0.1.html` | Prototype review spec (15 màn, câu hỏi mở) |
| `prototype/.impeccable/critique/` | Các lần chấm thiết kế (điểm theo heuristic Nielsen) |

Bản thật: một app Next.js trên Cloudflare Workers + Supabase (Postgres, Auth, Storage), phương án hosting H-1, không dùng Directus. Xem thiết kế kỹ thuật ở trên; phần kiến trúc trong `spec-v0.1.md` mục 2 đã cũ.
