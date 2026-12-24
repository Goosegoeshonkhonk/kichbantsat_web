---
# gstack: design-md-format=spec
name: X Kịch Bản Sát — Tờ chương trình của những thế giới
description: A theatrical programme opening into multiple genres, held by an ink, ivory and red venue identity.
colors:
  background: "#191718"
  surface: "#242122"
  paper: "#ECE6D9"
  text: "#F1ECE2"
  text-muted: "#C8BFB7"
  ink: "#271F1E"
  ink-muted: "#51433E"
  primary: "#AC2F30"
  on-primary: "#FFFFFF"
  accent: "#F08C7D"
  border: "#4B4342"
  paper-border: "#BAAE9B"
typography:
  display: {fontFamily: "Barlow Condensed", fontWeight: 600, lineHeight: 1, letterSpacing: "-0.025em"}
  body: {fontFamily: "Be Vietnam Pro", fontSize: "16px", lineHeight: 1.7}
  label: {fontFamily: "Be Vietnam Pro", fontSize: "12px", lineHeight: 1.5}
  mono: {fontFamily: "JetBrains Mono", fontFeature: tnum}
rounded:
  surface: 4px
  control: 4px
  pill: 999px
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 40px
  section: 64px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.control}"
---

# X Kịch Bản Sát

## Ưu tiên giao diện production · 13/12/2026

Trên điện thoại, **Mới ra · Đang hot · Dễ nhập môn** cùng xuất hiện trước tranh sân khấu, hồ sơ tiêu điểm và chiến dịch. Đây là thứ tự đã chọn cho bản thật, thay cho bố cục mở đầu của prototype mô tả bên dưới. Giữ bản sắc tờ chương trình, dùng chuyển động lật mép giấy khi đổi tuyển tập và giữ trạng thái chọn rõ khi giảm chuyển động. Portal lấy khả năng đọc nhanh ca và thao tác một tay làm ưu tiên.

Xem [bố cục đề xuất và tiêu chí kiểm tra](docs/superpowers/plans/2026-12-13-san-sang-production.md). Các phương án cụ thể cần được đánh giá trên màn hình nhỏ trước khi triển khai.

## Overview

Creative direction: **Tấm vé bước vào một cuộc đời khác.** The venue is a host for many kinds of stories: fun mechanics, deduction, horror, emotional roleplay, Japanese and Chinese historical settings, supernatural stories and romance. Never reduce the whole brand to crime investigation.

The user asked for a distinctive, visually rich identity with useful animation, separate reading and booking journeys, and illustrated news. On 2026-10-15 they broadened the earlier detective-wall preference after explaining the genre diversity. The playbill direction is implemented as a reviewable proposal, not a final brand approval.

Reference: https://www.facebook.com/kichbansat . The publicly viewed page uses X / red / black. Its Rome romance post confirms emotional, humorous and fantastical experiences. Research references: https://thedetectivesociety.com/ and https://www.punchdrunk.com/ . These informed story-first presentation; they were not copied.

## Surface modes and information architecture

- Home: Persuade / Experience. A paper invitation opens into an illustrated theatre of many story worlds.
- Explore: Read / Experience. Browse all visible scripts, search by name and filter genre. No date, availability or party-size dependency.
- Script detail: Read. Story, facts, guide and existing illustrative reviews. One explicit route into booking.
- Booking: Operate. City/facility, group size, format and dates; then select time and contact information.
- News: Read. Image, date, title and excerpt lead to a dedicated article.
- Staff/admin: Operate. Preserve existing neutral operational hierarchy and business rules.

## Colors

The venue frame uses ink, ivory and red; posters keep their own colors. Red is an action or expressive emphasis, not a universal warning. Do not recolor every genre into a detective green or horror red. Legible paper carries booking tasks and the opening playbill.

## Typography

Barlow Condensed is the authored programme display voice and supports Vietnamese. Be Vietnam Pro carries reading and controls. JetBrains Mono is reserved for codes and times. The website bundles these fonts locally with Vietnamese-aware subsets; production builds and page visits must not fetch fonts from Google. Never compress body text or hide price information to force a single line.

## Layout

