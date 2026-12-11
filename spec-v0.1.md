# Spec v0.1 · Website + hệ thống vận hành quán board game nhập vai kịch bản

Ngày: 2026-10-11 · Trạng thái: Draft, đã duyệt khung business trong brainstorming · Chủ dự án: Nova

> **Đọc kèm thiết kế kỹ thuật** `docs/superpowers/specs/2026-11-16-kien-truc-ky-thuat-design.md` (duyệt 16/11). Các phần sau của file này **đã được thay**: mục 2 và 2.1 (Directus, Neon, Vercel → một app Next.js trên Cloudflare Workers + Supabase, hosting H-1); mục 3 câu "Phân quyền bằng Directus roles" (→ Supabase Auth + RLS); mục 4 gọi là "collections" (→ bảng Postgres, giữ nguyên tên); dòng "Bỏ: … bot Telegram" ở 5.3b (→ **nhóm nội bộ và bot nhân viên dùng Telegram**, Q-3 đóng); mục 5.12 "Directus → Sheet" (→ app → Sheet qua outbox). Luật BR, AC và thuật ngữ mục 1.5 giữ nguyên.

---

## 1. Mục tiêu và phạm vi

### 1.1 Mục tiêu
Một hệ thống duy nhất giúp quán board game nhập vai kịch bản **bán chỗ, giữ khách, điều phối nhân viên** mà không miss ca, không rối inbox, không lệ thuộc trí nhớ của ai.

### 1.2 Bối cảnh vận hành
- 1 cơ sở hiện tại, dự kiến 1–3 cơ sở trong 12 tháng, hàng trăm ca/tuần.
- Cao điểm thứ 6, thứ 7, chủ nhật. Ngày thường ít khách, xếp lịch tay.
- Người vận hành kỹ thuật: chủ dự án tự build với Claude, không có dev chuyên.
- Đã có Meta Business account. Chưa có Zalo ZNS (đăng ký sau).
- Ngân sách hạ tầng dưới 2tr/tháng. Chỉ tiếng Việt.

### 1.3 Trong phạm vi (3 đợt)
| Đợt | Nội dung |
|---|---|
| 1 | Website công khai, CMS nội dung, đặt lịch (slot cuối tuần + yêu cầu giờ ngày thường), ghép lẻ, cọc 3 chế độ, gọi nhắc cọc, nhắc lịch khách + admin, Google Sheet đồng bộ |
| 2 | Portal nhân viên: ca, gợi ý chia ca, note ca, lương, nhóm ghép; Meta Message gom inbox FB/IG gán người trực; bot nhân viên Telegram/Messenger; shortcuts |
| 3 | Bot Messenger cho khách: FAQ, đặt lịch trong chat, theo dõi kịch bản, ghép nhóm tự động, broadcast nhóm đang gom |

### 1.4 Ngoài phạm vi
- Tài khoản khách hàng (login), điểm thưởng.
- Đa ngôn ngữ.
- Multi-tenant cho franchise khác chủ.
- Quản lý kho/đồ ăn uống, POS.

---

### 1.5 Thuật ngữ (chốt 25/10/2026)

**Đủ người.** Một khung giờ đủ người khi tổng số khách của các chỗ **đang giữ** trong khung ≥ **số người tối thiểu (min)** của kịch bản.
- Chỉ tính chỗ đang giữ: khách đã nhắn quán qua Messenger hoặc Zalo, chưa huỷ. Chỗ "chờ khách nhắn" không tính (BR-51).
- Nguyên team: nhóm có số người trong khoảng min đến max của kịch bản thì coi là đủ người ngay khi giữ chỗ.
- Đủ người khác **kín chỗ**: kín chỗ là khi đạt sức chứa của khung (max của kịch bản hoặc số ghế phòng).
- Đủ người là mốc để quán **xin cọc** (BR-54) và là điều kiện (1) để thành **Ca** (BR-13b).

**Xác nhận.** Từ này có 4 nghĩa trong hệ thống. Giao diện và tin nhắn luôn ghi rõ là nghĩa nào, không dùng "xác nhận" trơn.

| Thuật ngữ | Ai làm | Khi nào | Trên hệ thống |
|---|---|---|---|
| **Giữ chỗ** | Khách | Bấm "Giữ chỗ qua Messenger/Zalo" ở bước cuối | Chỗ chuyển từ "chờ khách nhắn" sang "đang giữ", bắt đầu chiếm chỗ |
| **Liên hệ được** | Trực page hoặc admin | Gọi hoặc nhắn được số khách để lại, trước giờ chơi; nhắc lúc T−12h và T−2h | Nút "Đã liên hệ được" ở Hàng đợi. Không liên hệ được thì admin có thể huỷ (BR-49) |
| **Xác nhận cọc** | Trực page hoặc admin | Sau khi nhóm đủ người và khách đã chuyển khoản | Nút "Đã cọc", hoặc lệnh `/xn`, `/confirm`. Trước khi đủ người phải thêm từ `truoc` (BR-54) |
| **Khách xác nhận đến** | Khách | Trả lời "CÓ" ở tin T−24h | Đánh dấu khách sẽ đến; chưa trả lời thì hiện ở nhắc T−3h của admin |

**Ca.** Khung giờ thành Ca khi đủ 5 điều kiện của BR-13b. "Xuất ca" là khi admin công bố Ca cho nhân viên.

## 2. Kiến trúc (phương án 1 đã chốt)

```
Khách ──► Website (Next.js, Vercel) ──► Directus API
Admin ──► Directus Admin (role admin)      │
Nhân viên ► Directus (role staff) + /staff portal (Next.js)
                                           ▼
                                   Postgres (Neon)
                                   Ảnh: Cloudflare R2
Tích hợp: Meta Graph API · Telegram Bot · PayOS · eSMS · Resend · Google Apps Script
```

