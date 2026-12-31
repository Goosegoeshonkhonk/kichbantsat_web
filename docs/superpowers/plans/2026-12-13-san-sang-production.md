# X Kịch Bản Sát · Mục tiêu sẵn sàng lên production

**13/12/2026 · Kế hoạch đang áp dụng trong repo.** Bổ sung các mốc M2–M8 của [lộ trình gốc](2026-11-29-lo-trinh-hoan-thien-website.md). Khi có khác biệt về ưu tiên giao diện, dùng bản này. Đây là yêu cầu và tiêu chí nghiệm thu, chưa phải báo cáo tính năng đã hoàn thành.

## Mục tiêu

Khách mở từ Facebook trên điện thoại có thể tìm một câu chuyện hợp gu, hiểu vì sao phù hợp, đọc hồ sơ và đặt đúng ca. Nhân viên mở từ biểu tượng trên điện thoại, thấy ngay ca được giao và xử lý đúng quyền. Admin tự thay bộ sưu tập, tiêu điểm và chiến dịch theo lịch mà không cần sửa code. Chỉ đề xuất mở bán thử tại một cơ sở sau khi có bằng chứng về UX, dữ liệu thật, bảo mật, hiệu năng và vận hành.

**Đã chốt với chủ tiệm** — màn hình đầu tiên trên điện thoại ưu tiên **Mới ra · Đang hot · Dễ nhập môn**, theo thứ tự này. Chọn thành phố có thể bỏ qua khi khám phá. Không có popup, màn chào hay ảnh toàn màn hình che ba lối vào. Tách phần đọc với đặt lịch. Chỉ hiển thị cơ sở cho khách, phòng thuộc nghiệp vụ nội bộ. Không tự commit, push hoặc deploy.

**Đề xuất để triển khai và kiểm thử** — các ngưỡng kinh nghiệm, thời hạn hiển thị, quy tắc xếp hạng và bố cục cụ thể bên dưới có thể điều chỉnh. Chưa coi đó là số liệu hay chính sách của tiệm.

## Điểm xuất phát

| Đã kiểm tra trong repo | Việc cần làm tiếp |
| --- | --- |
| Trang chủ đưa một `featuredScenarioId` lên đầu danh sách. CMS có nháp, xem trước, xuất bản và hoàn tác. | Tách tuyển tập, vị trí tiêu điểm và quảng bá. Mở rộng CMS hiện tại. |
| Thư viện dùng biểu mẫu GET. Số người đang cố định 5 hoặc 6. Dữ liệu có thể loại, độ khó, độ sợ, tuổi, thời lượng, khoảng người và giá. | Dùng khoảng người thật, thêm ngày ra mắt và đánh giá độ phù hợp do tiệm duyệt. |
| Sáu hồ sơ mẫu trong [seed dev](../../../db/seed/data.ts) đều có thẻ Phá án. Có ảnh sân khấu và kho hồ sơ. | Cần mẫu thử đa thể loại và nội dung thật có nguồn. Không gắn nhãn mới/hot hoặc dễ chơi tùy tiện. |
| Trang nhân viên đã có “Ca của tôi”. Chưa tìm thấy manifest riêng. | Làm lối vào từ màn hình chính, kiểm tra phân quyền và phiên đăng nhập trên máy thật. |
| Worker loại bỏ một số script Next trên trang chỉ đọc. Kết quả Lighthouse trước tối ưu còn vượt ngưỡng. | Kiểm tra tương tác trên chính bản Worker. Đo lại trước khi thêm hiệu ứng và sau mỗi thay đổi lớn. |

## 1 · Làm màn hình đầu tiên trước

**Đã chọn B cho trang chủ và A cho từng tuyển tập.** [Bản thử tương tác](../../../prototype/exports/kbs-nhap-vai.html) chạy ngoại tuyến. Trang chủ điện thoại giữ ba vé ngang. Desktop hiển thị một thẻ vừa khung nhìn, chuyển bằng cuộn tự nhiên hoặc tab chữ có gạch đỏ trượt. Câu dẫn “Hôm nay, bạn muốn là ai?”. Không dùng ghim 3D, ngôi sao hay dấu trang trí chồng nhau.

