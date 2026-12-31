import { isBookingPreview } from "@/lib/preview";
import type { listPublicBookingOptions } from "@/modules/booking";
import styles from "@/ui/booking.module.css";
import menu from "@/contracts/menu-covers.json";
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
  const selected = props.scenarios.find(s=>s.slug===props.defaultScenario);
  function thumbnail(s: Options["scenarios"][number]) {
    const local = menu.some(c=>c.url===s.coverUrl || (s.coverUrl?.startsWith("/covers/") && s.coverUrl.endsWith(".jpg") && c.url==="/covers/menu/"+s.slug+".webp"));
    return local ? "/covers/thumb/"+s.slug+"-144.webp" : s.coverUrl?.replace(/(\/storage\/v1\/object\/public\/.*)\/960\.webp$/,"$1/480.webp") || "/illustrations/archive-mobile.webp";
  }
  const enhanced = {...props,scenarios:props.scenarios.map(s=>({...s,thumb:thumbnail(s)}))};
  const joining = mode==="join";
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
      <script src="/booking-thumbs.js" defer />
      <noscript>
        Vui lòng bật JavaScript để xem lịch và xác minh yêu cầu. Bạn cũng có thể nhắn tiệm qua Facebook.
      </noscript>
      <Link href={mode ? "/ghep-keo" : "/kich-ban"}>{mode ? "← Ghép kèo" : "← Kho kịch bản"}</Link>
      {!props.slots.length && <p className={styles.noSlots}>Chưa có ca mở trong 14 ngày tới. <a href="https://m.me/kichbansat" rel="noopener noreferrer" target="_blank">Nhắn tiệm chọn giờ ↗</a></p>}
      <form data-join={joining||undefined} data-trial={preview?"true":undefined} method="post" action="/api/booking" className={styles.form} data-options={JSON.stringify(enhanced)}>
        {mode && (
          <>
            <input type="hidden" name="mode" value={mode} />
            <h2 className={styles.kicker}>{mode === "join" ? "VÀO KÈO" : "MỞ KÈO MỚI"}</h2>
            <p hidden={joining}>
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
            <h2>{joining ? "Thông tin kèo" : "Chọn kịch bản"}</h2>
            {joining && <p className={styles.note} data-fixed/>}
            {mode !== "join" && <div className={styles.gallery} data-finder>
              <div className={styles.filters}>
                <input type="search" placeholder="Tên kịch bản" aria-label="Tìm kịch bản" />
                <select data-people aria-label="Lọc theo số người"><option value="">Số người</option>
                  {Array.from(new Set(props.scenarios.flatMap(s=>Array.from({length:s.playersMax-s.playersMin+1},(_,i)=>s.playersMin+i)))).sort((a,b)=>a-b).map(n=><option value={n} key={n}>{n} người</option>)}
                </select>
                <select data-length aria-label="Thời lượng tối đa"><option value="">Thời lượng</option>
                  {[3,3.5,4,4.5,5,6].map(t=><option key={t} value={t*60}>Đến {t.toLocaleString("vi-VN")} giờ</option>)}
                </select>
                <select data-price aria-label="Khoảng giá mỗi người"><option value="">Khoảng giá</option>
                  <option value="0-199999">Dưới 200k</option><option value="200000-249999">200–249k</option>
                  <option value="250000-299999">250–299k</option><option value="300000-999999999">Từ 300k</option>
                </select>
              </div>
              <div data-results aria-label="Kịch bản phù hợp">{selected && <button type="button" aria-pressed="true" data-id={selected.id}><img alt="" width={144} height={192} fetchPriority="high" src={thumbnail(selected)} srcSet={thumbnail(selected).startsWith("/covers/thumb/") ? thumbnail(selected)+" 1x, "+thumbnail(selected).replace("-144.webp","-288.webp")+" 2x" : undefined}/><strong>{selected.name}</strong></button>}</div>
            </div>}
            <label hidden={joining}>
              Kịch bản
              <select name="scenarioId" required />
            </label>
            <label>
              {joining ? "Số người muốn ghép" : "Bạn đang có bao nhiêu người?"}
              <select name="playerCount" required />
            </label>
          </div>
        </section>
        <section className={styles.step} hidden={joining}>
          <span className={styles.number}>02</span>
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
        <section className={styles.step} hidden={joining || !props.slots.length}>
          <span className={styles.number}>03</span>
          <div className={styles.stepBody}>
            <h2>Chọn ca còn chỗ</h2>
            <label>
              Người dẫn (DM) · Tùy chọn
              <select name="dm" />
            </label>
            <label>
              Ngày và giờ
              <select name="slotId" required />
            </label>
            <div className={styles.times} data-times aria-label="Chọn nhanh giờ chơi" role="group" />
            <p className={styles.note} data-empty hidden>
              Chưa có ca phù hợp trong 14 ngày tới. Thử đổi cơ sở,{" "}
              <Link href="/ghep-keo">xem kèo đang mở</Link> hoặc <a href="https://www.facebook.com/kichbansat" target="_blank" rel="noreferrer">nhắn tiệm tìm giờ ↗</a>.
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
        <section className={styles.step} data-contact>
          <span className={styles.number}>{joining?"02":"04"}</span>
          <div className={styles.stepBody}>
            <h2>Tiệm liên hệ với bạn qua đâu?</h2>
            <label hidden={joining} className={styles.check}>
              <input name="firstTime" type="checkbox" /> Lần đầu chơi, mình cần DM hướng dẫn.{" "}
              <Link href="/huong-dan-tan-thu" target="_blank">
                Xem hướng dẫn ↗
              </Link>
            </label>
            {preview && <p className={styles.note}>Bản thử · Chỉ nhập thông tin giả.</p>}
            <label>Tên của bạn
              <input name="name" autoComplete={preview?"off":"name"} minLength={2} maxLength={120} required />
            </label>
            <label>Kênh liên hệ
              <select name="contactChannel" defaultValue={mode?"messenger":"phone"}>
                <option value="messenger">Messenger</option>
                <option value="email">Email</option>
                <option value="phone">Số điện thoại</option>
                <option value="zalo">Zalo</option>
              </select>
            </label>
            <label><span data-contact-label="">Số điện thoại</span>
              <input name="phone" type="tel" autoComplete="off" maxLength={140} required />
            </label>
            {!preview && <label className={styles.check}>
              <input type="checkbox" name="consent" required />
              Tôi đồng ý để tiệm liên hệ xác nhận yêu cầu. <Link href="/chinh-sach-bao-mat">Thông tin dữ liệu</Link>
            </label>}
            <p className={styles.note} hidden={joining} data-recap aria-live="polite" />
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
        <div className={styles.invite}>
          <small>X KỊCH BẢN SÁT · {preview ? "THƯ MỜI THỬ" : "THƯ MỜI"}</small>
          <h2 data-title="" />
          <p data-when="" />
          <p data-where="" />
          <div className={styles.code} data-code="" />
          <small>{preview ? "Đặt thử · Chưa giữ chỗ thật" : "Đã nhận yêu cầu · Chờ tiệm xác nhận"}</small>
          <div className={styles.tools}>
            <button type="button" data-copy="">Sao chép mã</button>
            <button type="button" data-save="">Tải thư mời</button>
            <button type="button" data-share="">Chia sẻ</button>
          </div>
          <span role="status" data-notice="" />
        </div>
        <a data-receipt>{mode==="open" ? "Quản lý kèo và thêm người" : "Xem phiếu giữ chỗ"} →</a>
        <p><Link href="/dat-lich">Tạo yêu cầu mới</Link> · <Link href="/ghep-keo">Ghép kèo</Link></p>
        <p>
          <a data-messenger href="https://m.me/kichbansat" target="_blank" rel="noopener noreferrer">
            Nhắn tiệm về yêu cầu này ↗
          </a>
        </p>
      </section>
    </div>
  );
}