- **Directus** (self-host trên Railway/Render): nguồn sự thật cho mọi dữ liệu, admin CMS, phân quyền, Flows cho webhook/automation nhẹ.
- **Next.js** (Vercel): web công khai (SSG/ISR), trang `/dat-lich`, portal `/staff/*`, route handler cho booking logic phức tạp và webhook cần code.
- **Cron**: Vercel Cron gọi route `/api/cron/*` mỗi 5 phút (reminders, nhả chỗ, việc gọi nhắc cọc) và mỗi tối (gợi ý chia ca).

### 2.1 Chi phí ước tính
| Hạng mục | Khởi đầu | 3 cơ sở |
|---|---|---|
| Directus (Railway/Render) | ~125k | ~250k |
| Neon Postgres | 0 | ~480k |
| Vercel | 0 | 0–500k |
| R2, Resend, Telegram, Meta | 0 | 0 |
| **Tổng cố định** | **~125k/tháng** | **~0,7–1,2tr/tháng** |
| Theo dùng | SMS ~700–900đ/tin · cổng thanh toán 1–2% · ZNS ~500–800đ/tin (sau) · tên miền ~300k/năm |

---

## 3. Vai trò và phân quyền

| Vai trò | Thấy / làm được |
|---|---|
| **Khách** (không login) | Xem web (trang chủ, kịch bản, tin tức, về chúng tôi, hỏi đáp, chính sách), book, tra cứu/huỷ qua link có mã |
| **Admin** (chủ quán, quản lý) | Toàn quyền: **chỉnh nội dung website** (kịch bản, tin tức, trang tĩnh, FAQ), chốt kịch bản, gán DM, gán phòng, miễn/giảm cọc cho khách uy tín, **xuất ca**, lịch DM, lương, settings |
| **Nhân viên** (DM / Trực page) | Chỉ thấy: **Ca của tôi** (ca đã xuất gán cho mình, kèm ghi chú khách gửi DM và DM mong muốn), **Review của tôi** (chỉ review admin đã duyệt), **Inbox** (chỉ khi được gán trực page theo duty_roster), **Nhóm ghép** (hỗ trợ gom), **Lịch rảnh** (đăng ký theo ngày / tuần / khoảng giờ tuỳ chỉnh). Không thấy hàng đợi, không sửa web, không xuất ca. **Trực page** được xác nhận cọc bằng lệnh `/xn` hoặc `/confirm` trong nhóm nội bộ (BR-54); DM thì không |

Phân quyền bằng Directus roles + permissions theo cột; portal `/staff` dùng token Directus của nhân viên. Trang admin CMS dùng Directus admin.

## 4. Data model (Directus collections)

### 4.1 Nội dung
| Collection | Cột chính |
|---|---|
| `locations` | name, address, phone, opening_hours, map_url, fb_page_id, ig_account_id |
| `scenarios` | name, slug, **group** (nhóm kịch bản, ví dụ "Phá án, giả tưởng, siêu nhiên"), tags (M2M), **age_min**, **difficulty 1–5**, **horror 0–5**, players (cố định 5 hoặc 6), duration_min/max (giờ), **price_day** (9h00–19h59), **price_night** (từ 20h00), **badge** (ví dụ "Top 1 suy luận logic"), description, **cover** (ảnh bìa bắt buộc), gallery, status, locations (M2M) |
| `scenario_groups` | name, cover (poster nhóm), note (ưu đãi), order |
| `scenario_fields` | Trường tự thêm của kịch bản: scenario, label, value, order (admin thêm không cần Dev; hiện ở trang chi tiết). Thêm cột **gm_rate** (đơn giá người dẫn/ca) vào `scenarios` |
| `genres` | name, slug, icon |
| `reviews` | scenario, customer_name, rating, content, photos, source (web / facebook / google), approved |
| `posts` | title, slug, cover, body, published_at, tags |
| `pages` | title, slug, body |
| `faqs` | question, answer, group, used_by_bot |
| `message_templates` | key, channel, body (có biến {{name}} {{scenario}} {{time}} {{location}} {{code}}) |

### 4.2 Booking
| Collection | Cột chính |
|---|---|
| `rooms` | location, name, capacity, scenarios (M2M) |
| `slots` | location, room, scenario, start_at, end_at, mode (full_group / open_join), seats_max, seats_held, status (open / full / closed), deposit_policy_override |
| `bookings` | code, slot (nullable), scenario, location, customer_name, **phone (bắt buộc)**, messenger_psid, email, party_size, type (slot / request), requested_time, status, deposit_policy, deposit_amount, deposit_due_at, customer_note, internal_note, source (web / messenger / phone / walkin), attendance_confirmed_at, group |
| `payments` | booking, amount, method (transfer / payos / cash), txn_ref, confirmed_by, confirmed_at |
| `groups` | slot, bookings, total_people, status (gathering / ready / notified / cancelled), broadcast_post_id |
| `scenario_followers` | scenario, phone, messenger_psid, preferred_days, preferred_hours, auto_match (bool), active |
| `tasks` | type (call_deposit / confirm_attendance / handle_request / group_decision), booking, assigned_to, due_at, status (open / done / skipped), result |
| `reminders` | booking (hoặc group), audience (customer / admin / gm / duty), send_at, channel, template, status |
| `notifications_log` | booking, audience, channel, template, sent_at, status, error |

