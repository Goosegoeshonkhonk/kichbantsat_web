import { io, revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { CITY_OPTIONS } from "@/contracts/city";
import { requireRole } from "@/lib/auth/require-role";
import { editorialAdmin, editEditorial } from "@/modules/booking";
import { Promotion } from "@/ui/Promotion";
import styles from "@/ui/ops.module.css";

const path = "/admin/chien-dich";
const periods = { day: "Ngày", month: "Tháng", quarter: "Quý", year: "Năm" };
const vn = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", dateStyle: "short", timeStyle: "short" });
const cn = new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Shanghai" });
async function save(data: FormData) {
  "use server";
  const actor = await requireRole("admin.enter");
  const ok = await editEditorial(actor.staffId, Object.fromEntries(data));
  revalidatePath(path);
  redirect(path + (ok ? "?saved=1" : "?error=1"));
}
function Toggle({ item, chart = false }: { item: { id: string; published: boolean }; chart?: boolean }) {
  return (
    <form className={styles.fields} action={save}>
      <input type="hidden" name="kind" value={chart ? "cn-status" : "offer-status"} />
      <input type="hidden" name="id" value={item.id} />
      {chart && !item.published && (
        <label>
          <input required type="checkbox" name="rights" /> Đã đối chiếu bản gốc và có quyền công bố. Bản này sẽ thay bản
          cùng kỳ.
        </label>
      )}
      <button className={styles.button} name="state" value={item.published ? "hide" : "show"}>
        {item.published ? "Gỡ xuống" : "Duyệt đăng"}
      </button>
    </form>
  );
}
export default async function Page({ searchParams }: PageProps<"/admin/chien-dich">) {
  await io();
  await requireRole("admin.enter");
  const { offers, charts, branches, scripts } = await editorialAdmin();
  const query = await searchParams;
  return (
    <main className={styles.main}>
      <h1>Ưu đãi và bảng xếp hạng</h1>
      {query.error ? (
        <p role="alert">Chưa lưu được. Kiểm tra thời gian, cơ sở, đường dẫn, mã hồ sơ và các dòng bị trùng.</p>
      ) : (
        query.saved && <p role="status">Đã lưu. Chỉ bản được duyệt mới hiện trong kỳ đã chọn.</p>
      )}
      <h2>Ưu đãi</h2>
      <details className={styles.notice}>
        <summary>Tạo bản nháp</summary>
        <p>
          Trang chủ hiển thị một ưu đãi theo thành phố, ưu tiên điểm cao. Chọn thêm cơ sở để chỉ hiện trên trang của cơ
          sở đó. Cửa sổ chỉ mở sau khi khách cuộn trang.
        </p>
        <form action={save} className={styles.fields}>
          <label className={styles.field}>
            Kiểu hiển thị
            <select name="kind">
              <option value="banner">Banner</option>
              <option value="popup">Banner và cửa sổ bật lên</option>
            </select>
          </label>
          <label className={styles.field}>
            Tiêu đề
            <input name="title" maxLength={90} required />
          </label>
          <label className={styles.field}>
            Chữ trên nút
            <input name="cta" maxLength={32} required placeholder="Xem lịch chơi" />
          </label>
          <label className={styles.field}>
            Đường dẫn trong trang
            <input name="href" required placeholder="/dat-lich" />
          </label>
          <label className={styles.field}>
            Ảnh máy tính
            <input name="desktop" placeholder="/illustrations/story-theatre.webp" required />
          </label>
          <label className={styles.field}>
            Ảnh điện thoại
            <input name="mobile" placeholder="/illustrations/hero-0-480.webp" required />
          </label>
          <label className={styles.field}>
            Mô tả ảnh
            <input name="alt" required maxLength={150} />
          </label>
          <label className={styles.field}>
            Thành phố
            <select name="city">
              <option value="">Toàn quốc</option>
              {CITY_OPTIONS.map((city) => (
                <option key={city}>{city}</option>
              ))}
            </select>
          </label>
          <label className={styles.field}>
            Trang hiển thị
            <select name="locationId">
              <option value="">Trang chủ</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.city} · {b.name}
                </option>
              ))}
            </select>
          </label>
          <label className={styles.field}>
            Bắt đầu · giờ Việt Nam
            <input type="datetime-local" name="start" required />
          </label>
          <label className={styles.field}>
            Kết thúc · giờ Việt Nam
            <input type="datetime-local" name="end" required />
          </label>
          <label className={styles.field}>
            Điểm ưu tiên
            <input type="number" name="priority" defaultValue={0} min={0} max={999} required />
          </label>
          <label className={styles.field}>
            Số ngày giữa hai lần bật
            <input type="number" name="days" defaultValue={7} min={7} max={90} required />
          </label>
          <button className={styles.button}>Lưu nháp để xem trước</button>
        </form>
      </details>
      {offers.map((o) => (
        <details key={o.id} className={styles.notice}>
          <summary>
            {o.published ? "Đã duyệt" : "Chưa đăng"} · {o.title} · {o.city || "Toàn quốc"}
          </summary>
          <p>
            {o.locationId ? branches.find((b) => b.id === o.locationId)?.name || "Cơ sở ngừng hoạt động" : "Trang chủ"}{" "}
            · {vn.format(o.startsAt)} – {vn.format(o.endsAt)} · Ưu tiên {o.priority} ·{" "}
            {o.kind === "popup" ? "Bật lại sau " + o.days + " ngày" : "Banner"}
          </p>
          <Promotion offer={o} preview />
          <a href={o.mobile} target="_blank" rel="noreferrer">
            Xem ảnh điện thoại ↗
          </a>
          <Toggle item={o} />
        </details>
      ))}
      <h2>Bảng xếp hạng Trung Quốc</h2>
      <details className={styles.notice}>
        <summary>Nhập kỳ mới</summary>
        <p>
          Dán từ bảng tính theo thứ tự hạng, tên gốc và mã hồ sơ. Mỗi dòng một tựa, bỏ hàng tiêu đề. Chỉ nhập tựa đang
          công khai tại X.
        </p>
        <details>
          <summary>Tra mã hồ sơ</summary>
          {scripts.map((s) => (
            <p key={s.slug}>
              {s.name} · <code>{s.slug}</code>
            </p>
          ))}
        </details>
        <form action={save} className={styles.fields}>
          <input type="hidden" name="kind" value="cn" />
          <label className={styles.field}>
            Kỳ
            <select name="period">
              {Object.entries(periods).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <label className={styles.field}>
            Một ngày trong kỳ · giờ Trung Quốc
            <input type="date" name="date" required />
          </label>
          <label className={styles.field}>
            Nguồn công khai HTTPS
            <input type="url" name="source" required />
          </label>
          <label className={styles.field}>
            Tiêu chí xếp hạng
            <input name="method" maxLength={250} required />
          </label>
          <label className={styles.field}>
            Dữ liệu hạng 1–100
            <textarea rows={6} name="rows" required placeholder="1 | Tên gốc | ma-ho-so" />
          </label>
          <button className={styles.button}>Kiểm tra và lưu nháp</button>
        </form>
      </details>
      {charts.map((c) => (
        <details key={c.id} className={styles.notice}>
          <summary>
            {c.published ? "Đã duyệt" : "Chưa đăng"} · {periods[c.period]} · {cn.format(c.startsAt)} –{" "}
            {cn.format(new Date(+c.endsAt - 1))}
          </summary>
          <p>
            {c.method} ·{" "}
            <a href={c.source} target="_blank" rel="noreferrer">
              Kiểm tra nguồn ↗
            </a>
          </p>
          {c.entries.map((e) => (
            <p key={e.rank}>
              #{e.rank} · {e.original} → {scripts.find((s) => s.slug === e.slug)?.name || "Hồ sơ bị ẩn"} ({e.slug})
            </p>
          ))}
          <Toggle item={c} chart />
        </details>
      ))}
    </main>
  );
}