**Đọc hồ sơ** mở hẳn trang riêng. Giữ bộ lọc, thẻ và vị trí khi quay lại. Nhãn trên bìa theo bộ sưu tập, tối đa hai nhãn trên trang chi tiết. Có thể chạm hai tờ ghi chú, kéo dây giữa chúng hoặc dùng bàn phím để đọc gợi ý không tiết lộ đáp án. Không bắt người chơi giải đố để xem thông tin hoặc đặt lịch.

**Phạm vi** — [Kế hoạch chi tiết về ghép kèo, nhận diện, bảng xếp hạng, DM và Google](2026-12-13-kham-pha-ghep-keo-seo.md) là một phần của mục tiêu phát hành. Bản HTML dùng dữ liệu minh họa. Mọi luồng khách thật phải được tích hợp và nghiệm thu trên Next.js.

| Màn | Thứ tự nội dung và thao tác | Điều kiện đạt |
| --- | --- | --- |
| Trang chủ | Ba tuyển tập → tư vấn → Ghép kèo → bảng xếp hạng → kho hồ sơ → chỉ số, giới thiệu và DM → tin có ảnh và cơ sở | Thấy cả ba lối vào ở 375 × 667 khi đủ dữ liệu. Tự đổi tranh trong thẻ, tối đa 5 kịch bản mỗi bộ. Giữ nguyên vị trí và đích bấm của bộ sưu tập. |
| Thư viện | Tìm theo tên, thể loại, lọc thêm thời lượng/giá/người, số kết quả và xóa lọc | Dùng khoảng min–max theo dữ liệu. Quay lại từ hồ sơ vẫn giữ bộ lọc và vị trí đọc. Không lọc theo tồn chỗ. |
| Hồ sơ | Bìa, lời dẫn không lộ tình tiết, hợp với ai, mức sợ và khó riêng, thông tin thực tế → “Đặt lịch” | Link trực tiếp hoạt động. Không cần tài khoản, thành phố, số người hay lịch để đọc. |
| Đặt lịch | Mang theo hồ sơ, chọn thành phố/cơ sở, nhóm và ca, dịch vụ thêm theo cơ sở, liên hệ, kiểm lại trước khi gửi | Đổi cơ sở xóa lựa chọn không còn hợp lệ. Báo rõ hết chỗ, tránh gửi trùng, phân biệt tiếp nhận với xác nhận. |
| Tin tức | Ảnh ngang có điểm lấy nét, ngày, tiêu đề, tóm tắt và liên kết | Ba cột đều hàng trên màn rộng, một cột dễ đọc trên điện thoại. Có ảnh dự phòng đúng chủ đề, không phóng bìa dọc đến mất chữ. |

### Hình ảnh và chuyển động

- Giữ [hệ thiết kế](../../../DESIGN.md) với nền mực, giấy sáng trung tính và đỏ X. Tờ chương trình là khung chung. Mỗi câu chuyện có ánh sáng và bảng màu riêng. Chỉ dùng dây nối manh mối ở nơi phù hợp, không phủ vàng, không đóng nhiều dấu lên bìa.
- Bộ minh họa đầu gồm tờ chương trình vừa bóc mép cho Mới ra, đèn sân khấu rọi vào ghế cho Đang hot, tấm vé đầu tiên cho Dễ nhập môn. Dùng tranh sân khấu nhiều lớp ở vùng tiêu điểm. Thử thêm thế giới vui nhộn, tình cảm, cổ trang Nhật/Trung và kinh dị. Ảnh trang trí không thay poster chính thức.
- Khi khách đổi tuyển tập, mép trang chuyển nhẹ và chỉ đỏ trượt tới mục đã chọn trong 150–250 ms. Một lần mở tờ chương trình ở vùng tiêu điểm, tối đa 600 ms. Nút phản hồi trong 100–150 ms. Nội dung luôn đọc được, không đợi hoạt ảnh. Giảm chuyển động giữ trạng thái bằng màu, chữ và gạch chân. Chỉ chạy chuyển cảnh khi thẻ còn trong màn hình. Có nút dừng, tôn trọng giảm chuyển động, không tự phát âm thanh hay cuộn cưỡng bức.
- Đặt trước kích thước ảnh, xuất ảnh theo cỡ hiển thị, chỉ ưu tiên ảnh lớn nhất trên màn đầu. Chữ chính là văn bản. Nội dung quảng bá và đường dẫn cần dùng được khi Worker không tải React trên trang đọc. Dùng liên kết/GET làm nền, chỉ thêm script nhỏ khi cần, kiểm tra trực tiếp bản Worker.

