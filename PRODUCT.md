# Product

## Mục tiêu hiện hành · 13/12/2026

[Kế hoạch sẵn sàng lên production](docs/superpowers/plans/2026-12-13-san-sang-production.md) được ưu tiên khi có khác biệt với mô tả prototype bên dưới.

Khách mở trên điện thoại thấy **Mới ra · Đang hot · Dễ nhập môn** trước. Có thể tự duyệt hồ sơ hoặc nhờ tư vấn theo kinh nghiệm, sở thích và giới hạn của nhóm. Chỉ cần chọn cơ sở và ca khi đặt lịch. Tiệm có thể thay tiêu điểm, banner và popup theo lịch mà không che nội dung khách đang xem. Nhân viên có thể ghim “Ca của tôi” trên màn hình chính và mở lại đúng phạm vi được cấp quyền.

Nghiệm thu gồm cả UI, chuyển động, khả năng tiếp cận, hiệu năng, dữ liệu đã xác minh và trọn luồng vận hành của một cơ sở. Các tính năng trong mục tiêu này đang được lên kế hoạch. Không coi nội dung mẫu là dữ liệu đã duyệt.

## Current brief — 2026-10-15

This section supersedes conflicting early-demo assumptions below. The current working prototype is `demo-v2.html`. X Kịch Bản Sát hosts diverse genres: playful mechanics, deduction, horror, roleplay, Japanese/Chinese historical worlds, supernatural stories and romance. The brand is not exclusively detective-themed. The user shared https://www.facebook.com/kichbansat as the current venue reference.

The customer site now includes Home, a purely informational script library and script details, a separate booking flow, illustrated news/articles, guides, venue information and booking lookup. Discovery must not depend on party size or availability. Booking owns city, facility, group size, format, date and time. Customers see facilities; room allocation belongs to operations. The user requested Hà Nội, TP.HCM, Hải Phòng and Bắc Ninh in city selection; prototype branch labels and schedules still require verified content integration.

The requested creative direction is distinctive and expressive, with meaningful animation and poster imagery. The current reviewable proposal is a theatre programme opening into multiple worlds, using X/red/ink/ivory as the shared venue frame. The user broadened the earlier detective-board direction to avoid excluding emotional, humorous and historical genres.

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Demo hiện tại: `demo-v2.html` + `assets/` (bản một file ở `exports/kichbansat-prototype.html`), không framework. Sản phẩm thật (thiết kế kỹ thuật 16/11/2026, thay phần kiến trúc của spec-v0.1.md): một app Next.js trên Cloudflare Workers cho web khách + portal + admin, Supabase (Postgres, Auth, Storage), không dùng Directus. Bản thật giữ cấu trúc màn của demo.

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
- Khi ca đủ 5 điều kiện và admin xuất ca, bot đăng tổng hợp (DM, khách, cọc, phí còn lại) vào nhóm nội bộ của cơ sở trên **Telegram** (Page không đăng được vào nhóm Messenger, thiết kế kỹ thuật F-2).
- Một Facebook Page chung cho mọi cơ sở; trên web mỗi cơ sở là một trang con: kịch bản chơi được ở đó, lịch sắp tới, đặt chỗ tại cơ sở (chốt 29/11/2026).
- Nhắc lịch: khách T−24h và T−1h (Messenger, SMS; Zalo ZNS sau), admin + GM T−3h.
- Kênh khách đến: Facebook/Instagram ads và bài Page, link trong bio TikTok.

## Capabilities and Constraints

- Khách không có tài khoản; định danh bằng SĐT (bắt buộc, 10 số).
- Chỉ tiếng Việt.
- Web khách phải chạy tốt trên điện thoại trước; portal dùng trên laptop và điện thoại.
- Thuật ngữ: **ca** (một suất chơi đã chốt), **hàng chờ** (slot có booking nhưng chưa đủ 5 điều kiện), **slot / khung giờ**, **ghép lẻ**, **nguyên nhóm**, **DM / người dẫn**, **cọc**, **phí còn lại**, **nhóm chat của ca**, **nhóm nội bộ**.
- Còn mở: huỷ trong vòng 1 ngày trước giờ chơi thì cọc xử lý thế nào (spec Q-2). Đã chốt: cọc 50.000đ/khách; khách không dùng Messenger thì giữ chỗ qua Zalo và nhận nhắc qua SMS; bot nội bộ chạy Telegram.
- (Cũ, trước 15/10) ~~Demo chỉ gồm 2 luồng…~~ `demo-v2.html` đã có đủ web khách (trang chủ, kịch bản, tin tức, hỏi đáp…), portal nhân viên và admin (26 màn).

## Brand Commitments

- Tên tạm "Kịch bản sát"; chưa có tên thật, chưa có logo, chưa có ảnh kịch bản thật. Mọi ảnh, tên kịch bản, review trong demo là minh hoạ và phải ghi là minh hoạ.
- Hướng hình ảnh web khách: ~~tối, bí ẩn, kiểu trinh thám~~ đã được brief 15/10 thay bằng **tờ chương trình mở ra nhiều thế giới** (X/đỏ/mực/ngà, nhiều thể loại, xem `DESIGN.md`). Portal nhân viên: đơn giản, trung tính, ưu tiên dễ đọc, không cần cá tính.

## Evidence on Hand

- `spec-v0.1.md`: luật nghiệp vụ, data model, 42 BR / 12 AC.
- `prototype-v0.1.html`: prototype review spec, 15 màn, 21 câu hỏi mở.
- `demo-v2.html`: demo tương tác hiện tại (`demo-v1.html` đã bị thay, chỉ giữ ở máy).
- `docs/superpowers/`: thiết kế kỹ thuật, lộ trình hoàn thiện, plan Đợt 0.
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