An angled ivory invitation with a single venue stamp overlaps a large paper-theatre illustration on desktop. Mobile stacks the invitation and full illustration. A perforated ticket leads to discovery; framed paper posters recover the tactile character of the original without repeating stamps throughout the page. The library uses three columns at desktop and two at mobile; image height scales naturally. Article layout is wider than a conventional text card but its copy remains comfortably readable.

## Components

Use real current poster assets, informative alt text, consistent action labels and visible focus. All controls retain at least 44px touch height. Missing genre content produces an honest empty result; do not invent scripts or availability to fill a category.

## Motion

Signature moment: the illustrated stage reveals once while a red thread draws beneath the invitation. Motion ends within 1.4 seconds; nothing loops. Poster hover remains restrained. Respect reduced motion by disabling transitions and animation. No continuous shake, typing delay in booking, forced intro or autoplay audio.

## Do's and Don'ts

- Do let each story own its artwork and mood.
- Do keep discovery independent from availability and group size.
- Do label demo news and illustrative imagery.
- Do reserve a case-board treatment for appropriate mystery scripts.
- Don't turn the entire venue into a detective station or haunted house.
- Don't stack stamps, perforated paper and badges on every surface.
- Don't claim supplied sample schedules are live branch availability.

## Implementation and verification

`demo-v2.html` loads `assets/signature.css`, `assets/playbill.css`, `assets/theatre.css`, `assets/signature.js` and `assets/signature-layout.js`. Pretext is vendored in `assets/pretext.js` and measures editorial copy after font readiness; forms use native layout.

This remains an interactive prototype. Existing six sample scripts, news, booking inventory and branch placeholders are not a complete production CMS feed. The larger genre vocabulary is based on the user's supplied scope. Real imagery for every genre and verified inventory still need content integration.

## Decisions Log

| Date | Decision | Rationale |
|---|---|---|
| 2026-10-15 | Replace the detective wall with a programme opening into worlds | User clarified a wide range of genres and shared the existing Facebook identity. |
| 2026-10-15 | Separate Explore / Detail from Booking | A visitor should learn about a story without entering party size, location or dates. |
| 2026-10-15 | Preserve the four-city entry requested earlier | Later booking controls allow the location context to be changed. |

| 2026-10-15 | Combine the tactile original and the clear programme layout | User found the first programme proposal too restrained and requested impressive illustration. Add one bespoke paper-theatre hero, a single stamp and a ticket; preserve discovery/booking separation. |

## Story library refinement — 2026-10-15

The user requested a more interesting script list with smaller artwork and illustrated scenery. Discovery now uses two columns of ivory folder entries on desktop and one on mobile. Covers are 90–126px wide, next to readable story names, genres, short summaries and facts. Home recommendations share the compact folder component. The dedicated `story-archive.webp` background is decorative conceptual artwork; a dark mobile overlay protects text contrast. The background enters once and folders lift/open subtly on hover, with reduced-motion support. Search, genre filters, empty state and detail navigation are preserved. `assets/story-library.css` owns these overrides; the generation prompt is recorded in `assets/illustrations/archive-prompt.md`.

## News alignment and booking stationery — 2026-10-15

News uses three equal columns on desktop, two on tablet and one on mobile. Shared subgrid rows align images, dates, headlines, excerpts and read links. A fixed-height image stage uses object-fit contain so existing portrait covers are shown completely without distortion. Home supports up to three real news items; the current demo has only two. Booking sheets use a folder tab and a repeating SVG sawtooth bottom edge, without masking form controls or the fixed mobile summary. Verified at 375, 768 and 1440 pixels, including completion of the demo hold flow. Styles live in assets/paper-details.css.

## Script catalogue filters — 2026-10-15

The Explore library now filters independently by story genre, maximum duration, starting daytime price per person and a group size that fits the script's recorded min/max range. The reset clears the search and every filter. Cards use “Đọc hồ sơ” for their informational detail route. Booking availability remains a separate route. Price and capacity choices are data driven by each demo script record; the demo still contains only six scripts.

## Booking flow and staff availability — 2026-10-18

