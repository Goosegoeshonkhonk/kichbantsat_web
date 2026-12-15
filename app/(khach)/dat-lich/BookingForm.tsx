import { isBookingPreview } from "@/lib/preview";
import type { listPublicBookingOptions } from "@/modules/booking";
import styles from "@/ui/booking.module.css";
import Link from "next/link";

type Options = Awaited<ReturnType<typeof listPublicBookingOptions>>;
export function BookingForm(
  props: Omit<Options, "slots"> & {
    slots: (Omit<Options["slots"][number], "startAt" | "endAt"> & { startAt: string; endAt: string })[];
    defaultLocation?: string;
    defaultScenario?: string;
    defaultSlot?: string;
    defaultCity: string | null;
    defaultDm: string;
    mode?: "open" | "join";
  },
) {
  const { locations, mode } = props;
  const preview = isBookingPreview();
  const siteKey = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  if (!locations.length)
    return (
      <section className={styles.empty}>
        <h2>Chưa có cơ sở mở đặt lịch trực tuyến</h2>
        <p>Nhắn tiệm để được tư vấn kịch bản và lịch chơi phù hợp.</p>
        <a href="https://www.facebook.com/kichbansat" target="_blank" rel="noopener noreferrer">
          Nhắn tiệm qua Facebook ↗
        </a>
      </section>
    );
  return (
    <div data-booking>
      <noscript>
        Vui lòng bật JavaScript để xem lịch và xác minh yêu cầu. Bạn cũng có thể nhắn tiệm qua Facebook.
      </noscript>
      <form data-trial={preview?"true":undefined} method="post" action="/api/booking" className={styles.form} data-options={JSON.stringify(props)}>
        {mode && (
          <>
            <input type="hidden" name="mode" value={mode} />
            <h2 className={styles.kicker}>{mode === "join" ? "VÀO KÈO" : "MỞ KÈO MỚI"}</h2>
            <p>
              Chọn số người đi cùng, tính cả bạn. Kèo dừng nhận khi đủ chỗ hoặc trước
              giờ chơi 30 phút.
            </p>
          </>
        )}
        <label className={styles.trap} aria-hidden="true">
          Website
          <input name="website" tabIndex={-1} autoComplete="off" />
        </label>
        <section className={styles.step}>
          <span className={styles.number}>01</span>
          <div className={styles.stepBody}>
            <h2>Chọn nơi chơi</h2>
            <label>
              Thành phố
              <select name="city" required />
            </label>
            <label>
              Cơ sở
              <select name="locationId" required />
            </label>
          </div>
        </section>
        <section className={styles.step}>
          <span className={styles.number}>02</span>
          <div className={styles.stepBody}>
            <h2>Chọn hồ sơ và số người</h2>
            <label>
              Hồ sơ
              <select name="scenarioId" required />
            </label>
            <label>
              Số người
              <select name="playerCount" required />
            </label>
          </div>
        </section>
        <section className={styles.step}>
          <span className={styles.number}>03</span>
          <div className={styles.stepBody}>
            <h2>Chọn ca còn chỗ</h2>
            <label>
              Người dẫn (DM)
              <select name="dm" />
            </label>
            <label>
              Ngày và giờ
              <select name="slotId" required />
            </label>
            <p className={styles.note} data-empty hidden>
              Chưa có ca phù hợp trong 14 ngày tới. Thử đổi người dẫn, cơ sở hoặc{" "}
              <Link href="/ghep-keo">xem kèo đang mở</Link>.
            </p>
            <label className={styles.check} hidden>
              <input type="checkbox" name="npcRequested" />
              Thêm NPC · tiệm xác nhận chi phí
            </label>
            <label className={styles.check} hidden>
              <input type="checkbox" name="costumeRequested" />
              Trang phục cổ trang · tiệm xác nhận chi phí
            </label>
          </div>
        </section>
        <section className={styles.step}>
          <span className={styles.number}>04</span>
          <div className={styles.stepBody}>
            <h2>{preview ? "Lịch bạn chọn" : "Để tiệm liên hệ"}</h2>
            <label className={styles.check}>
              <input name="firstTime" type="checkbox" /> Lần đầu chơi, mình cần DM hướng dẫn.{" "}
              <Link href="/huong-dan-tan-thu" target="_blank">
                Xem hướng dẫn ↗
              </Link>
            </label>
            {preview ? <p className={styles.note}>Dùng thông tin giả lập. Phiếu sẽ hiện trong mục Cần xử lý của admin. Bạn có thể hủy trên phiếu khi đang chờ xác nhận.</p> : <><label>
              Họ tên
              <input name="name" autoComplete="name" minLength={2} maxLength={120} required />
            </label>
            <label>
              Số điện thoại
              <input
                name="phone"
                type="tel"
                autoComplete="tel"
                inputMode="tel"
                placeholder="09xx xxx xxx"
                maxLength={24}
                required
              />
            </label>
            <label className={styles.check}>
              <input type="checkbox" name="consent" required />
              Tôi đồng ý để tiệm liên hệ xác nhận yêu cầu. <Link href="/chinh-sach-bao-mat">Thông tin dữ liệu</Link>
            </label></>}
            <p className={styles.note} data-recap aria-live="polite" />
            {preview ? null : siteKey ? (
              <div data-verify={siteKey} aria-label="Xác minh yêu cầu đặt lịch" />
            ) : (
              <p className={styles.error}>Tiệm chưa bật xác minh an toàn. Hiện chưa thể nhận yêu cầu đặt lịch.</p>
            )}
            <p className={styles.error} role="alert" />
            <button type="submit" className={styles.submit} disabled>
              {preview ? "Đặt thử →" : "Gửi yêu cầu giữ chỗ →"}
            </button>
          </div>
        </section>
      </form>
      <section className={styles.success} hidden tabIndex={-1}>
        <p className={styles.kicker}>{preview ? "ĐÃ ĐẶT THỬ" : "ĐÃ GHI NHẬN YÊU CẦU"}</p>
        <h2>
          Mã giữ chỗ <span />
        </h2>
        <p>{preview ? "Đã gửi vào hàng chờ của admin. Mở phiếu để kiểm tra hoặc hủy." : "Tiệm sẽ liên hệ để xác nhận. Lưu đường dẫn này để tra cứu và gửi đánh giá sau buổi chơi."}</p>
        <a data-receipt>{preview ? "Xem phiếu và hủy đặt thử →" : "Xem lại yêu cầu →"}</a>
        <p>
          <a data-messenger hidden target="_blank" rel="noopener noreferrer">
            Nhắn tiệm về yêu cầu này ↗
          </a>
        </p>
      </section>
    </div>
  );
}