**Trạng thái booking**
`pending_request` → (nhân viên gán slot) → `held` → `awaiting_deposit` → `deposited` → `confirmed` (đã bấm "sẽ đến" hoặc GM xác nhận) → `completed` | `cancelled` | `no_show`.
Kịch bản không cọc: `held` → `confirmed` thẳng.

### 4.3 Vận hành nhân viên
| Collection | Cột chính |
|---|---|
| `staff` | directus_user, name, role (DM / Trực page / Admin), locations, scenarios_can_run (M2M), **rate_per_shift chỉ cho Trực page** (DM tính theo gm_rate của kịch bản), phone, telegram_chat_id, messenger_psid. Admin thêm/sửa trong portal, không cần Dev |
| `availability` | staff, date, period (morning / afternoon / evening) |
| `shifts` | location, date, start_at, end_at, staff, role_in_shift, bookings (M2M), origin (admin / suggested), approved |
| `shift_notes` | shift, staff, content, kind (incident / customer / handover) |
| `payroll` | staff, month, shifts_count, base_amount, adjustments, total, status (draft / locked / paid) |
| `duty_roster` | date, start_at, end_at, staff, location |
| `conversations` | channel (messenger / instagram), page_id, external_user_id, customer_name, assigned_to, status (open / waiting / closed), booking (nullable), last_message_at |
| `messages` | conversation, direction (in / out), body, attachments, sent_by, sent_at |
| `sheet_sync_log` | collection, item_id, direction, status, error, at |
| `site_settings` (singleton) | **featured_scenario** (bìa nổi bật trang chủ, admin chọn), hotline, giờ mở cửa |
| `settings` (singleton) | hold_minutes, call_deposit_after_minutes, deposit_second_grace_hours, auto_release_before_hours, reminder_customer_hours [24, 1], reminder_admin_hours [3], group_decision_before_hours 24, request_sla_hours 24 |

---

## 5. Luồng nghiệp vụ (Business rules)

### 5.0 Vòng đời một ca (chốt 11/10)
| # | Bước | Ai | Hệ thống làm gì | BR |
|---|---|---|---|---|
| 1 | Ghép nhóm | Khách + Trực page | Khách giữ chỗ, vào nhóm chat của ca; broadcast gom thêm | BR-01…05, 13, 25…27 |
| 2 | Đủ team | Hệ thống | Đủ players_min → báo nhóm | BR-13 |
| 3 | Cọc | Khách + nhân viên/admin | Cọc 50k/khách trong nhóm, ghi số thực nhận; admin được miễn cọc | BR-04, 06…09 |
| 4 | Gán DM và phòng, chốt kịch bản | Admin | Gợi ý DM theo lịch rảnh; admin chốt | BR-29…32, 13b |
| 5 | Xuất lịch | Admin | Đủ 5 điều kiện → Xuất ca → DM thấy ở Ca của tôi, bot đăng tổng hợp | BR-13c, 13a |
| 6 | Đồng bộ Sheet, khớp dữ liệu | Hệ thống + admin | Ca kết thúc → đẩy dòng ca (khách, cọc, thu tại quán, DM, đơn giá) sang Sheet; admin bấm Khớp khi đối chiếu xong | BR-40…42 |
| 7 | Xin review | Hệ thống | Sau giờ kết thúc → gửi link review vào nhóm chat của ca; phản hồi về bảng `reviews` trạng thái chờ duyệt | BR-45 |
| 8 | Xuất review | Admin | Duyệt từng review (kịch bản và người dẫn) → hiện trên web và Review của tôi của DM | BR-43, 45 |

- BR-45 Sau khi ca kết thúc (end_at + 30 phút), bot gửi link review vào nhóm chat của ca. Review khách gửi về gắn slot, kịch bản, DM; mặc định `released=false`. Chỉ admin xuất. Web và DM chỉ thấy review đã xuất.


### 5.1 Đặt lịch cuối tuần (slot)
- BR-01 Khách chọn kịch bản → ngày → **nhập số người** → danh sách khung giờ **nhận được ca** (có phòng trống và có GM rảnh biết kịch bản), nhóm theo buổi, mỗi dòng hiện mode (nguyên nhóm / ghép lẻ) và số chỗ.
- BR-01c (12/10) Khách chọn **cách đi**: *Ghép lẻ* hoặc *Nguyên team*, ngay cạnh ô số người (trang Kịch bản và tờ giữ chỗ). Mặc định tự đoán: số người ≥ min của kịch bản → Nguyên team, ngược lại Ghép lẻ; khách đổi tay thì giữ lựa chọn. **Phòng trống đặt được theo cả hai cách**; loại slot (ghép lẻ / nguyên team) do booking đầu tiên quyết định, không do admin đặt trước.
  - Nguyên team: chỉ khớp phòng trống và min ≤ n ≤ max → "Phù hợp · nguyên phòng"; n < min → "Cần đủ {min} người" kèm link chuyển sang ghép lẻ; n > max → "Tối đa {max} người". Đặt xong nhóm coi như đủ người, quán xin cọc ngay.
  - Ghép lẻ: ưu tiên nhóm đang gom còn ≥ n chỗ ("Phù hợp · còn r", "Sắp đủ nhóm"); phòng trống → "Mở nhóm mới"; phòng đã có team riêng → loại.
  - Thẻ kịch bản ở trang Kịch bản có nút **Giữ chỗ · {ngày giờ}** cho khung hợp nhất theo số người + cách đi + ngày, bấm là tới thẳng tờ giữ chỗ với khung đã chọn.