Re-critique after the theatre direction scored 25/40. The generic "Đặt lịch" page now has two numbered steps: group and date first, then scripts. The script list stays hidden until a date is chosen, has no genre chips (discovery owns genres) and gains an accent-insensitive name search. Slot rows keep their availability text after a pick ("Đã chọn · …") and a disabled slot names its reason against the group ("Còn 1 chỗ, nhóm bạn 2 người"). Groups with no seat left are not offered. The help pill is hidden on booking routes, and on phones it shrinks to a 48px icon and is hidden on script detail, where a sticky "Đặt lịch chơi" bar takes the bottom edge. The detail's primary action is filled red. Mobile navigation shows four destinations plus "Thêm". The hidden toast no longer takes taps. Explore shows nine top-level genres with the rest behind "Thêm n thể loại"; its party-size filter is built from the scripts' min/max range. Small UI text is raised to at least 11–12px.

Staff availability (user decision 2026-10-18): availability for day D locks at 23:59 on D−1; after that only an admin can change it. Day, week and custom modes show locked days greyed and disabled, state the next lock time and reject a locked date inline. "Lịch rảnh của cả đội" (staff Lịch rảnh and admin Lịch DM) shows every person by day and period, with a per-period count of free game masters. The demo calendar treats 18/10 as Thứ 7, so labels follow the demo's DAYS, not the real 2026 calendar. Team availability values are illustrative.

`assets/booking-flow.css` and `assets/booking-flow.js` own these changes and load after the signature files.

| Date | Decision | Rationale |
|---|---|---|
| 2026-10-18 | Generic booking is stepwise: group/date → script (search) | Critique P1: the booking entry repeated the library and showed six decision groups at once. |
| 2026-10-18 | Staff availability locks at 23:59 the day before | User rule; admins need a stable view of who is free when assigning. |

## Second pass: direct booking, demo today, admin canvas editing — 2026-10-18

The second critique scored 25/40 again; the earlier P1s were closed but three new ones surfaced. Changes:

- **Demo "today" is T6 17/10, 10:52** (user decision). The first day chip reads "Hôm nay · 17/10". Slots at or before the current time are not bookable ("Đã qua giờ"), and they are left out of home and of the forming groups.
- **No repeated questions.** The generic booking list shows each script with its open times for the chosen date. Picking a time opens the form directly on the contact step, and "back" returns to the list. Scripts with no fitting time collapse into one "n kịch bản chưa có giờ hợp" disclosure.
- **Forming groups on phones.** "Nhóm đang gom, còn chỗ" sits under step 1 on mobile, because the sidebar is hidden there.
- **Genres.** Explore lists only genres that have at least one script, ordered by count, with six visible and the rest behind "Thêm n thể loại". Top-level genres with no scripts in the demo (e.g. Vui vẻ, Tình cảm) are not shown until content exists.
- **Type floor.** Customer-facing text is at least 12px everywhere, including the library cards on phones.
- **Staff portal on phones.** The role switcher takes its own row, so the header no longer scrolls sideways, and the customer-only nav rules no longer squash the staff nav. Week mode opens on next week. Availability cells carry screen-reader text ("Sáng rảnh, Chiều không"); a dash replaces colour-only absence.
- **Team availability for admin.** Admin's "Lịch rảnh của cả đội" (Lịch DM) makes every cell a button. It opens that person's day: edit availability (locked days included, with a note that the person is told) and assign them to that day's shifts. The assign button says "Gán dù chưa rảnh" when the period is not free. Staff see the same grid read-only.
- **Admin canvas editing.** Website → "Sửa trực tiếp trên web" opens the customer site under a neutral admin toolbar (page picker, change count, undo, "Xem như khách", Xong). Hovering any text leaf or image outlines it ("Sửa chữ" / "Đổi ảnh"). Click edits text in place (Enter saves, Esc cancels) or opens an image picker (upload, or choose from the asset library). Text edits are keyed by the original wording and follow it wherever it renders. Image edits are keyed by the original source; script covers also update `COVERS`. Structured fields (price, players, schedule) stay in the Website forms. Navigation, chips, slot rows, summaries and form fields are excluded from editing. The demo persists edits in this browser's localStorage only, with a "Khôi phục nội dung gốc" reset; production needs Directus write-back and an audit log.

`assets/site-editor.css` and `assets/site-editor.js` own the canvas editor; they load after the booking-flow files.

