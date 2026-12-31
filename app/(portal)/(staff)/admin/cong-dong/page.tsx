import { CITY_OPTIONS } from "@/contracts/city";
import { io, revalidatePath, revalidateTag } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth/require-role";
import { isPreviewSiteUrl } from "@/lib/preview-site";
import { communityAdmin, editCommunity } from "@/modules/booking";
import styles from "@/ui/ops.module.css";

const path = "/admin/cong-dong";
async function save(data: FormData) {
  "use server";
  const actor = await requireRole("admin.enter");
  const ok = await editCommunity(actor.staffId, {
    ...Object.fromEntries(data),
    published: data.has("published"),
    favorite: data.has("favorite"),
    remove: data.has("remove"),
  });
  // Collections and the ranking on guest pages come from the cached city catalogue.
  if (ok) revalidateTag("catalog", { expire: 0 });
  revalidatePath(path);
  redirect(path + (ok ? "?saved=1" : "?error=1"));
}

export default async function AdminPage({ searchParams }: PageProps<"/admin/cong-dong">) {
  await io();
  await requireRole("admin.enter");
  const { people, profiles, links, scripts, reviews, entries, figures } = await communityAdmin();
  const query = await searchParams;
  return (
    <main className={styles.main}>
      <h1>Hồ sơ DM và đánh giá</h1>
      {query.error ? (
        <p role="alert">Chưa lưu được. Kiểm tra trường bắt buộc và đường dẫn ảnh nội bộ.</p>
      ) : (
        query.saved && <p role="status">Đã lưu thay đổi.</p>
      )}
      <details className={styles.notice} id="bo-suu-tap" open>
        <summary>Bộ sưu tập trang chủ · {entries.length} mục</summary>
        {isPreviewSiteUrl() && <p>Gợi ý mẫu chỉ hiện ở bộ chưa có mục nào. Khi tạo mục đầu tiên, hãy bấm Duyệt đăng để hiển thị trên trang chủ.</p>}
        <p>
          Trang chủ xoay tối đa 5 hồ sơ mỗi bộ. Trang bộ sưu tập hiện tất cả hồ sơ đang đăng, ưu tiên thành phố đang xem rồi đến điểm cao hơn. Dùng giờ Việt Nam. Với Mới
          ra, nhập đúng ngày ra mắt tại tiệm. Nếu bỏ trống ngày kết thúc, Mới ra hiện 30 ngày, các bộ khác hiện đến khi
          gỡ.
        </p>
        <form className={styles.fields} action={save}>
          <input name="kind" type="hidden" value="entry" />
          <label className={styles.field}>
            Bộ sưu tập
            <select name="shelf">
              <option value="moi">Mới ra</option>
              <option value="hot">Đang hot · Tiệm tuyển chọn</option>
              <option value="de">Dễ nhập môn</option>
            </select>
          </label>
          <label className={styles.field}>
            Kịch bản
            <select name="scenarioId" required>
              {scripts.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label className={styles.field}>
            Phạm vi
            <select name="city">
              <option value="">Toàn hệ thống</option>
              {CITY_OPTIONS.map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label className={styles.field}>
            Lý do đề xuất
            <input name="reason" required minLength={2} maxLength={160} />
          </label>
          <label className={styles.field}>
            Ưu tiên
            <input name="priority" type="number" defaultValue="0" min="0" max="999" required />
          </label>
          <label className={styles.field}>
            Bắt đầu
            <input name="start" type="datetime-local" required />
          </label>
          <label className={styles.field}>
            Kết thúc
            <input name="end" type="datetime-local" />
          </label>
          <button className={styles.button}>Lưu nháp</button>
        </form>
        {entries.map((e) => (
          <form className={styles.fields} action={save} key={e.id}>
            <input name="kind" value="toggle" type="hidden" />
            <input name="id" value={e.id} type="hidden" />
            <span>
              {{ moi: "Mới ra", hot: "Đang hot", de: "Dễ nhập môn" }[e.shelf]} ·{" "}
              {scripts.find((s) => s.id === e.scenarioId)?.name} · {e.city || "Toàn hệ thống"} · {e.priority} ·{" "}
              {e.startsAt.toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })} →{" "}
              {e.endsAt?.toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" }) ?? "Đến khi gỡ"} · {e.reason}
            </span>
            <button className={styles.button} name={e.published ? "hide" : "published"}>
              {e.published ? "Gỡ" : "Duyệt đăng"}
            </button>
          </form>
        ))}
      </details>
      <details className={styles.notice}>
        <summary>Chỉ số giới thiệu tiệm</summary>
        <form className={styles.fields} action={save}>
          <input name="kind" type="hidden" value="figures" />
          <label className={styles.field}>
            Số ca chơi
            <input name="plays" type="number" min="1" required defaultValue={figures?.plays ?? 10000} />
          </label>
          <label className={styles.field}>
            Lượt khách
            <input name="visits" type="number" min="1" required defaultValue={figures?.visits ?? 1000000} />
          </label>
          <label className={styles.field}>
            Thời gian hoạt động
            <input name="years" maxLength={32} required defaultValue={figures?.years ?? "Gần 10 năm"} />
          </label>
          <label>
            <input name="published" type="checkbox" defaultChecked={figures?.published} /> Đã đối soát, cho phép công
            khai
          </label>
          <button className={styles.button}>Lưu chỉ số</button>
        </form>
      </details>
      <p>
        Chỉ hiển thị DM đang làm việc, có hồ sơ công khai và kịch bản tại cơ sở được phân công. Xếp DM vào ca để khách
        chọn khi đặt.
      </p>
      {!people.length && <p>Hãy cấp vai trò GM cho nhân viên tại một cơ sở trước.</p>}
      {people.map((person) => {
        const profile = profiles.find((p) => p.staffId === person.id);
        const assigned = links.filter((l) => l.profileId === profile?.id);
        return (
          <details key={person.id} className={styles.notice}>
            <summary>
              {person.name} · {profile?.published ? "Công khai" : "Ẩn"} · {assigned.length} kịch bản
            </summary>
            <form action={save} className={styles.fields}>
              <input type="hidden" name="kind" value="profile" />
              <input type="hidden" name="staffId" value={person.id} />
              <label className={styles.field}>
                Tên công khai
                <input required name="alias" maxLength={50} defaultValue={profile?.alias} />
              </label>
              <label className={styles.field}>
                Phong cách
                <input name="style" required maxLength={140} defaultValue={profile?.style} />
              </label>
              <label className={styles.field}>
                Ảnh được phép dùng
                <input name="portrait" placeholder="/api/media/…" defaultValue={profile?.portrait ?? ""} />
              </label>
              <label>
                <input type="checkbox" name="published" defaultChecked={profile?.published} /> Công khai
              </label>
              <button className={styles.button}>Lưu hồ sơ</button>
            </form>
            {profile &&
              [...assigned, null].map((link) => (
                <form key={link?.scenarioId ?? "new"} action={save} className={styles.fields}>
                  <input type="hidden" name="kind" value="script" />
                  <input type="hidden" name="profileId" value={profile.id} />
                  <label className={styles.field}>
                    Kịch bản
                    <select name="scenarioId" required defaultValue={link?.scenarioId ?? ""}>
                      {!link && <option value="">Thêm kịch bản</option>}
                      {scripts
                        .filter((s) => (link ? s.id === link.scenarioId : !assigned.some((a) => a.scenarioId === s.id)))
                        .map((s) => (
                          <option value={s.id} key={s.id}>
                            {s.name}
                          </option>
                        ))}
                    </select>
                  </label>
                  <label className={styles.field}>
                    Lời bình của DM
                    <input name="comment" maxLength={400} defaultValue={link?.comment} />
                  </label>
                  <label>
                    <input type="checkbox" name="favorite" defaultChecked={link?.favorite} /> DM tủ
                  </label>
                  <button className={styles.button}>Lưu</button>
                  {link && (
                    <button className={styles.button} name="remove">
                      Gỡ liên kết
                    </button>
                  )}
                </form>
              ))}
          </details>
        );
      })}
      <h2>Đánh giá của khách</h2>
      <p>Ẩn nhận xét có thông tin cá nhân, tiết lộ nội dung hoặc lời lẽ không phù hợp.</p>
      {!reviews.length && <p>Chưa có đánh giá.</p>}
      {reviews.map(({ review: r, title, alias }) => (
        <article className={styles.bookingItem} key={r.id}>
          <div>
            <h3>
              {title} · {r.stars}/5 · {{ pending: "Chờ duyệt", published: "Đã đăng", hidden: "Đã ẩn" }[r.status]}
            </h3>
            <p>{r.body}</p>
            {r.dmStars && (
              <p>
                {alias} · {r.dmStars}/5 · {r.dmBody}
              </p>
            )}
          </div>
          <form action={save}>
            <input type="hidden" name="kind" value="review" />
            <input type="hidden" name="id" value={r.id} />
            <button className={styles.button} name="status" value="published">
              Duyệt đăng
            </button>
            <button className={styles.button} name="status" value="hidden">
              Ẩn
            </button>
          </form>
        </article>
      ))}
    </main>
  );
}