- BR-01a Số người bắt buộc ở bước này, 1 ≤ n ≤ players_max. n < players_min → chỉ gợi ý slot ghép lẻ. Giá trị này điền sẵn vào bước 3.
- BR-01b Gợi ý theo số người: slot ghép lẻ còn ≥ n chỗ, hoặc nguyên nhóm có sức chứa ≥ n và n ≥ players_min → nhãn "Phù hợp". Không đủ → mờ, không chọn được, kèm lý do ("Chỉ còn 2 chỗ", "Cần đủ 5 người"). Không khung nào phù hợp → GAP-20 (chưa định nghĩa).
- BR-02 Form bắt buộc: tên, **SĐT** (validate 10 số VN), số người. Tuỳ chọn: email, ghi chú, tick "Nhận nhắc lịch qua Messenger".
- BR-03 Submit → tạo booking `held`, tăng `seats_held`. Kiểm tra chỗ bằng transaction, không cho vượt `seats_max`.
- BR-04 Theo `deposit_policy` hiệu lực (slot override › scenario):
  - `none` → `confirmed`, gửi xác nhận.
  - `transfer_manual` → `awaiting_deposit`, hiện VietQR + mã booking, `deposit_due_at = now + call_deposit_after_minutes`.
  - `gateway` → chuyển PayOS; webhook thành công → `deposited`.
- BR-05 Sau khi book, trang kết quả có link m.me/{page}?ref=BOOK_{code} để khách bấm nhận nhắc qua Messenger; webhook `referral` gắn `messenger_psid` vào booking.

### 5.2 Gọi nhắc cọc (thay cho tự nhả)
- BR-06 Booking `awaiting_deposit` quá `call_deposit_after_minutes` (mặc định 30) → tạo `task` type `call_deposit` gán người trực theo `duty_roster`, bot đẩy tin.
- BR-07 Nhân viên xử lý task chọn 1 trong 3: **Đã cọc** (tạo payment, booking → `deposited`) / **Hẹn cọc thêm** (gia hạn `deposit_due_at` += `deposit_second_grace_hours`, mặc định 2h) / **Huỷ, nhả chỗ**.
- BR-08 Tự nhả chỉ khi: quá hạn gia hạn lần 2 **và** task đã done, hoặc còn dưới `auto_release_before_hours` tới giờ chơi mà chưa cọc. Khi nhả: booking `cancelled`, giảm `seats_held`, nhắn khách.
- BR-09 Không bao giờ tự nhả booking chưa có cuộc gọi nào được ghi nhận.

### 5.3 Đặt lịch ngày thường (yêu cầu giờ)
- BR-10 Ngày không có slot mở → form yêu cầu: kịch bản, giờ mong muốn (≥ 2 khung), số người, tên, SĐT → booking `pending_request`, task `handle_request`.
- BR-11 Nhân viên trong portal chọn phòng + giờ → hệ thống tạo slot (mode full_group, seats = party_size) và gắn → chuyển sang luồng cọc 5.1.
- BR-12 Quá `request_sla_hours` (24h) chưa xử lý → cảnh báo admin qua bot.