| Date | Decision | Rationale |
|---|---|---|
| 2026-10-18 | Demo today moves to T6 17/10 | User choice, so the first booking day is today rather than the past. |
| 2026-10-18 | Admin edits availability and assigns from the team grid | User: the grid is a working tool, not only a view. |
| 2026-10-18 | Admin edits site text and images in place (hover → edit) | User: admin must be able to change all imagery and copy easily. |

## Third pass: routes, holds, richer canvas editing — 2026-10-18

The third critique held at 25/40 and named three new P1s. All three are addressed, along with the two P2s:

- **Forming groups.** Groups are listed only if they have room for the party, on the chosen date when one is picked. "Vào nhóm" goes straight to the contact step, and each button has a unique accessible name.
- **Routes.** Every customer view and script has a hash link (`#/kich-ban/nyc`, `#/dat-lich/nyc`, `#/tin-tuc/n1`, `#/admin/queue` …). Back and Forward work, ads can deep-link, and the chosen city is remembered so returning visitors skip the city gate.
- **Canvas editor.**
  - Headings and paragraphs with inline formatting are editable; the edit keeps line breaks.
  - Undo and reset restore the original markup.
  - While editing, every editable item joins the tab order: Enter or F2 edits, Esc cancels.
  - Hovering a script's facts line ("Sửa giá và số người") opens a small form for day price, 20h price, min/max players and duration, with validation; every card, the detail page and the booking form follow the new numbers.
- **Booking from a script.** The place is one line with "Đổi", then date, then group, then times.
- **Home.** "Còn chỗ hôm nay và cuối tuần" sits under the hero: up to six open slots for the current party size, each with its own price, going straight to contact. The sticky detail bar shows day and evening prices and hides while the hero's CTA is on screen.
- **Holds (user decision).** The result reads "Đang giữ chỗ" and "Nhắn quán để xác nhận chỗ", and says the venue will call the given number and may cancel if it cannot reach the guest. Nothing expires automatically. Admin's Hàng đợi has "Giữ chỗ chưa xác nhận", with the T−12h and T−2h reminder stages, "Đã liên hệ được", and "Huỷ · không liên hệ được" behind a confirmation. Automations a5 (T−12h) and a6 (T−2h) were added.
- **Admin day dialog.** It lists approved/suggested shifts and customer slots for that day. Assign buttons say "Thay X bằng Y" when someone is already leading.
- **Small fixes.**
  - Hotline numbers are `tel:` links, and the phone field is `type=tel`.
  - Esc closes the help sheet and dialogs, and dialogs move focus in and back.
  - Star ratings carry "n trên 5".
  - The repeated synopsis block hides when it would only repeat the lede.

| Date | Decision | Rationale |
|---|---|---|
| 2026-10-18 | Holds never auto-expire; admin is reminded at T−12h and T−2h and may cancel if the guest is unreachable | User rule; keeps "system never cancels on its own" from the spec. |
| 2026-10-18 | Admin edits script price, players and duration on the page | User chose canvas editing for structured fields too. |

## Fourth pass: no phantom holds, time requests, conflict-aware assigning — 2026-10-18

The fourth critique scored 28/40, with two P1s, both on the admin side. Changes:

- **No phantom holds (user decision).** A completed form creates a booking in status `pending`. It holds no seats, and the result stamp reads "Chờ bạn nhắn quán". Seats are held only when the guest taps Messenger or Zalo. At that moment the slot is re-checked: if someone else took the last seats, the guest is told and sent back to choose another time. Admin's "Giữ chỗ chưa xác nhận" now lists held bookings the venue has not reached yet, and says whether the guest has messaged.
- **Assign conflicts.** The day dialog flags any shift within four hours of one the person already leads ("trùng ca 14:00 Yandere 3"). Assigning anyway takes a second, explicit tap.
- **Facts form.** The form no longer overflows: inputs shrink to their column, it is 400px wide, and it is one column on small phones.
- **Canvas editor.**
  - Rich edits keep inline accents. Only b/strong/em/i/small/span/br survive, without attributes.
  - Undo steps through intermediate values.
  - The image picker labels its library and states the frame size and orientation, with a minimum width.
  - On phones the toolbar is a single scrolling row (7% of the screen instead of 23%).