## 2 · Tuyển tập và tiêu điểm do tiệm quản lý

| Vị trí | Nguồn và cách chọn | Khi thiếu dữ liệu |
| --- | --- | --- |
| Mới ra | Ngày ra mắt thực tại tiệm, mới nhất trước. Đề xuất cửa sổ 30 ngày, chỉnh được. Không lấy ngày nhập liệu hoặc ngày sửa giá. | Báo chưa có hồ sơ mới và dẫn sang thư viện. Không đổi nhãn hồ sơ cũ. |
| Đang hot | Lúc đầu dùng danh sách có người duyệt, ghi rõ “Tiệm tuyển chọn”. Khi đủ dữ liệu, đề xuất dựa vào ca đã chơi trong 28 ngày, loại hủy, trùng và dữ liệu thử. | Không bịa số lượt hoặc thứ hạng. Chỉ bật xếp hạng tự động khi có nguồn dữ liệu chứng minh ca đã diễn ra. |
| Dễ nhập môn | Tiệm xác nhận luật dễ theo, mức hỗ trợ của người dẫn, độ nặng nhập vai và lý do phù hợp. | Không tự suy ra từ mức kinh dị hoặc độ khó. Đưa khách tới tư vấn nếu chưa có lựa chọn đã duyệt. |
| Tiêu điểm | Nhiều hồ sơ được hẹn lịch, ưu tiên theo phạm vi thành phố, thứ tự và thời hạn. Một vị trí hiển thị một nội dung tại một thời điểm. | Dùng lựa chọn cũ nếu còn hợp lệ, sau đó ẩn khối. Không tự ghi đè các tuyển tập hoặc điểm tư vấn. |

- Mở rộng `db/schema/scenarios.ts`, `modules/content`, `contracts/content` và trình biên tập hiện tại. Tách dữ liệu hồ sơ khỏi thành viên bộ sưu tập và lịch hiển thị. Có bản nháp, thứ tự, ngày bắt đầu/kết thúc, người sửa, nhật ký, xem trước tại thời điểm bất kỳ và hoàn tác. Dùng giờ Việt Nam, tính từ lúc bắt đầu đến trước lúc kết thúc.
- Khi chồng lịch, ưu tiên phạm vi thành phố khớp, sau đó ưu tiên do admin đặt, rồi thứ tự ổn định. Không chọn thành phố vẫn xem được toàn bộ thư viện. Không để bộ nhớ đệm của thành phố này xuất hiện ở thành phố khác. Chỉ đưa hồ sơ đã đăng vào kết quả. Khi gỡ bài phải mất khỏi mọi vị trí.
- Giữ tương thích với cấu hình cũ trong lúc chuyển đổi. Làm mới cache khi xuất bản, gỡ hoặc hoàn tác. Tại ranh giới thời gian, tính lại lịch hoạt động từ dữ liệu đã cache hoặc buộc cache hết hạn đúng mốc. Kiểm thử cả khi không có thao tác ghi mới.

## 3 · “Chọn giúp mình” trong khoảng ba câu hỏi

1. **Bạn đã chơi bao nhiêu kịch bản?** Lần đầu hoặc 0–2, 3–5, 6–12, trên 12. Mốc 6 chỉ thuộc nhóm 6–12. Có thể bỏ qua khi nhóm có nhiều trình độ.
2. **Hôm nay bạn muốn cảm giác gì?** Cười cùng bạn, suy luận, nhập vai, rung động, hồi hộp hoặc khám phá thế giới cổ trang. Cho chọn nhiều, có lựa chọn tránh kinh dị và đánh dấu hồ sơ đã chơi.
3. **Nhóm có giới hạn nào không?** Tùy chọn số người, thời gian và ngân sách. Cho xem kết quả ngay nếu chưa biết. Không hỏi số điện thoại và không yêu cầu đăng nhập.

Loại hồ sơ ẩn, đã chơi và vi phạm giới hạn khách đã chọn. Không tự nới điều kiện tránh kinh dị, tuổi hay sức chứa. Nếu giá theo khung giờ khác nhau, ghi rõ mức nào phù hợp. Xếp theo gu và mức phù hợp do tiệm gắn, dùng kinh nghiệm để ưu tiên thay vì mặc định chơi lâu là thích khó hoặc thích sợ. Trả tối đa ba hồ sơ khác nhau, mỗi hồ sơ kèm lý do và điểm cần cân nhắc. Cho đổi câu trả lời, xem toàn bộ hoặc đọc hồ sơ. Nếu trống, chỉ ra điều kiện có thể đổi và đường liên hệ tiệm.

