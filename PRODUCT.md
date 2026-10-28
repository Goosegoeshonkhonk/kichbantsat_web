# Product

## Current brief — 2026-10-15

This section supersedes conflicting early-demo assumptions below. The current working prototype is `demo-v2.html`. X Kịch Bản Sát hosts diverse genres: playful mechanics, deduction, horror, roleplay, Japanese/Chinese historical worlds, supernatural stories and romance. The brand is not exclusively detective-themed. The user shared https://www.facebook.com/kichbansat as the current venue reference.

The customer site now includes Home, a purely informational script library and script details, a separate booking flow, illustrated news/articles, guides, venue information and booking lookup. Discovery must not depend on party size or availability. Booking owns city, facility, group size, format, date and time. Customers see facilities; room allocation belongs to operations. The user requested Hà Nội, TP.HCM, Hải Phòng and Bắc Ninh in city selection; prototype branch labels and schedules still require verified content integration.

The requested creative direction is distinctive and expressive, with meaningful animation and poster imagery. The current reviewable proposal is a theatre programme opening into multiple worlds, using X/red/ink/ivory as the shared venue frame. The user broadened the earlier detective-board direction to avoid excluding emotional, humorous and historical genres.

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Demo: một file HTML tĩnh (`demo-v1.html`) publish dưới dạng Claude artifact, không framework. Sản phẩm thật (đã chốt trong spec-v0.1.md): Next.js trên Vercel cho web khách + portal, Directus trên Railway/Render làm CMS và nguồn dữ liệu, Neon Postgres, Cloudflare R2. Demo phải chuyển được sang Next.js mà không đổi cấu trúc màn.

## Users

- **Khách chơi** (18–30, nhóm bạn 2–7 người, TP.HCM): lướt Facebook/TikTok buổi tối trên điện thoại, thấy kịch bản, muốn biết còn chỗ cuối tuần không và giữ chỗ ngay. Hay đi lẻ 1–2 người và cần được ghép nhóm. Cọc qua chuyển khoản trong nhóm chat Messenger.
- **Nhân viên trực page** (3–8 người, 1–3 cơ sở): laptop hoặc điện thoại tại quầy, ánh sáng yếu, vừa tiếp khách vừa xử lý. Việc chính: nhìn Hàng chờ biết ca nào thiếu gì, xác nhận cọc đã nhận trong nhóm chat, gán người dẫn (DM).
- **Người dẫn (GM)**: chỉ cần thấy ca đã chốt của mình, note ca.
- **Admin / chủ quán**: duyệt chia ca, sửa nội dung, xem lương (đợt 2, không nằm trong demo).

## Product Purpose

Website + hệ vận hành cho quán board game nhập vai kịch bản (giết người / trinh thám). Bán chỗ cho các ca chơi cuối tuần, gom khách lẻ thành nhóm, và giữ cho không ca nào bị miss vì thiếu cọc, thiếu DM hay quên nhắc. Thành công: khách giữ được chỗ trong một phút trên điện thoại; nhân viên nhìn một màn biết ca nào đã chốt, ca nào thiếu gì.

## Positioning

Khác với fanpage + Google Form hiện tại của các quán cùng loại: khung giờ hiện theo **số người của khách** (phù hợp / cần thêm / chỉ còn n chỗ), khách lẻ thấy **nhóm đang gom** và nhảy vào được, và một ca chỉ được gọi là "ca" khi **đủ người + đã cọc + đã chốt kịch bản + có DM + có phòng** (5 điều kiện, BR-13b). Cọc không qua cổng thanh toán mà qua **nhóm Messenger của từng ca**, nơi khách cũng được nhắc lịch và làm quen nhóm.

## Operating Context

- Cao điểm thứ 6, 7, chủ nhật: slot cố định theo phòng, 2–4 giờ mỗi ca. Ngày thường: khách gửi giờ mong muốn, nhân viên xếp tay.
- Hai kiểu slot: nguyên nhóm (một nhóm bao phòng) và ghép lẻ (nhiều booking nhỏ gom tới đủ số người tối thiểu của kịch bản).
- Mỗi kịch bản có số người min/max, thời lượng, thể loại, độ khó, giá/người, cọc 50.000đ/khách khi nhóm đủ người (chốt; nhân viên xác nhận thủ công, có lệnh nhanh /xn hoặc /confirm).
- Cọc: khách vào nhóm Messenger của ca, gửi ảnh chuyển khoản, nhân viên bấm "Đã cọc" trong portal. Hệ thống không bao giờ tự huỷ chỗ; chỉ nhân viên huỷ.
- Khi ca đủ 5 điều kiện, bot đăng tổng hợp (DM, khách, cọc, phí còn lại) vào nhóm Messenger nội bộ của cơ sở.
- Nhắc lịch: khách T−24h và T−1h (Messenger, SMS; Zalo ZNS sau), admin + GM T−3h.
- Kênh khách đến: Facebook/Instagram ads và bài Page, link trong bio TikTok.