- **Weekdays and empty days.** Weekday chips are selectable and labelled "hẹn giờ". Today shows "hết giờ" when nothing fits. Choosing a weekday, or a day with nothing that fits, shows "Gửi giờ bạn muốn" (script, day, time, name, phone). Its requests feed admin's "Yêu cầu giờ ngày thường".
- **Contact step.** A recap sits above the fields: day, time, script, party, format, place, total and the deposit rule, with "Đổi giờ". The duplicate facility box is gone. After a hold, the back link goes home rather than inviting a second booking.
- **Words and small fixes.**
  - Slot states use "Còn n chỗ", "Sắp đủ · còn n" and "Khung mới".
  - "Ghép lẻ / Nguyên team" are explained under the choice.
  - "Theo dõi" became "Báo khi có nhóm".
  - Zalo opens zalo.me.
  - The help sheet has a visible close button.
  - Admin nav starts with Hàng đợi. Zero badges are neutral rather than red.
  - The availability legend sits above the grid, and the name column is sticky.
  - Inline links and text buttons get 44px hit areas.
  - Tapping a field's padding focuses it.
- New asset links carry `?v=4`, so browsers pick up changes.

| Date | Decision | Rationale |
|---|---|---|
| 2026-10-18 | A hold counts only after the guest messages via Messenger/Zalo | User choice against phantom holds blocking peak slots. |

## Fifth pass: hold by channel, honest defaults, previewed images — 2026-10-19

The fifth critique scored 27/40. The pending-hold logic was right, but the UI did not yet say so, which caused three P1s. Changes:

- **One step to hold (user decision).** The contact form ends with "Giữ chỗ qua Messenger" and "Giữ chỗ qua Zalo" instead of "Xác nhận giữ chỗ". One tap validates the form, creates the booking, re-checks seats, starts the hold and opens the chat. The duplicate summary table is hidden; the recap at the top carries it. A phone fallback stays below the buttons.
- **Default date.** Booking from a script opens on the first non-weekday date with a fitting slot, not a fixed T7.
- **Step links.** The contact step has its own link (`#/dat-lich/{script}/{slot}`), so reload and Back keep the chosen time.
- **Admin queue.**
  - Each hold shows the channel and time the guest messaged.
  - Every "hours left" figure comes from the same demo clock, including the static "Nhóm cần quyết định" row and its dialog.
  - The reminder wording now reads "Nhắc admin sau n giờ nữa (mốc 12 giờ trước ca)".
- **Weekday requests.** Choosing a weekday puts "Gửi giờ bạn muốn" first and hides search, cards and groups. The script starts unselected and is required. Required fields are starred, and each error sits under its own field with `aria-invalid`; focus goes to the first error.
- **Image changes.** Every image choice shows a preview in the frame's own proportions first. It warns about orientation mismatch and low resolution, and offers a focal point (Trên/Giữa/Dưới or Trái/Giữa/Phải) that is saved with the edit. Library thumbnails load at once.
- **Admin dialogs.** They have a visible close (×), the secondary button reads "Đóng", and focus returns to the grid cell after an assignment or save. Nav labels are Vietnamese: Hộp thư, Đánh giá, Nội dung web, Cài đặt, Đánh giá về tôi. "Quá SLA" now reads "trễ quá 24 giờ".
- **Smaller fixes.**
  - Home shows four stories, so the grid has no orphan.
  - Explore keeps genres and search visible and puts duration, price and players behind "Lọc thêm".
  - Home slot names wrap to two lines.
  - The deposit info button is 28px with a 44px hit area.
  - On the chat screen the toast sits at the top.
  - The facts form shows formatted prices and how many groups are forming.
  - Copy fixes: news no longer gives a party size; policy allows same-day booking.
- Assets now load with `?v=5`.

| Date | Decision | Rationale |
|---|---|---|
| 2026-10-19 | The Messenger/Zalo button is the submit; there is no separate "confirm" | User choice: removes a screen and the false promise of a hold before contact. |

## Sixth pass: after-hold reassurance, one booking order, drafts — 2026-10-25