**Ca thử** — 0, 2, 3, 5, 6, 12, 13 và bỏ qua. Nhóm mới muốn vui, người chơi nhiều tránh kinh dị, nhóm có người mới và người chơi lâu, nhóm chỉ đủ thời gian cho một kịch bản, hết kết quả, nội dung bị gỡ. Gợi ý phải giải thích được bằng dữ liệu. Chạy bằng quy tắc trong module nội dung trước, chưa cần dịch vụ AI.

## 4 · Banner, popup và nội dung từ tiệm

- Admin chọn loại, vị trí, ảnh mobile/desktop, văn bản thay thế, lời mời, liên kết, thành phố/cơ sở, thời hạn, ưu tiên và tần suất. Nháp → xem thử trên điện thoại/máy tính → hẹn giờ hoặc đăng → tạm dừng, hết hạn hoặc hoàn tác. Chỉ người có quyền xuất bản mới đổi nội dung công khai. Không cho chèn HTML hoặc script tùy ý.
- Banner nằm sau tuyển tập. Popup đề xuất chỉ mở sau tương tác, tối đa một lần mỗi chiến dịch trong 7 ngày trên trình duyệt. Không chồng với chọn thành phố hoặc tư vấn, không hiện ở đặt lịch, tra cứu và portal. Có nút đóng dễ chạm, Escape, quản lý tiêu điểm bàn phím và trả về vị trí cũ. Nếu không nhớ được trạng thái đóng thì dùng banner. Không tự mở lại khi quay về.
- Nguồn ưu tiên là [page X Kịch Bản Sát](https://www.facebook.com/kichbansat). Lượt kiểm 13/12 bị Facebook chặn truy cập tự động. Chưa xác minh được bài nào trong lượt này. Chỉ dùng thông tin do tiệm cung cấp hoặc có nguồn kiểm tra được. Chưa coi bài đánh giá của khách là nguồn chính thức.
- Lập lô nháp đầu bằng [bảng đối chiếu](../../notes/noi-dung-ra-mat.md). Đối chiếu bài gốc, ghi ngày, kiểm tra quyền dùng ảnh, tóm tắt bằng lời của tiệm, bỏ nội dung tiết lộ cốt truyện. Dùng URL nguồn và mã hồ sơ để tránh nhập trùng. Không nhập bình luận hoặc thông tin người chơi. Chỉ xuất bản sau khi đối chiếu với tiệm.

## 5 · Nhân viên ghim “Ca của tôi” trên điện thoại

- Manifest riêng cho portal, tên ngắn dễ nhận, biểu tượng X riêng, chế độ cửa sổ độc lập, mở tại `/nhan-vien`. Gợi ý ghim theo trình duyệt, gồm hướng dẫn thủ công trên iPhone và Android. Không biến trang khách thành ứng dụng nội bộ. Tham khảo [hướng dẫn Next.js](https://nextjs.org/docs/app/guides/progressive-web-apps).
- Mở từ biểu tượng → kiểm tra phiên → nếu cần thì đăng nhập bằng tài khoản do admin tạo → trở về đúng ca. Đưa ca sắp tới, giờ, cơ sở, hồ sơ, NPC/trang phục và liên kết nhóm lên trước. Người dẫn chỉ thấy ca của mình. Nhân viên trực có đường tới hàng chờ trong phạm vi được cấp. Phân quyền lại trên máy chủ.
- Tải lại khi ứng dụng trở về màn hình trước. Mất mạng phải báo rõ và ngăn xác nhận cọc/xuất ca. Không lưu dữ liệu khách, token hay phản hồi riêng tư vào bộ nhớ đệm ngoại tuyến. Thử đăng xuất, đổi tài khoản, phiên hết hạn và quyền bị thu hồi trên máy đã ghim. Không hứa thông báo đẩy hay sửa dữ liệu ngoại tuyến trong đợt này.

## 6 · Thứ tự triển khai và tiêu chí chấp nhận

| Đợt | Việc theo thứ tự phụ thuộc | Bằng chứng cần có trước khi đánh dấu đạt |
| --- | --- | --- |
| 1 · UX và dữ liệu mẫu | Kiểm tra B → A đã chọn, thử tên dài, thiếu ảnh, 0/1/6/nhiều hồ sơ. Đo lại bản Worker hiện có. | Ảnh đối chiếu ở 375 và 390 px, 1440 px, báo cáo trước thay đổi. |
| 2 · Khám phá | Dữ liệu và CMS tuyển tập → trang chủ, thư viện, hồ sơ → tư vấn. Tối ưu ảnh và chuyển động cùng lúc. | Từ đường dẫn chia sẻ tới hồ sơ và sang đặt lịch đúng kịch bản. Test mốc kinh nghiệm, lọc, gỡ bài và cache. |
| 3 · Biên tập | Thêm chỉ số, trang giới thiệu, DM, xếp hạng hai thị trường, lịch tiêu điểm, banner và popup. Chuẩn bị nội dung thật song song từ đợt 1. | Xem trước, đăng, tự hết hạn, tắt khẩn, hoàn tác. Hai thành phố không lẫn nội dung. |
| 4 · Vận hành | Portal ghim được, luồng ca, mở kèo, vào kèo và giữ chỗ trên dữ liệu thử. Có thể làm song song đợt 2. | Video hoặc biên bản iOS và Android, kiểm tra quyền, đăng nhập lại, mất mạng và thao tác lặp. |
| 5 · M8 | Xác minh domain và SEO, hoàn tất phụ thuộc thật, diễn tập mở một cơ sở, chốt báo cáo đạt/chưa đạt. | Bằng chứng từng mục dưới đây. Việc mở bán và triển khai thật là quyết định riêng của chủ tiệm. |

### Điều kiện đề xuất lên production

- [ ] **UI** — kiểm tra 320/375/390/430/768/1440 px, phóng chữ, bàn phím ảo, điều hướng bằng bàn phím, trình đọc màn hình và giảm chuyển động. Không tràn ngang, nút chính không bị che, vùng chạm tối thiểu 44 × 44 px, ô nhập từ 16 px. Có trạng thái chờ, trống, lỗi, thử lại và thành công. Có ảnh màn hình kèm kết quả sau sửa.
- [ ] **Hiệu năng** — chạy [Lighthouse](../../../lighthouserc.json) mobile ba lần mỗi trang chủ và đặt lịch, trung vị ≥90 điểm, LCP ≤2,5 giây, JS tải ≤100 KiB mỗi trang. Đo cả khi có cơ sở, ca và kiểm tra chống bot. Không coi trang đặt lịch trống là bằng chứng đạt. Giữ nguyên ngưỡng. [Số đo ban đầu](../../notes/opennext-issues.md) chưa đạt.
- [ ] **Chức năng và quyền** — lint, TypeScript, unit, tích hợp DB, trình duyệt và build Worker đạt. Kiểm thử nguyên nhóm và ghép lẻ từ giữ chỗ đến tra cứu, nhân viên xác nhận cọc, phân người dẫn, xuất ca, nhắc lịch. Kiểm tra tranh chỗ cuối, gửi lại, hủy, không nhân đôi thông báo, ẩn dữ liệu và giới hạn quyền theo cơ sở.
- [ ] **Dữ liệu** — xác minh trạng thái migration 0030–0032 trước khi thay đổi, thử migration mới trên DB tách biệt. Đối soát giá, lịch, cơ sở, phụ phí và nội dung. Không đưa dữ liệu thử lên production. Chốt xử lý cọc khi hủy sát giờ với chủ tiệm.
- [ ] **Hạ tầng và vận hành** — đối chiếu [M8 gốc, mục 6](2026-11-29-lo-trinh-hoan-thien-website.md#6-checklist-ra-mắt-m8). Xác minh Supabase production, tên miền, Cloudflare, cache, Cron, Turnstile, giám sát lỗi, nhà cung cấp thông báo, quyền xuất dữ liệu và đối soát. Chạy thử khôi phục backup và phương án quay lại bản trước. Ghi rõ dịch vụ chưa bật. Đào tạo nhân viên, chạy song song kênh cũ 1–2 tuần sau khi được phép mở bán.

Mỗi lần kiểm tra ghi ngày, phiên bản, môi trường, thiết bị, bằng chứng và người xử lý phần còn thiếu. Đánh dấu riêng “đã có code”, “đã kiểm thử” và “đã xác minh trên môi trường thật”. Không dùng kết quả build thay cho nghiệm thu.
