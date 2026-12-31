import type { Metadata } from "next";
import styles from "./page.module.css";

export const metadata: Metadata = {
  robots: { index: false },
  title: "Chính sách bảo mật",
  description: "X Kịch Bản Sát thu những dữ liệu nào khi bạn giữ chỗ, dùng để làm gì, lưu ở đâu và bao lâu.",
};

// Draft for the venue to approve (plan Task 6 step 10, spec 7.2). Not legal advice (spec 7.4).
export default async function PrivacyPage() {
  const contact = "nhắn Messenger của quán";

  return (
    <main className={styles.page}>
      <article className={`${styles.paper} surface-paper`}>
        <span className={styles.draft}>Bản nháp, chờ quán duyệt</span>
        <h1>Chính sách bảo mật</h1>
        <p>
          Trang này nói rõ X Kịch Bản Sát thu những dữ liệu nào khi bạn giữ chỗ, dùng để làm gì, lưu ở đâu và bao lâu. Bạn
          không cần tạo tài khoản để chơi.
        </p>

        <h2>Dữ liệu chúng tôi thu</h2>
        <ul>
          <li>Tên và số điện thoại bạn để lại khi giữ chỗ.</li>
          <li>Số người, kịch bản, ngày giờ chơi và ghi chú bạn gửi người dẫn.</li>
          <li>Lựa chọn ghép nhóm, DM, dịch vụ thêm và nhu cầu hướng dẫn lần đầu.</li>
          <li>Điểm và nhận xét bạn tự nguyện gửi sau buổi chơi, gắn với mã giữ chỗ để kiểm tra.</li>
          <li>Mã cuộc trò chuyện Messenger hoặc Zalo, nếu bạn nhắn quán qua kênh đó.</li>
        </ul>

        <h2>Dùng để làm gì</h2>
        <ul>
          <li>Giữ chỗ và xác nhận ca chơi của bạn. Kèo công khai chỉ hiện kịch bản, cơ sở, thời gian và số người.</li>
          <li>Đăng nhận xét ẩn danh sau khi bạn đồng ý và tiệm duyệt. Bạn có thể yêu cầu gỡ qua tiệm.</li>
          <li>Nhắn lịch nhắc, xin cọc và báo khi lịch thay đổi.</li>
          <li>Liên hệ lại khi quán cần đổi giờ hoặc phòng.</li>
          <li>Giới hạn số lần tra cứu yêu cầu để bảo vệ thông tin đặt chỗ.</li>
        </ul>
        <p>Chúng tôi không bán dữ liệu của bạn và không dùng nó để chạy quảng cáo.</p>

        <h2>Lưu ở đâu</h2>
        <p>
          Dữ liệu nằm trong cơ sở dữ liệu của Supabase đặt tại Singapore. Website chạy trên Cloudflare. Tin nhắn đến bạn được
          gửi qua Meta (Messenger) hoặc nhà cung cấp SMS. Các bên này chỉ xử lý dữ liệu để làm đúng những việc trên.
        </p>

        <h2>Lưu bao lâu</h2>
        <p>
          Thông tin đặt chỗ được giữ 24 tháng sau ngày chơi. Sau đó tên và số điện thoại được xoá, quán chỉ giữ số liệu tổng
          như số ca và số khách.
        </p>
        <p>Để giới hạn thử mã tra cứu, website giữ mã băm IP trong tối đa 24 giờ; không giữ địa chỉ IP thô trong bảng tra cứu.</p>

        <h2>Xem hoặc xoá dữ liệu</h2>
        <p>
          Muốn xem, sửa hoặc xoá dữ liệu của mình, bạn {contact}. Quán sẽ xử lý và báo lại cho bạn khi xong. Chỗ đã giữ sắp
          tới sẽ được huỷ khi dữ liệu bị xoá.
        </p>

        <p className={styles.updated}>Cập nhật lần cuối: 29/11/2026.</p>
      </article>
    </main>
  );
}