### 5.3b Cọc trong nhóm Messenger (thay cho VietQR/PayOS trên web ở đợt 1)
- BR-04 (sửa) Kịch bản không cọc → `confirmed` ngay. Có cọc → booking `held`, khách được mời vào **nhóm Messenger của ca** (mỗi slot 1 nhóm) để cọc thủ công với nhân viên. Link nhóm hiện ở bước 4, trang tra cứu và tin SMS.
- BR-06 (sửa) Giữ chỗ quá 30 phút chưa cọc → task "Chưa cọc" cho người trực, bot đẩy. **Hệ thống không tự huỷ.**
- BR-07 (sửa) Nhân viên xác nhận cọc đã nhận: số tiền, phương thức (chuyển khoản / tiền mặt); phí còn lại = tổng − cọc, hiện trong tổng hợp ca. Hoặc huỷ chỗ chưa cọc (chỉ nhân viên).
- BR-08, BR-09 (sửa) Chỉ nhân viên huỷ chỗ; không bao giờ tự nhả. Khi huỷ: chỗ mở lại, nhắn khách (GAP-10).
- BR-13a Nhóm đủ người và đủ cọc → bot đăng **tổng hợp ca** (GM, khách, cọc từng người, phí còn lại, link note ca) vào **nhóm Messenger nội bộ** của cơ sở.
- BR-13b (sửa 11/10) Một slot chỉ thành **Ca** khi đủ **5 điều kiện**: (1) đủ người, (2) cọc theo chính sách: mọi booking đã cọc, số tiền ghi theo thực nhận (cọc một phần vẫn ghi nhận), hoặc admin đánh dấu **miễn cọc** cho hội viên/khách uy tín, (3) **đã chốt kịch bản**, (4) có DM, (5) có phòng. Chưa đủ → **Hàng chờ**, hiện rõ thiếu gì.
- BR-13c **Xuất ca**: khi đủ 5 điều kiện, admin bấm Xuất ca. Chỉ ca đã xuất mới hiện cho nhân viên thường (màn "Ca của tôi") và mới được bot đăng tổng hợp vào nhóm nội bộ (BR-13a). Tổng hợp ghi số tiền đã cọc thực tế và số khách miễn cọc.
- BR-13d Bỏ "Note ca" như một màn riêng; ghi chú vận hành nằm trong ca đã xuất (đợt 2).
- BR-02a Form giữ chỗ có **"Nhắn người dẫn"** (ghi chú tới DM) và **"Người dẫn mong muốn"** (tuỳ chọn, lấy từ danh sách DM dẫn được kịch bản đó); hiện cho admin ở Hàng chờ và cho DM ở Ca của tôi.
- BR-29a Lịch rảnh có 3 chế độ: theo ngày (3 buổi), theo tuần (lưới 7×3), tuỳ chỉnh (ngày + từ giờ + đến giờ + ghi chú). Gợi ý chia ca đọc cả 3.
- BR-29b Lịch rảnh của ngày D khoá lúc 23:59 ngày D−1 (chốt 18/10/2026). Sau mốc này nhân viên không sửa được, chỉ admin sửa. Admin và nhân viên xem được lịch rảnh tổng của cả đội theo ngày và buổi.
- BR-29c Trên bảng lịch rảnh cả đội, admin bấm một ô (người × ngày) để sửa lịch rảnh của người đó (kể cả ngày đã khoá; người đó nhận tin báo) và gán họ vào ca trong ngày. Nhân viên chỉ xem.
- BR-48 Admin sửa trực tiếp chữ và ảnh trên web khách: rê chuột để thấy vùng sửa được, bấm để sửa chữ tại chỗ hoặc đổi ảnh (tải lên hoặc chọn từ thư viện). Giá, số người, lịch vẫn sửa trong form. Có hoàn tác và khôi phục nội dung gốc; bản thật ghi về Directus kèm nhật ký thay đổi (Dev xác nhận).
- BR-49 Giữ chỗ không tự hết hạn. Màn kết quả ghi "Đang giữ chỗ, nhắn quán để xác nhận". Hệ thống nhắc admin lúc T−12h (các chỗ chưa xác nhận) và T−2h (gọi khách). Không liên hệ được qua SĐT khách để lại thì admin huỷ chỗ (chốt 18/10/2026).
- BR-50 Trình sửa trực tiếp (BR-48) sửa được thông số kịch bản ngay trên trang: giá ngày, giá từ 20h, số người tối thiểu/tối đa, thời lượng, độ khó, mức kinh dị, độ tuổi, nhãn nổi bật và thể loại (1–4, chọn sẵn hoặc thêm mới). Sửa được cả chữ trên nút có biểu tượng, màn chọn thành phố, các bước form đặt lịch, từng bài tin và trang Cọc và huỷ (cập nhật 25/10/2026).
- BR-57 Thông tin quán sửa ở một nơi (Nội dung web → Thông tin quán): hotline, giờ mở cửa, link Messenger, số Zalo, tên và địa chỉ cơ sở từng thành phố. Đăng xong thì mọi chỗ nhắc tới trên web và tin nhắn đổi theo; hộp xác nhận liệt kê cũ → mới.
- BR-58 Trong trình sửa trực tiếp, admin thêm kịch bản (tên, ảnh bìa, giới thiệu, thông số, thể loại), ẩn hoặc hiện lại kịch bản, thêm hoặc gỡ bài tin ngay trên trang. Mọi thay đổi là bản nháp cho tới khi "Đăng thay đổi". Ẩn kịch bản không huỷ chỗ đã giữ, chỉ ngừng nhận khách mới.
- BR-59 Mỗi trang (kể cả từng kịch bản, từng bài tin) có tiêu đề tab, mô tả và ảnh khi chia sẻ link sửa được; mỗi ảnh nội dung có chữ mô tả (alt) sửa được và được nhắc khi thiếu. Bản thật phải render các thẻ meta này phía máy chủ theo từng đường dẫn.
- BR-51 Form đặt chỗ kết thúc bằng hai nút "Giữ chỗ qua Messenger" và "Giữ chỗ qua Zalo" (không có nút xác nhận riêng). Bấm một kênh: kiểm tra thông tin, kiểm tra lại số chỗ, bắt đầu giữ chỗ và mở hội thoại có sẵn mã đặt chỗ. Hết chỗ thì báo khách chọn giờ khác (chốt 19/10/2026, thay bản 18/10).
- BR-52 Ngày thường và ngày hết giờ: khách gửi "giờ bạn muốn" (kịch bản, ngày, giờ, tên, SĐT), vào hàng đợi "Yêu cầu giờ ngày thường" để admin gọi lại chốt.
- BR-53 Khi gán người dẫn, hệ thống cảnh báo nếu người đó đã dẫn một ca cách dưới 4 giờ; admin phải bấm xác nhận lần hai để gán trùng.
- BR-54 Cọc 50.000đ/khách, chỉ khi nhóm đủ người, xác nhận thủ công. Trong nhóm nội bộ, gõ `/xn BK-0191` hoặc `/confirm BK-0191` (thêm số tiền nếu khác, ví dụ `/xn BK-0191 150k`) để ghi nhận cọc; bot trả lời kết quả. Mặc định số tiền = 50.000đ × số khách của chỗ. Lệnh dùng được cho Trực page và admin (chốt 25/10/2026); bot từ chối nếu người gõ không có quyền. Nhóm chưa đủ người thì bot từ chối, trừ khi gõ thêm `truoc` (ví dụ `/xn BK-0191 truoc`) để ghi nhận khách chuyển trước.
- BR-55 Gán người dẫn: chặn hẳn khi hai ca chồng giờ (tính theo thời lượng tối đa của kịch bản); ca sát nhau (dưới 4 giờ) chỉ cảnh báo và cần bấm xác nhận lần hai.
- BR-56 Sửa trực tiếp trên web lưu bản nháp; khách chỉ thấy sau khi admin bấm "Đăng thay đổi". Khi đổi giá kịch bản có nhóm đang gom hoặc chỗ đã giữ, hộp xác nhận nêu số nhóm bị ảnh hưởng.
- BR-43 **Review người dẫn**: bảng `gm_reviews` (gm, scenario, khách, sao, nội dung, released). Admin duyệt (released) mới hiện trên web (trang Người dẫn, nhóm theo kịch bản) và trong Review của tôi của DM.
- Bỏ: PayOS/cổng thanh toán (chuyển sang ngoài phạm vi đợt 1), bot Telegram (thay bằng nhóm Messenger nội bộ, chờ Dev xác nhận khả thi GAP-19).