## Capabilities and Constraints

- Khách không có tài khoản; định danh bằng SĐT (bắt buộc, 10 số).
- Chỉ tiếng Việt.
- Web khách phải chạy tốt trên điện thoại trước; portal dùng trên laptop và điện thoại.
- Thuật ngữ: **ca** (một suất chơi đã chốt), **hàng chờ** (slot có booking nhưng chưa đủ 5 điều kiện), **slot / khung giờ**, **ghép lẻ**, **nguyên nhóm**, **DM / người dẫn**, **cọc**, **phí còn lại**, **nhóm chat của ca**, **nhóm nội bộ**.
- Chưa quyết (spec GAP): mức cọc, chính sách huỷ/hoàn, ngưỡng nhắc nhân viên khi chưa cọc, khách không dùng Messenger, bot có đăng được vào nhóm Messenger không (Dev).
- Demo chỉ gồm 2 luồng: khách đặt lịch → vào nhóm chat; nhân viên Hàng chờ → xác nhận cọc → ca chốt. Không có trang chủ, tin tức, lương, lịch ca, settings.

## Brand Commitments

- Tên tạm "Kịch bản sát"; chưa có tên thật, chưa có logo, chưa có ảnh kịch bản thật. Mọi ảnh, tên kịch bản, review trong demo là minh hoạ và phải ghi là minh hoạ.
- Hướng hình ảnh web khách do chủ dự án pin: **tối, bí ẩn, kiểu trinh thám**. Portal nhân viên: đơn giản, trung tính, ưu tiên dễ đọc, không cần cá tính.

## Evidence on Hand

- `spec-v0.1.md`: luật nghiệp vụ, data model, 42 BR / 12 AC.
- `prototype-v0.1.html`: prototype review spec, 15 màn, 21 câu hỏi mở.
- `demo-v1.html`: demo tương tác hiện tại (bản bị thay thế).
- Không có: review thật, số liệu khách, ảnh thật, logo, giá chính thức. Không được bịa số liệu doanh thu, số khách, đánh giá thật.

## Product Principles

1. Số người của khách quyết định mọi thứ hiện ra: khung giờ, nhãn phù hợp, số tiền cọc.
2. Một ca chỉ là ca khi đủ 5 điều kiện (BR-13b); mọi màn vận hành phải hiện rõ thiếu gì.
3. Hệ thống không tự huỷ, không tự quyết thay nhân viên; nó nhắc và gom thông tin.
4. Khách lẻ phải thấy đường vào nhóm ngay, không phải tự tìm bạn chơi.
5. Điện thoại buổi tối là màn hình thật của khách; nhân viên nhìn một màn, hiểu trong vài giây.

## Accessibility & Inclusion

Màn tối dùng trong ánh sáng yếu: chữ thân ≥ 4,5:1, nút chạm ≥ 44px, không truyền trạng thái chỉ bằng màu (luôn kèm chữ). Tôn trọng prefers-reduced-motion.

## UI/UX update — 2026-10-26

The script library filters by genre, maximum duration, starting per-person price and supported player count. The primary script action is “Đọc hồ sơ”. Facility selection happens in the booking flow; Hà Nội starts with Trần Đại Nghĩa and Nguyễn Chí Thanh. Admin can add, rename, address, and remove facilities per city, with at least one retained. NPC and period-costume requests are configurable per facility and travel with the booking; the demo does not invent add-on prices. Branch schedules remain illustrative until verified schedule data is connected, and the booking screen must say so.

The customer palette uses cool neutral paper and ink with the existing red accent. Animation is limited to quick state feedback and the booking-place disclosure, with reduced-motion support. The archive illustration assets are `assets/illustrations/story-archive.webp` and `assets/illustrations/story-theatre.webp`.
