---
version: 1
slug: "demo-v2-html"
primary_target: "demo-v2.html"
related_targets: ["demo-v1.html"]
---

# Surface brief: web khách (demo-v2.html)

Scope: luồng khách từ trang kịch bản tới nhóm chat của ca. Visitor mode: Persuade (trang kịch bản và bước chọn giờ), chuyển sang Operate ở form và chat. Portal nhân viên nằm ngoài world này: trung tính, hệ chữ hệ thống, ưu tiên đọc.

Audience: khách 18–30 trên điện thoại buổi tối, đến từ Facebook/TikTok. Job: biết cuối tuần còn chỗ cho nhóm mình không và giữ chỗ trong một phút. Action: Giữ chỗ → Vào nhóm Messenger. Proof: khung giờ in lại theo số người; nhóm đang gom thấy được. Constraints: không ảnh thật, không logo, tên tạm; SĐT bắt buộc; không tự huỷ chỗ.

## Direction contract

THESIS: Khung giờ là một dòng điện tín: ngắn, có dấu, tính theo đầu người như điện tín tính theo chữ. Từ chối hero ảnh tối + serif đỏ máu + 3 thẻ bo góc của mọi quán cùng loại.

OWN-WORLD: Nền đêm xanh đen (#0B1020) của phòng bưu điện khuya; tờ điện tín giấy kem (#F1E6C8) đục lỗ hai mép, chữ gõ máy mono cho các dòng điện tín, sans hiện đại cho mọi chữ thân; mực dấu tím (#4B3FB5) cho trạng thái thường, dấu đỏ (#B5321F) cho ĐÃ CỌC / GIỮ CHỖ, đồng thau (#C89B3C) cho viền quầy và số. Dấu cao su xoay lệch 2–4°, mực không đều. Màu là tờ giấy, không phải nhãn: kem = chờ, có dấu đỏ = đã cọc, xám = huỷ.

STORY: Khách hiểu đây là quán trinh thám có ca cuối tuần; tin rằng nhóm mình có chỗ vì tờ điện tín in lại đúng số người; giữ chỗ bằng con dấu rồi vào nhóm chat để cọc.

FIRST VIEWPORT (điện thoại 390): Thanh trên mảnh: tên quán gõ máy + giờ bưu điện. Tờ điện tín chiếm 70% màn: dòng đầu "ĐIỆN TÍN · QUẬN 1 · 18.10", tên kịch bản in dấu lớn, 3 dòng meta gõ máy (180 PHÚT STOP 5-7 NGƯỜI STOP 150.000Đ/NGƯỜI). Ngay dưới, ô SỐ NGƯỜI là phần tử to nhất (stepper 56px). Dưới đó các dòng khung giờ, mỗi dòng 32 ký tự kết bằng dấu. Chân tờ: con dấu đỏ GIỮ CHỖ là nút chính. Desktop: tờ điện tín giữ bề ngang 640, quầy gỗ hai bên, phần "Nhóm đang gom" là xấp điện tín nhỏ bên phải.

FORM: Quầy điện tín đêm, vị trí 5 trên danh sách 7 (1 Vé rạp đêm, 2 Bảng điều tra dây đỏ, 3 Hồ sơ vụ án, 4 Phòng thẩm vấn, 5 Quầy điện tín đêm, 6 Báo chiều 1932, 7 Ngõ đèn lồng). Seed key b2c3b09b, assigned index 5, mode persuade, code-led (không có image generation).

Signature interaction: đổi SỐ NGƯỜI → mọi dòng khung giờ "in lại" bằng hiệu ứng gõ máy từng ký tự (120ms/dòng, stagger), dấu cuối dòng đóng xuống với scale 1.15→1 và xoay lệch; dòng sắp đủ nhóm nhấp nháy hổ phách một nhịp trước khi đổi dấu. Motion grammar: gõ máy (steps), dấu đóng (ease-out mạnh), giấy trượt (translateY ngắn). Reduced motion: tắt gõ máy, giữ dấu.

Raises (named): split-flap → bảng sống cột cố định; Miura → một ô kéo cả tờ; algorave → báo trước khi đổi; zine → màu ở tờ giấy; screenprint → dấu chồng dấu đọc được cả hai; coil → thước đo 32 ký tự.

Honest risk: trang phục cổ trang nếu mono phủ hết; chữ thân phải là sans. Chat Messenger mô phỏng giữ ngôn ngữ Messenger thật (bong bóng xanh) để không giả vờ là điện tín.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance.

Unresolved: mức cọc (GAP-06), khách không dùng Messenger (GAP-07), câu chữ mẫu tin (GAP-18).