### 5.4 Ghép lẻ
- BR-13 Slot `open_join`: mỗi booking lẻ vào `groups` của slot. Khi `total_people ≥ players_min` → group `ready`, nhắn mọi thành viên "đã đủ nhóm", group → `notified`.
- BR-14 Còn `group_decision_before_hours` (24h) mà chưa đủ → task `group_decision` cho admin: dời / gộp slot khác / huỷ hoàn cọc. Mọi thành viên nhận tin theo quyết định.
- BR-15 Khi group mở (có booking đầu tiên) → đăng broadcast (mục 5.7).

### 5.5 Nhắc lịch (chống miss ca)
Cron 5 phút đọc `reminders` đến hạn, gửi, ghi `notifications_log`, không gửi trùng (unique booking+template).

| Mốc | Người nhận | Kênh ưu tiên → dự phòng | Nội dung |
|---|---|---|---|
| T−24h | Khách | SMS CSKH; Messenger chỉ trong cửa sổ gửi hợp lệ | Nhắc lịch + link liên hệ tiệm |
| T−3h | Admin + GM ca | Telegram Bot | Tổng hợp ca: kịch bản, phòng, số khách, cọc, nhóm ghép, ai chưa xác nhận |
| T−1h | Khách (mọi thành viên nếu ghép) | SMS CSKH; Messenger chỉ trong cửa sổ gửi hợp lệ | Nhắc giờ, địa chỉ, SĐT quán |
| T−1h chưa bấm "sẽ đến" | Người trực | Bot | Task `confirm_attendance`, nút gọi |

- BR-16 Đổi lịch / huỷ → xoá reminders cũ, tạo mới.
- BR-17 Mốc giờ chỉnh trong `settings`.
- BR-18 (cập nhật 10/12/2026) Không dùng `CONFIRMED_EVENT_UPDATE` để nhắc lịch: Meta đã ngừng chấp nhận tag này từ 27/04/2026. Nhắc khách đi qua SMS CSKH (eSMS, Brandname/template được duyệt); Messenger chỉ gửi phản hồi trong cửa sổ tiêu chuẩn hoặc khi đúng use case còn được Meta cho phép.
- BR-19 Khi có Zalo ZNS: thêm vào đầu chuỗi ưu tiên kênh khách, không đổi luồng.

### 5.5b Catalog tự động hoá (chốt 11/10, thay cho bảng ở 5.5)
Nguyên tắc: mỗi kích hoạt một mẫu, admin tắt/bật và sửa mẫu trong portal (bảng `automations`: key, group, trigger, channel_priority, template, enabled). Mỗi mẫu gửi tối đa 1 lần cho mỗi đối tượng/sự kiện/kênh. Nhắc lịch khách mặc định qua SMS CSKH; Messenger chỉ gửi trong cửa sổ tiêu chuẩn hoặc use case được Meta cho phép, không dựa vào `CONFIRMED_EVENT_UPDATE`. ZNS có thể được thêm sau khi OA/provider được duyệt. Kênh nội bộ dùng Telegram, mỗi tin có link mở đúng màn hình.

| Nhóm | Kích hoạt | Nội dung |
|---|---|---|
| Khách | Giữ chỗ xong | Xác nhận mã, link nhóm chat, "giữ chỗ không mất phí" |
| Khách | Nhóm đủ người | Xin cọc trong nhóm: số tiền, STK, nội dung CK |
| Khách | Chưa cọc sau 2h, nhắc lần 2 sau 12h | Nhắc nhẹ, nêu hạn; không tự huỷ |
| Khách | Admin xuất ca | Ca chốt: DM, địa chỉ, phí còn lại |
| Khách | T−24h | Nhắc + hỏi "sẽ đến" |
| Khách | T−1h | Nhắc giờ, địa chỉ, hotline |
| Khách | Sau ca +30′, nhắc lại sau 3 ngày | Link review |
| Khách | Có nhóm đang gom khớp lịch rảnh | Tối đa 1 tin/ngày/khách |
| Admin | Ca đủ 5 điều kiện | "Xuất ca?" kèm link |
| Admin | Còn 48h chưa xuất; hàng chờ đứng yên 24h | Cảnh báo thiếu gì, còn bao lâu |
| Admin | T−3h | Tổng hợp ca |
| Admin | Sheet chưa khớp 24h; review chờ > 3 | Việc tồn, 9h hằng ngày |
| Nhân viên | Ca được xuất cho mình | Ca, khách, ghi chú khách gửi DM |
| Nhân viên | T−3h | Tổng hợp ca của mình |
| Nhân viên | Thứ 4 20h chưa khai lịch rảnh | Nhắc khai trước 20h thứ 5 |
| Nhân viên | Trực page, tin chưa trả lời 15′ | Nhắc kèm link inbox |
| Sheet | Mỗi thay đổi booking/ca/lương/review | Upsert theo directus_id; ghi ngược 3 cột |
| Sheet | 23:30 hằng đêm | Đối chiếu tổng theo ngày, lệch → báo admin |

- BR-46 Admin **xuất dữ liệu** theo khoảng ngày: Đặt chỗ, Ca đã xuất, Lương, Review, Khách (tên, SĐT, số lần chơi), Nhóm ghép → CSV tải về hoặc đẩy sang tab Sheet tương ứng. Ghi `export_log` (ai, bảng, khoảng, số dòng).
- BR-47 Mọi tin tự động ghi `notifications_log`; mẫu bị tắt thì không gửi và ghi lý do "tắt".

