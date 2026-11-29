# X Kịch Bản Sát · web và hệ vận hành (prototype)

Prototype tương tác cho quán board game nhập vai kịch bản: web khách (khám phá kịch bản, đặt lịch, giữ chỗ qua Messenger/Zalo), portal nhân viên và admin (hàng đợi, xuất ca, lịch rảnh, sửa nội dung trực tiếp trên web).

Đây là **bản demo**: dữ liệu, ảnh minh hoạ, đánh giá và tài khoản đều là mẫu, lưu trong trình duyệt. Không dùng cho vận hành thật.

## Mở nhanh

- **Một file, không cần cài gì:** mở `exports/kichbansat-prototype.html` bằng Chrome, Safari hoặc Edge.
  - Vào thẳng admin: thêm `#/admin/queue` vào cuối đường dẫn.
  - Tài khoản admin mẫu hiện trên màn đăng nhập của portal; đổi mật khẩu sau khi vào.
- **Bản nguồn:** `demo-v2.html` + thư mục `assets/`, cần server tĩnh:
  ```bash
  python3 -m http.server 8765
  ```
  rồi mở `http://localhost:8765/demo-v2.html`.
- **Đóng gói lại một file** sau khi sửa nguồn:
  ```bash
  python3 scripts/bundle-prototype.py
  ```

## Tài liệu

| File | Nội dung |
|---|---|
| `spec-v0.1.md` | Spec nghiệp vụ: kiến trúc, data model, luật (BR), thuật ngữ (mục 1.5) |
| `docs/superpowers/specs/2026-11-16-kien-truc-ky-thuat-design.md` | Thiết kế kỹ thuật bản thật: module, hiệu năng, bảo mật, hosting (đã duyệt 16/11/2026, phương án H-1) |
| `docs/superpowers/plans/2026-11-29-lo-trinh-hoan-thien-website.md` | Lộ trình từ prototype tới ra mắt: các mốc M0–M8, việc của chủ dự án, checklist ra mắt |
| `docs/superpowers/plans/2026-11-16-dot-0-nen-tang.md` | Plan triển khai Đợt 0: repo, DB, auth, trang chủ thật, cron, CI, deploy Cloudflare Workers, backup |
| `PRODUCT.md` | Người dùng, mục tiêu, nguyên tắc sản phẩm |
| `DESIGN.md` | Hệ thiết kế và nhật ký quyết định theo từng đợt |
| `flow.html` | Sơ đồ vận hành |
| `prototype-v0.1.html` | Prototype review spec (15 màn, câu hỏi mở) |
| `.impeccable/critique/` | Các lần chấm thiết kế (điểm theo heuristic Nielsen) |

Bản thật: một app Next.js trên Cloudflare Workers + Supabase (Postgres, Auth, Storage), phương án hosting H-1, không dùng Directus. Xem thiết kế kỹ thuật ở trên; phần kiến trúc trong `spec-v0.1.md` mục 2 đã cũ.