The sixth critique scored 28/40 with two P1s. Changes:

- **After the hold.**
  - The guest's booking and chat are stored on this device, so `#/nhom-chat` survives a reload; with no booking it points to Tra cứu.
  - "Chỗ của bạn" restates the rule: the venue will call the given number, and may cancel if it cannot reach the guest; the deposit is 50.000đ per guest, only once the group is full, and is confirmed by hand.
  - "Gửi ảnh chuyển khoản" stays hidden until a deposit is actually due. The help pill is hidden on the chat screen.
- **Deposit (user decision).** 50.000đ per guest, confirmed by hand. In the admin internal group ("Nhóm nội bộ" on Xuất ca), `/xn BK-0191` or `/confirm BK-0191` (optional amount, `150k` accepted) records the deposit, and the bot replies. The command is open to Trực page and admin, not to game masters (user decision 2026-10-25). Pending, cancelled and already-confirmed bookings are refused with a reason.
- **One booking order.** Both entries now follow place (one line, "Đổi") → date → group (one line "2 người · ghép lẻ", "Đổi" opens the controls) → script/time. The generic page no longer repeats the city chips. The stepper has two steps ("Chọn ngày và giờ", "Thông tin và giữ chỗ"), and completed steps show a check. Slot rows show their own price instead of repeating the facility. "Đổi giờ" is used everywhere. The weekday request form no longer asks for the date again.
- **Assigning.** Real overlaps, computed from each script's maximum duration, are blocked with "Trùng giờ …". Tight turnarounds still warn and need a second tap; replacements say whom they replace.
- **Drafts.** Canvas edits are a draft, and customers keep seeing the published version. "Đăng thay đổi" publishes after a confirmation that names forming groups affected by a price change. Leaving with unpublished edits offers Đăng / Giữ bản nháp / Bỏ. Editing text puts the caret at the end instead of selecting everything. Image warnings are separate lines. On phones the toolbar is two rows (page picker; then Hoàn tác, Xem như khách, Đăng thay đổi (n), Xong), 13% of the screen, with every action visible.
- **Smaller fixes.**
  - Home slots let the guest change the party size in place.
  - Genre chips wrap instead of scrolling.
  - The admin and staff navs scroll inside the bar instead of widening the page.
  - Messenger is ink with a blue mark and Zalo is white with a blue border, so they no longer look alike.
  - "Sắp đủ" text is darker.
  - Placeholders read "Ví dụ: …" in italic.
  - Reduced-motion rules cover the new components.
- Assets load with `?v=7`.

| Date | Decision | Rationale |
|---|---|---|
| 2026-10-25 | Deposit 50.000đ/guest, manual confirmation, `/xn` or `/confirm` shortcut | User decision; replaces the 50% assumption. |
| 2026-10-25 | Site edits publish explicitly | Avoid half-finished copy or prices reaching guests. |

## Seventh pass: glossary, guest's hold everywhere, safer commands and publishing — 2026-10-25

The seventh critique scored 28/40. Changes:

- **Glossary.** spec-v0.1.md now has §1.5, which defines:
  - "đủ người": seats held ≥ the script's minimum; pending holds do not count; not the same as "kín chỗ".
  - Four named senses of "xác nhận": giữ chỗ, liên hệ được, xác nhận cọc, khách xác nhận đến.
  - PRODUCT.md now uses the spec's 5 conditions for a Ca. The UI follows the glossary: the admin queue panel is "Chỗ giữ chưa liên hệ được", and a held booking before the group is full is stamped "Đang giữ chỗ", not "Chờ cọc".
- **The guest's hold is findable.** A status strip sits above the chat. Home shows a "Chỗ của bạn" card and the header a booking-code pill while a hold exists. Opening a slot the guest already holds goes to their chat instead of booking twice. Opening a slot that no longer fits says so and returns to the time list (previously a script error).
- **`/xn` and `/confirm` (user decision).** Before the group is full the bot refuses and explains, unless the command ends with `truoc` (e.g. `/xn BK-0191 truoc`), which records an early transfer. Internal-group messages are sorted by time, and the demo clock no longer drifts.
- **Publishing.** The publish dialog lists every change (old → new, including per-field price changes) above the warning about affected groups. Disabled buttons are visibly muted. The leave dialog focuses and highlights "Giữ bản nháp"; "Đăng và thoát" is secondary.
- **Admin on phones.** Queue rows stack into one column with full-width actions. The customer city pill and hold pill are hidden in the staff/admin header.
- **Accessibility and navigation.**
  - Customer nav items are real links (`#/…`), so they can be opened in a new tab or shared.
  - A skip link jumps to the current view's heading.
  - Field errors clear as soon as the value is valid.
  - The overlap reason is tied to its disabled assign button with `aria-describedby`.
  - The help sheet gets a scrim on phones.