### 5.6 Meta Message (gom inbox)
- BR-20 1 Meta App, quyền `pages_messaging`, `instagram_manage_messages`, subscribe webhook cho mọi Page/IG của các cơ sở.
- BR-21 Tin vào → `conversations` (tạo mới nếu chưa có), `messages`; tự gán `assigned_to` theo `duty_roster` của cơ sở (page_id → location); nếu không ai trực → gán admin, bot cảnh báo.
- BR-22 Khớp booking: tìm theo `messenger_psid` hoặc SĐT trong nội dung; gắn `conversation.booking`.
- BR-23 Trả lời từ portal `/staff/inbox` → Graph API Send; ghi `messages` direction out.
- BR-24 Hội thoại chưa trả lời > 15 phút trong giờ mở cửa → bot nhắc người được gán; > 60 phút → nhắc admin.

### 5.7 Theo dõi kịch bản và broadcast nhóm
- BR-25 Trên trang kịch bản và trong Messenger: "Theo dõi kịch bản" (nhận tin khi có nhóm đang gom) và "Ghép tôi vào nhóm" (khai ngày/giờ rảnh, bật `auto_match`).
- BR-26 Group mở → (a) đăng bài Page "Đang có nhóm – {scenario} – {time} – còn {n} chỗ" kèm link book; (b) nhắn Messenger tới followers của kịch bản đó có psid (tag hợp lệ hoặc trong 24h).
- BR-27 Auto-match: cron tối tìm follower `auto_match` khớp kịch bản + ngày/giờ với group `gathering` → nhắn gợi ý; khách trả lời "Tham gia" → tạo booking vào group.
- BR-28 Group đủ hoặc huỷ → cập nhật/xoá bài broadcast.

### 5.8 Chia ca và gợi ý
- BR-29 Nhân viên khai `availability` theo tuần.
- BR-30 Cron tối: với mỗi slot tuần tới có booking ≥ `held`, chọn GM: biết kịch bản ∧ rảnh ∧ cùng cơ sở ∧ ít ca nhất tuần → ghi `shifts` origin `suggested`, `approved=false`.
- BR-31 Admin duyệt / đổi / xoá trong màn hình lịch ca; chỉ `approved=true` mới thông báo nhân viên và tính lương.
- BR-32 Slot không ai phù hợp → bot báo admin.

### 5.9 Note ca và lương
- BR-33 GM note ca trong portal hoặc qua bot (`/note <nội dung>`), gắn ca đang diễn ra.
- BR-34 (sửa 11/10) Cuối tháng: payroll draft cho DM = Σ (ca đã xuất/duyệt × **gm_rate của kịch bản ca đó**) + adjustments; Trực page = số ca trực × rate_per_shift. Admin lock → paid. Nhân viên chỉ xem của mình. Mỗi dòng ca ghi tên kịch bản và đơn giá.
- BR-44 Admin tự thêm: nhân viên (tên, vai trò, SĐT, kênh bot, kịch bản dẫn được), kịch bản (đủ thông số + ảnh bìa tải lên + đơn giá DM + nhãn), trường tự thêm cho kịch bản. Không có thao tác nào cần Dev.

### 5.10 Bot nhân viên
- BR-35 Nhân viên nối Telegram (ưu tiên) hoặc Messenger một lần qua link có mã trong portal.
- BR-36 Bot đẩy: ca được chia, tổng hợp T−3h, task mới, inbox được gán, nhóm đủ. Mỗi tin có link mở đúng màn hình portal.
- BR-37 Lệnh: `/ca` ca hôm nay · `/cham` booking chưa cọc · `/nhom` nhóm đang gom · `/note <text>` · `/ranh` khai lịch rảnh.

### 5.11 Shortcuts trong portal
- BR-38 Phím tắt và nút 1 chạm: xác nhận cọc (D), gán phòng+giờ (A), gán inbox cho tôi (M), trả lời mẫu (T), đánh dấu đã gọi (C), đổi ca (S).
- BR-39 Mẫu tin tự chèn biến; nhân viên sửa trước khi gửi.

### 5.12 Google Sheet đồng bộ (Apps Script)
- BR-40 Directus → Sheet: Flow bắn webhook khi `bookings`, `shifts`, `payroll`, `groups` thay đổi → Apps Script `doPost` upsert theo `directus_id`. Tab: Bookings, Ca làm, Lương, Nhóm ghép.
- BR-41 Sheet → Directus: chỉ cột cho phép (`internal_note`, `payroll.adjustments`, `payroll.status=paid`) qua `onEdit` → Directus API. Cột khác bị ghi đè lần sync sau.
- BR-42 Lỗi ghi `sheet_sync_log`; admin thấy dashboard lỗi.

---

## 6. Cấu trúc website công khai

| Trang | Nội dung |
|---|---|
| `/` | Hero, kịch bản nổi bật, nhóm đang gom (open_join sắp tới), review, tin mới, CTA đặt lịch |
| `/kich-ban` | Lọc theo thể loại, độ dài, số người, độ khó, cơ sở; card ảnh + giá |
| `/kich-ban/[slug]` | Gallery, mô tả, thông tin, review, lịch slot 2 tuần, nút Đặt lịch / Theo dõi / Ghép nhóm |
| `/dat-lich` | Wizard: kịch bản → ngày → slot hoặc yêu cầu giờ → thông tin → cọc → kết quả |
| `/dat-lich/[code]` | Tra cứu: trạng thái, nút Tôi sẽ đến / Đổi lịch / Huỷ, VietQR nếu chưa cọc |
| `/tin-tuc`, `/tin-tuc/[slug]` | Bài viết |
| `/ve-chung-toi` | Giới thiệu, cơ sở, người dẫn |
| `/dat-cho/[code]` nút Messenger m.me ref | Mở chat 1-1 với Page, tin sẵn mã |
| `/nguoi-dan` | Danh sách DM: bio, kịch bản dẫn, review đã duyệt theo từng kịch bản |
| `/hoi-dap` | Từ `faqs` |
| `/chinh-sach` | Cọc và huỷ, từ `pages` |

