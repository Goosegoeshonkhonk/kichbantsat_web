# M4 · Vận hành ca

## Đã triển khai trong phần build hiện tại

- Admin thấy booking chờ liên hệ và có thể xác nhận lịch hoặc huỷ yêu cầu. Hủy trả lại chỗ trong cùng transaction; mọi thao tác ghi audit không chứa số điện thoại.
- Admin tạo tài khoản bằng username/mật khẩu, gán vai trò và cơ sở, đặt lại mật khẩu, khoá/mở tài khoản. Tài khoản mới dùng email alias Supabase nội bộ; đăng nhập nhận username hoặc email.
- Admin không thể tự khoá tài khoản của mình hoặc khoá admin cuối cùng.
- Admin có thể dán/xoá link HTTPS nhóm khách trong chi tiết ca; thao tác được ghi audit. Sau khi xuất ca, nhân viên được phân công thấy link ở “Ca của tôi”. Bot chưa gửi link này cho khách; nội dung màn giữ chỗ vẫn cần báo quán sẽ nhắn link sau.

## Còn phải hoàn thiện

- `payments/deposit`: đã có ghi nhận số tiền cọc, miễn cọc, thời điểm/người ghi và lịch sử; không tự quyết định chính sách cọc.
- `sessions`: đã có kiểm tra năm điều kiện BR-13b (đủ người, tất cả booking xác nhận lịch và cọc hoặc miễn cọc, hồ sơ chốt, DM được gán, phòng được gán), xuất ca có khóa và kiểm tra lại điều kiện trong transaction.
- Admin gán hồ sơ/DM/phòng; không thể đổi phân công hoặc cọc sau khi ca đã xuất. Chặn chồng giờ của cùng người dẫn/phòng; cảnh báo ca của người dẫn cách dưới 4 giờ và yêu cầu xác nhận lần hai. Xác minh lại ở server khi xác nhận, tuần tự hoá cập nhật cạnh tranh theo người dẫn/phòng.
- “Ca của tôi” chỉ hiện ca được phân cho tài khoản hiện tại, chỉ hiện bốn số cuối điện thoại và hiển thị link nhóm nếu admin đã thêm.
- Màn “Cần xử lý” và “Lịch mở bán” có bộ lọc theo cơ sở; màn ca của nhân viên tiếp tục tự giới hạn theo ca được phân công.
- Danh sách tài khoản nhân viên và trang xuất CSV đã có bộ lọc theo cơ sở; phạm vi CSV được ghi trong `export_log`.
- Integration suite trên Supabase dev (RLS và concurrency ghi cọc/khóa ca) hiện qua; unit đã bao phủ chặn chồng giờ và cảnh báo khoảng cách ca. Chưa có E2E trọn vòng staff/admin hoặc cơ sở, phòng và lịch thật để diễn tập. Ghi cọc/miễn cọc có phản hồi rõ; vẫn cần chủ quán chốt policy Q-2 trước khi dùng thật.

## Phụ thuộc

- DB dev và migrations 0012+ cần được apply trước khi dùng màn account thật.
- Q-2 về huỷ sát giờ/cọc phải được chủ quán duyệt trước khi công bố điều khoản hoặc thu tiền.
- Meta/SMS/Telegram không nằm trong M4; thuộc M5 và chờ cấu hình nhà cung cấp.