- **Copy.** Stepper labels are "1 · Chọn giờ" and "2 · Giữ chỗ". The phone hint says the venue calls that number to reach the guest. The weekday form keeps the asterisk on the label line and pre-fills a returning guest's name and phone. The confirmation no longer links the guest's own number.
- The role formerly called CSKH is "Trực page" throughout. Assets load with `?v=8`.

## Final demo pass — 2026-10-25

The eighth critique held at 28/40 for the fourth time. The user chose to finish the demo with one last pass covering the two P1s plus the document basics:

- **The guest's hold leads Home.** When a hold exists, the "Chỗ của bạn" card sits at the top of Home, above the hero. Its stamp uses light ink on the dark card (≥4.5:1), stays stamp-sized, and the header pill no longer wraps. The pill's accessible name includes the code and the status.
- **Wording follows spec §1.5.**
  - Customer and staff copy no longer calls a slot a "ca" before it is one ("giờ chơi", "khung").
  - "Đủ team" → "Đủ người", and "bỏ qua cọc" → "miễn cọc".
  - Plain "xác nhận" is reserved for "xác nhận cọc". The venue "gọi"/"liên hệ" the guest; it does not "xác nhận" them.
  - The admin queue, automations a5/a6 and the Lịch DM dialog use "chưa liên hệ được" and "Khung giờ trong ngày".
- **Document basics.** `<!doctype html>` and `<html lang="vi">` were added, so the page now renders in standards mode. A 4px overhang of the hero art is clipped with `html{overflow-x:clip}`; no view scrolls sideways at 375 or 1024, and the sticky header still works. Assets load with `?v=9`.

Open items left for the build rather than the demo:
- The guest stamp after an early (`truoc`) deposit.
- Highlighting the changed span in the publish diff.
- Per-route document titles.
- Real genre data beyond "Phá án".

## Admin content coverage — 2026-10-25

The user asked whether admin can edit all content on the customer site. Three gaps were closed:

- **Venue info in one place.** "Nội dung web" → "Thông tin quán" holds the hotline, opening hours, Messenger link and Zalo number, plus each city's facility name and address. Publishing works like site edits: a dialog lists old → new and asks for confirmation. Every mention then follows, including static copy, generated copy, `tel:`/`zalo.me`/`m.me` links, the help sheet and the location meta; changing a value twice, or resetting after a reload, still updates every mention. Addresses show under the facility name in both booking flows. Demo storage is `kbs-venue-v1` in this browser.
- **More of the site is editable in place.**
  - The page picker now includes the city chooser, the booking form (choose time and hold steps), each news article and "Cọc và huỷ".
  - Buttons and links whose other children are only icons or aria-hidden arrows ("Đọc hồ sơ", "Giữ chỗ qua Messenger", "Chọn câu chuyện của bạn →") can have their words edited while the icon stays ("Sửa chữ trên nút").
  - Navigation, chips, slot rows and generated status text stay locked on purpose.
- **Script facts on the page.** Hovering a script's genre line, badge, facts or fact grid opens "Sửa thông số kịch bản". Besides price, players and duration, it now edits:
  - difficulty (1–5), horror (0–5) and minimum age;
  - the badge;
  - genres: 1–4 from every known genre, or a new one.

  New genres appear in Explore's filter. The publish dialog lists each field old → new.

Still not editable from the site: generated status and count strings, bot message templates (they live in "Tự động"), adding or removing scripts and news (forms), page titles, share metadata and image alt text. Assets load with `?v=11`.

## Header and full content control — 2026-10-25