SEO: SSG/ISR, OG image từ cover, schema.org `Event` cho slot mở.

## 7. Portal nhân viên `/staff`

| Màn | Vai trò | Nội dung |
|---|---|---|
| Ca của tôi | Nhân viên | Chỉ ca đã xuất: giờ, kịch bản, phòng, DM, khách, đã cọc bao nhiêu, còn thu |
| Xuất ca | Admin | Đủ điều kiện chờ xuất + Hàng chờ với 5 chip điều kiện; nút Chốt kịch bản, gán DM, Xuất ca |
| Website | Admin | Sửa kịch bản (tên, giá, min/max, mô tả, ẩn/hiện), tin tức, trang tĩnh (Về chúng tôi, Chính sách) |
| Hàng đợi | Trực page | Yêu cầu giờ, chưa cọc, gọi nhắc, nhóm cần quyết |
| Inbox | Trực page | Meta Message được gán, trả lời, mẫu tin, gắn booking |
| Lịch ca | Admin | Tuần, gợi ý (màu nhạt) vs duyệt, kéo thả, duyệt hàng loạt |
| Nhóm ghép | Trực page | Group đang gom, followers khớp, nút nhắn |
| Lương | Admin / cá nhân | Bảng tháng |
| Rảnh | GM | Khai tuần |
| Settings | Admin | Mốc nhắc, hạn cọc, mẫu tin, duty roster |

## 8. Tích hợp và điều kiện

| Dịch vụ | Cần | Rủi ro |
|---|---|---|
| Meta Graph API | App review quyền messaging, Business đã xác minh (đã có) | Review 1–3 tuần; giới hạn 24h |
| Telegram Bot | Tạo bot qua BotFather, miễn phí | Không |
| PayOS | Đăng ký doanh nghiệp/hộ KD | Phí ~1% |
| eSMS/SpeedSMS | Nạp tiền, brandname (hoặc đầu số ngẫu nhiên) | Brandname duyệt vài ngày |
| Resend | Domain verify | Không |
| Zalo ZNS (sau) | OA xác thực + mẫu tin duyệt | Vài ngày đến vài tuần |
| Google Apps Script | Tài khoản Google của quán | Quota 20k calls/ngày đủ dùng |

## 9. Acceptance criteria (đợt 1 trọng tâm)

- AC-01 Book slot với SĐT thiếu/sai → báo lỗi, không tạo booking.
- AC-02 Hai khách book cùng slot còn 1 chỗ cùng lúc → chỉ 1 thành công.
- AC-03 Kịch bản `transfer_manual`, không cọc sau 30 phút → task gọi nhắc cọc xuất hiện ở người trực + bot; booking vẫn `awaiting_deposit`, chỗ chưa nhả.
- AC-04 Nhân viên chọn "Hẹn cọc thêm" → hạn +2h, không tạo task mới trước hạn.
- AC-05 Quá hạn lần 2 → booking `cancelled`, chỗ nhả, khách nhận tin.
- AC-06 Booking confirmed → reminders T−24h/T−1h cho khách, T−3h cho admin+GM tồn tại và gửi đúng kênh ưu tiên; mỗi mẫu gửi đúng 1 lần.
- AC-07 Messenger gửi thất bại → SMS gửi trong cùng chu kỳ cron, log ghi cả 2.
- AC-08 Slot open_join đạt players_min → mọi thành viên nhận tin "đủ nhóm"; broadcast post được cập nhật.
- AC-09 Yêu cầu giờ ngày thường không xử lý 24h → admin nhận cảnh báo.
- AC-10 Sửa `internal_note` trên Sheet → Directus cập nhật trong 1 phút; sửa cột `phone` trên Sheet → bị ghi đè lại.
- AC-11 Tin Messenger tới Page cơ sở A ngoài giờ trực → gán admin, bot cảnh báo.
- AC-12 Gợi ý chia ca không chọn GM không biết kịch bản hoặc không rảnh; GM chỉ thấy ca `approved`.

## 10. Câu hỏi mở
- Q-1 ~~Mức cọc~~ **Chốt 11/10 theo poster: cọc 50.000đ/khách** (GAP-06 đóng). Giá tính theo giờ bắt đầu ca: ≤19h59 giá ngày, ≥20h00 giá tối. Thứ 2–5 HSSV giảm 20.000đ/người 9h00–19h00 (BR-04b).
- Q-2 **Chốt một phần 11/10:** huỷ muộn nhất trước 1 ngày được hoàn cọc (GAP-08 phần khách); nhóm ghép do quán huỷ → hoàn cọc. Còn mở: huỷ trong 1 ngày.
- Q-3 ~~Dùng Telegram hay Messenger cho bot nhân viên?~~ **Chốt 16/11: Telegram** (thiết kế kỹ thuật mục 11 #4).
- Q-4 ~~Có cần Page riêng mỗi cơ sở hay 1 Page chung?~~ **Chốt 29/11: một Page chung.** Cơ sở là trang con trên web (`/co-so/[slug]`: kịch bản chơi được ở cơ sở, lịch sắp tới, đặt chỗ tại cơ sở); portal lọc theo cơ sở (thiết kế kỹ thuật mục 5.2, 11 #7).
- Q-5 Đơn vị lương: theo ca hay theo giờ?
