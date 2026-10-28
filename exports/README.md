# Kịch bản sát · bản xuất local (14/10/2026)

Các artifact trên claude.ai đã được xoá theo yêu cầu. Mọi thứ nằm trong thư mục này.

## File chính (thư mục gốc)

| File | Là gì | Từng là artifact |
|---|---|---|
| `demo-v2.html` | Demo tương tác mới nhất: web khách, portal nhân viên, admin (cần thư mục `assets/`; bản một file ở `exports/kichbansat-prototype.html`) | claude.ai/artifact/R95CPzLng5Sq4j1DR6mMwJ (bản 25) |
| `flow.html` | 7 sơ đồ vận hành (kiến trúc, luồng khách, vòng đời ca, vai trò, nhắc lịch, sau ca, tự động hoá) | claude.ai/artifact/SETnVDFoHnTS7KaG4n89xd |
| `prototype-v0.1.html` | Prototype review spec, 15 màn, có bảng coverage và câu hỏi mở | claude.ai/artifact/LB5VBCubjX6JBErYQmsxUh |
| `demo-v1.html` | Demo đầu tiên, đã bị thay bởi demo-v2 | claude.ai/artifact/ShGnUj6zMxf8YHjZSdhmaP |
| `spec-v0.1.md` | Spec nghiệp vụ, data model, BR, AC | |
| `PRODUCT.md`, `DESIGN.md` | Sự thật sản phẩm và hệ thiết kế | |

## Thư mục phụ

- `exports/artifacts-live/`: bản live tải về trước khi xoá, giữ nguyên như trên server (kể cả tên trang bị một phiên khác đổi). Nội dung trùng file gốc, chỉ khác tên trang và khung bọc.
- `assets/`: poster menu gốc và 6 ảnh bìa kịch bản + banner nhóm đã cắt.
- `.impeccable/`: brief bề mặt, design.json, ảnh review, các bản demo cũ.
- `.claude/`: nguồn build của prototype-v0.1 (`build.py`, `screens.html`).

## Mở file

Mở trực tiếp bằng trình duyệt là xem được. Nếu font hoặc JS không chạy, chạy server tĩnh:

```bash
cd ~/Documents/Kichbantsat_web && python3 -m http.server 8765
```

Rồi vào `http://localhost:8765/demo-v2.html`.

## Ghi chú

- Trước khi xoá, cả 4 artifact đã bị một phiên khác đổi tên trang sang tên không liên quan. File gốc trong thư mục này đã được trả tên đúng.
- `flow.html` local mới hơn bản live (có mục 7 Tự động hoá).

## Prototype một file (25/10/2026)

`exports/kichbansat-prototype.html` là bản đóng gói của `demo-v2.html`: mọi CSS, JS và ảnh nằm sẵn trong một file (khoảng 2,4 MB). Bấm đúp để mở bằng Chrome, Safari hoặc Edge, không cần server và không cần thư mục `assets/`. Font Barlow Condensed, Be Vietnam Pro và JetBrains Mono tải từ Google Fonts khi có mạng; mất mạng thì trang dùng font dự phòng.

Dữ liệu demo (thành phố đã chọn, chỗ đang giữ, bản nháp chỉnh sửa, thông tin quán) lưu trong trình duyệt đang mở file. Muốn về trạng thái gốc: vào Admin → Nội dung web → "Khôi phục nội dung gốc", hoặc xoá dữ liệu trang trong trình duyệt.

Đóng gói lại sau khi sửa demo: chạy `python3 scripts/bundle-prototype.py`. Bản một file luôn được dựng lại từ `demo-v2.html` và `assets/`.