**Header (user request).**
- "Đặt lịch" sits at the far right of the desktop header.
- The city switch uses the same 4px radius as "Đặt lịch" (no longer a pill) and shows a dropdown chevron, drawn as a CSS mask so the text can still truncate. It also carries `aria-haspopup="dialog"`.
- On desktop the city switch sits beside the logo. When the nav collapses (≤1100px), it moves to the right edge.

**Add and remove content in place** (`assets/site-editor-content.js`, same draft → "Đăng thay đổi" flow):
- **Scripts.** In Khám phá, "+ Thêm kịch bản" opens a form: name, cover (upload or library), lede, players, duration, prices, age, difficulty, and 1–4 genres. Each card has "Ẩn kịch bản"; the dialog warns how many slots already hold guests, and those holds stay. Hidden scripts take no new bookings and are listed as "Đang ẩn" with "hiện lại". A new, unpublished script can be dropped outright.
- **News.** "+ Thêm bài tin" covers title, date, image and body. "Gỡ bài" removes an article; removed ones are listed and can be brought back.
- New scripts and articles join the page picker and get their own routes. They stay drafts until published, and the publish dialog lists each addition, hide and restore.

**Page title, share text and image descriptions.**
- "Tiêu đề & chia sẻ" in the editor toolbar sets, per page (each script and each article is its own page):
  - the tab title (with a 60-character counter);
  - the share description (160-character counter);
  - the share image.
- A live preview shows how the link card looks when shared.
- The same dialog lists every content image on that page with its description; missing ones are flagged. The image picker also has a "Mô tả ảnh (alt)" field.
- Titles update per route, and `description`/`og:*` meta tags are written.
- Note for the build: social crawlers only read meta from server-rendered HTML, so the Next.js version must render these per route.

**Fixes found while testing.**
- The editor's tab order, the image list and the skip link now find the view actually on screen. Previously they always used Home.
- Removing the script being viewed falls back to Khám phá instead of throwing.

Assets load with `?v=16`.

## Cleanup and single-file prototype — 2026-10-25

**Remaining issues fixed.**
- **Early deposit.** An early transfer (`/xn … truoc`) shows the guest stamp "Đã chuyển cọc trước", and admin's waitlist shows "Đã chuyển cọc trước: n chỗ · chờ đủ người". It no longer reads as a confirmed deposit.
- **Publish diff.** The dialog centres each text change on the first difference and marks it: struck red for the old part, green for the new.
- **Script cards are links** (`#/kich-ban/…`).
- **Broken script links.** An unknown script link tells the guest and opens Khám phá.
- **Weekday request** uses a time picker ("Giờ muốn bắt đầu").
- **Copy.**
  - Live-region text reads "Có n khung giờ ngày này, m khung hợp với nhóm N người".
  - The phone placeholder follows "Ví dụ:".
  - "Ngày và nhóm chơi" matches the on-screen order.
  - The guest's game master shows "· quán xếp" when no preference was given.
- **Admin.** "Hàng đợi" is renamed "Cần xử lý" and leads both the desktop and mobile admin nav.
- **Misc.**
  - "Chỗ của tôi" is 44px tall.
  - The guest hold pill is hidden while editing the site.

**Single-file prototype.** `exports/kichbansat-prototype.html` (≈2.4 MB) inlines every stylesheet, script and image. The layout module imports Pretext from a data URL so it runs without a server. Only Google Fonts are external. It is regenerated with `python3 scripts/bundle-prototype.py`, includes current local images and scripts, and behaves like `demo-v2.html`.

## Interface refinement — 2026-10-26

The library is an informational destination: its filters cover genre, duration, starting price and player count, and script cards lead with “Đọc hồ sơ”. City and facility are chosen during booking. Facility records support multiple branches per city plus address, NPC availability and period-costume availability. These optional services are requests whose cost is confirmed by the venue; never include an invented price in the total. Schedules are still demo-wide, so the booking UI must disclose that they are illustrative until facility-specific schedule data is connected.

The customer paper surface moves from warm ivory/brass to cool neutral paper and graphite, retaining the deep ink and signature red. Use the existing archive and theatre illustrations as the story imagery. Motion should clarify disclosure and selection state, stay brief and honor reduced-motion preferences.
