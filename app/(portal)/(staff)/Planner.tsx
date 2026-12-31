"use client";
import { useState, useTransition, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import type { WeekData } from "@/modules/booking";
import { addDay, availableFor, periods, type WindowTime } from "@/contracts/calendar";
import { saveCalendar } from "./save-calendar";
import { saveAssignments } from "./admin/ca/[slotId]/actions";
import s from "./planner.module.css";

type Person = WeekData["team"][number];
type Shift = WeekData["shifts"][number];
type Cell = { person: Person; day: string; kind: "free" | "duty" };
const names = ["T2", "T3", "T4", "T5", "T6", "T7", "CN"];
const short = (day: string) => day.slice(8, 10) + "/" + day.slice(5, 7);
const fmt = (w: WindowTime) => w.from + "–" + w.to + (w.to < w.from ? " +1" : "");
const clocks = (t: Shift) =>
  t.start.slice(11) + "–" + t.end.slice(11) + (t.end.slice(0, 10) !== t.start.slice(0, 10) ? " +1" : "");
const role = (p: Person) => (p.role === "gm" ? "DM" : "Trực page");
const locked = (data: WeekData, day: string) =>
  !data.admin && (day <= data.today || (data.now.slice(11) === "23:59" && day === addDay(data.today, 1)));
function record(data: WeekData, id: string, day: string, kind = "free") {
  return data.entries.find((r) => r.roleId === id && r.day === day && r.kind === kind);
}
function ready(data: WeekData, p: Person, t: Shift, scenario: string) {
  const times = record(data, p.id, t.start.slice(0, 10))?.windows ?? [];
  const trained = data.trained.some((d) => d.member === p.member && d.scenario === scenario);
  const busy = data.shifts.some(
    (other) => other.id !== t.id && other.guide === p.member && other.start < t.end && other.end > t.start,
  );
  const free = availableFor(times, t.start, t.end, record(data, p.id, t.end.slice(0, 10))?.windows);
  return { busy, trained, free };
}
export function Planner({ data, initialSheet }: { data: WeekData; initialSheet: boolean }) {
  const { admin, location, days, shifts, team, today, actor } = data;
  const router = useRouter();
  const [sheet, setSheet] = useState(initialSheet),
    [date, setDate] = useState(days.includes(today) ? today : days[0]);
  const [cell, setCell] = useState<Cell>(),
    [slot, setSlot] = useState<Shift>(),
    [guide, setGuide] = useState("");
  const [filter, setFilter] = useState("all"),
    [message, setMessage] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, start] = useTransition();
  useEffect(() => {
    if (cell || slot) dialog.current?.showModal();
    else dialog.current?.close();
  }, [cell, slot]);
  function dismiss() {
    setCell(undefined);
    setSlot(undefined);
    setGuide("");
  }
  function finish(msg: string) {
    dismiss();
    setMessage(msg);
    router.refresh();
  }
  function go(day: string, branch = location.id) {
    const path = admin ? "/admin/xep-ca" : "/nhan-vien/dang-ky-ca";
    start(() => router.push(path + "?coSo=" + branch + "&tuan=" + day + (sheet ? "&view=sheet" : "")));
  }
  const mine = team.filter((p) => p.member === actor);
  const people = admin ? team : [...mine, ...team.filter((p) => p.member !== actor)];
  const shown = shifts.filter(
    (t) =>
      filter === "all" ||
      (filter === "open" ? !t.guide && t.end > data.now : filter === "done" ? t.guide : t.held > 0),
  );
  const personName = (id: string | null) => team.find((p) => p.member === id)?.name ?? "Chưa xếp DM";
  function open(t: Shift, member = "") {
    setCell(undefined);
    setGuide(member);
    setSlot(t);
  }
  function block(t: Shift) {
    return (
      <button
        key={t.id}
        className={s.block}
        data-tone={
          t.end <= data.now ? "neutral" : t.code ? "jade" : t.guide ? "blue" : t.held ? "red" : "neutral"
        }
        onClick={() => open(t)}
      >
        <b>{clocks(t)}</b>
        <strong>{t.title || "Khách chọn hồ sơ"}</strong>
        <span>{admin ? personName(t.guide) : t.roomName || "Chờ phòng"}</span>
        <small>
          {t.end <= data.now
            ? "Đã kết thúc"
            : t.code
              ? "Đã xuất"
              : t.guide
                ? "Đã xếp"
                : t.held
                  ? "Cần xếp"
                  : "Mở bán"}{" "}
          · {t.held}/{t.max} khách
        </small>
      </button>
    );
  }
  function availability(p: Person, day: string) {
    const own = p.member === actor,
      can = admin || own;
    const free = record(data, p.id, day),
      duty = record(data, p.id, day, "duty");
    const has = !!free?.windows.length;
    return (
      <div key={p.id} className={s.cell}>
        <button
          disabled={!can}
          className={s.avail}
          data-free={has}
          aria-label={
            p.name + " · " + short(day) + " · " + (has ? free.windows.map(fmt).join(", ") : "Chưa đăng ký")
          }
          onClick={() => setCell({ person: p, day, kind: "free" })}
        >
          {!sheet && (
            <strong>
              {own ? "Tôi" : p.name} · {role(p)}
            </strong>
          )}
          {has
            ? free.windows.map((w) => <span key={w.from}>{fmt(w)}</span>)
            : can
              ? locked(data, day)
                ? "Đã khóa"
                : admin
                  ? "+ Giờ rảnh"
                  : "+ Đăng ký"
              : "—"}
          {free?.note && <small>{free.note}</small>}
          {free?.changed && <small>Quản lý đã sửa</small>}
        </button>
        {p.role === "page_duty" && (admin || !!duty?.windows.length) && (
          <button className={s.duty} disabled={!admin} onClick={() => setCell({ person: p, day, kind: "duty" })}>
            {duty?.windows.length ? "Trực · " + duty.windows.map(fmt).join(", ") : "+ Xếp trực"}
            {duty?.note && <small>{duty.note}</small>}
          </button>
        )}
      </div>
    );
  }
  const tasks = shown.filter((t) => !t.guide && t.held > 0 && t.end > data.now).length;
  const byDay = (d: string) => shown.filter((t) => t.start.startsWith(d));
  return (
    <div className={s.root} aria-busy={pending}>
      <div className={s.line}>
        <div>
          <h1>{admin ? "Xếp ca" : "Đăng ký ca"}</h1>
          <p>
            {admin
              ? shifts.length +
                " ca · " +
                shifts.filter((t) => t.guide).length +
                " đã xếp · " +
                new Set(team.map((p) => p.member)).size +
                " nhân viên"
              : "Báo giờ rảnh trước 23:59 hôm trước. Quản lý sẽ chốt ca."}
          </p>
        </div>
        <div className={s.tabs}>
          <button aria-pressed={!sheet} onClick={() => setSheet(false)}>
            <Icon /> Lịch khối
          </button>
          <button aria-pressed={sheet} onClick={() => setSheet(true)}>
            <Icon grid /> Bảng tính
          </button>
        </div>
      </div>
      <div className={s.toolbar}>
        <button aria-label="Tuần trước" onClick={() => go(addDay(days[0], -7))}>
          ‹
        </button>
        <strong>
          {short(days[0])} – {short(days[6])} · {days[6].slice(0, 4)}
        </strong>
        <button aria-label="Tuần sau" onClick={() => go(addDay(days[0], 7))}>
          ›
        </button>
        <button
          onClick={() => {
            if (days.includes(today)) setDate(today);
            go(today);
          }}
        >
          Hôm nay
        </button>
        <select aria-label="Cơ sở" value={location.id} onChange={(e) => go(days[0], e.target.value)}>
          {data.branches.map((b) => (
            <option value={b.id} key={b.id}>
              {b.city} · {b.name}
            </option>
          ))}
        </select>
        {admin && (
          <select aria-label="Lọc ca" value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="all">Tất cả ca</option>
            <option value="booked">Đã có khách</option>
            <option value="open">Chưa xếp DM</option>
            <option value="done">Đã xếp DM</option>
          </select>
        )}
      </div>
      {message && (
        <p className={s.feedback} role="status">
          {message}
        </p>
      )}
      {admin && !team.length && (
        <p className={s.notice}>
          Cơ sở chưa có nhân viên.{" "}
          <a href={"/admin/nhan-vien?coSo=" + location.id}>Thêm DM hoặc người trực page →</a>
        </p>
      )}
      {admin && tasks > 0 && <p className={s.notice}>{tasks} ca có khách đang chờ xếp DM.</p>}
      {!sheet ? (
        <>
          <div className={s.picker}>
            {days.map((d, i) => (
              <button key={d} aria-pressed={date === d} onClick={() => setDate(d)}>
                {names[i]}
                <b>{d.slice(-2)}</b>
                <small>{byDay(d).length || "·"}</small>
              </button>
            ))}
          </div>
          <div className={s.week}>
            {days.map((d, i) => (
              <section key={d} data-current={d === date} data-today={d === today}>
                <h2>
                  {names[i]} · {short(d)}
                  {d === today && <small>Hôm nay</small>}
                </h2>
                {!admin && mine.map((p) => availability(p, d))}
                {byDay(d).map((t) => block(t))}
                {!byDay(d).length && (
                  <p className={s.empty}>
                    {admin ? "Không có ca" : mine.some((p) => p.role === "gm") ? "Chưa có ca dẫn" : ""}
                  </p>
                )}
                {admin && people.length > 0 && <h3>Giờ rảnh</h3>}
                {admin && people.map((p) => availability(p, d))}
              </section>
            ))}
          </div>
          {!admin && (
            <details>
              <summary>Giờ rảnh của cả đội</summary>
              <div className={s.scroll}>
                <table>
                  <thead>
                    <tr>
                      <th>Nhân viên</th>
                      {days.map((d) => (
                        <th key={d}>{short(d)}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>{rows()}</tbody>
                </table>
              </div>
            </details>
          )}
        </>
      ) : (
        <div className={s.scroll} role="region" aria-label="Bảng phân ca theo tuần" tabIndex={0}>
          <table>
            <thead>
              <tr>
                <th>Nhân viên</th>
                {days.map((d, i) => (
                  <th key={d} data-today={d === today}>
                    {names[i]} · {short(d)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows()}
              <tr>
                <th scope="row">Ca chơi</th>
                {days.map((d) => (
                  <td key={d}>
                    {byDay(d).map((t) => block(t))}
                    {!byDay(d).length && "—"}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
      <footer>
        <span>
          <i /> Giờ rảnh
        </span>
        <span>
          <i /> Đã phân công
        </span>
        <span>
          <i /> Cần xếp
        </span>
        <span>Giờ Việt Nam</span>
        {admin && <a href={"/admin/lich-mo-ban?locationId=" + location.id}>Quản lý lịch mở bán →</a>}
      </footer>
      <dialog ref={dialog} aria-labelledby="edit-title" onCancel={dismiss}>
        <button aria-label="Đóng" className={s.close} onClick={dismiss}>
          ×
        </button>
        {cell && (
          <Edit key={cell.person.id + cell.day + cell.kind} data={data} cell={cell} finish={finish} open={open} />
        )}
        {slot && <Assign data={data} slot={slot} preferred={guide} finish={finish} />}
      </dialog>
    </div>
  );
  function rows() {
    return people.map((p) => (
      <tr key={p.id}>
        <th scope="row">
          {p.name}
          <small>
            {role(p)}
            {p.member === actor ? " · Tôi" : ""}
          </small>
        </th>
        {days.map((d) => (
          <td key={d}>
            {availability(p, d)}
            {p.role === "gm" &&
              byDay(d)
                .filter((t) => t.guide === p.member)
                .map((t) => (
                  <button className={s.duty} key={t.id} onClick={() => open(t)}>
                    {clocks(t)}
                    <small>{t.title || "Đã xếp"}</small>
                  </button>
                ))}
          </td>
        ))}
      </tr>
    ));
  }
}
function Icon({ grid = false }: { grid?: boolean }) {
  return (
    <svg
      width="17"
      height="17"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      aria-hidden="true"
    >
      <rect x="2" y="3" width="16" height="15" rx="2" />
      <path d={grid ? "M2 8H18M2 13H18M8 3V18" : "M2 8H18M6 1V5M14 1V5M6 12H10"} />
    </svg>
  );
}

type Finish = { data: WeekData; finish: (message: string) => void };
function Edit({ data, cell, finish, open }: Finish & { cell: Cell; open: (slot: Shift, id: string) => void }) {
  const { person, day, kind } = cell,
    duty = kind === "duty";
  const row = record(data, person.id, day, kind),
    fixed = locked(data, day);
  const [windows, set] = useState<WindowTime[]>(row?.windows ?? []),
    [selected, select] = useState([day]);
  const [note, change] = useState(row?.note ?? ""),
    [error, fail] = useState(""),
    [waiting, start] = useTransition();
  function save(clear = false) {
    start(async () => {
      const err = await saveCalendar({
        roleId: person.id,
        kind,
        days: selected.map((d) => ({ day: d, revision: record(data, person.id, d, kind)?.revision ?? 0 })),
        windows: clear ? [] : windows,
        note,
      });
      if (err) fail(err);
      else
        finish(
          (clear ? "Đã xoá" : duty ? "Đã xếp trực" : "Đã lưu giờ rảnh") +
            " · " +
            person.name +
            " · " +
            selected.map(short).join(", "),
        );
    });
  }
  const available = record(data, person.id, day)?.windows ?? [];
  return (
    <>
      <h2 id="edit-title">{duty ? "Xếp trực" : data.admin ? "Sửa giờ rảnh" : "Đăng ký ca"}</h2>
      <p>
        {person.name} · {role(person)} · {data.location.name} · {short(day)}
      </p>
      {duty && <p>Giờ rảnh · {available.map(fmt).join(", ") || "Chưa đăng ký"}</p>}
      {fixed ? (
        <p className={s.notice}>Đã khóa đăng ký. Liên hệ quản lý nếu cần thay đổi.</p>
      ) : (
        <>
          <h3>Chọn một hoặc nhiều buổi</h3>
          <div className={s.quick}>
            {periods.map(({ name, from, to: until }) => {
              const to = name === "Tối" && !duty ? "00:00" : until;
              const i = windows.findIndex((w) => w.from === from && w.to === to);
              return (
                <button
                  key={name}
                  aria-pressed={i >= 0}
                  onClick={() => set(i < 0 ? [...windows, { from, to }] : windows.filter((_, k) => k !== i))}
                >
                  {name}
                  <small>{fmt({ from, to })}</small>
                </button>
              );
            })}
          </div>
          {windows.map((w, i) => (
            <div key={i} className={s.times}>
              {(["from", "to"] as const).map((key) => (
                <label key={key}>
                  {key === "from" ? "Từ" : "Đến"}
                  <input
                    required
                    type="time"
                    value={w[key]}
                    onChange={(e) => set(windows.map((t, k) => (i === k ? { ...t, [key]: e.target.value } : t)))}
                  />
                </label>
              ))}
              <button onClick={() => set(windows.filter((_, k) => i !== k))} aria-label={"Bỏ khoảng " + (i + 1)}>
                ×
              </button>
            </div>
          ))}
          {!duty && <small>Qua nửa đêm, nhập giờ kết thúc hôm sau, ví dụ 00:30 (+1).</small>}
          {windows.length < 6 && (
            <button className={s.add} onClick={() => set([...windows, { from: "", to: "" }])}>
              + Khoảng giờ khác
            </button>
          )}
          <label>
            Ghi chú
            <input
              value={note}
              maxLength={240}
              onChange={(e) => change(e.target.value)}
              placeholder="Không bắt buộc"
            />
          </label>
          <h3>Áp dụng cho</h3>
          <div className={s.quick}>
            {data.days.map((d, i) => (
              <button
                key={d}
                disabled={locked(data, d) || d === day}
                aria-pressed={selected.includes(d)}
                onClick={() => select(selected.includes(d) ? selected.filter((x) => x !== d) : [...selected, d])}
              >
                {names[i]}
                <small>{d.slice(-2)}</small>
              </button>
            ))}
          </div>
          {selected.length > 1 && <p>Lịch này sẽ thay thế giờ và ghi chú của {selected.length} ngày đã chọn.</p>}
          {error && (
            <p className={s.notice} role="alert">
              {error}
            </p>
          )}
          <div className={s.line}>
            {!!row?.windows.length && (
              <button disabled={waiting || selected.length > 1} onClick={() => save(true)}>
                {duty ? "Bỏ ca trực" : "Rút đăng ký"}
              </button>
            )}
            <button className={s.action} disabled={!windows.length || waiting} onClick={() => save()}>
              {waiting ? "Đang lưu…" : duty ? "Lưu ca trực" : "Lưu giờ rảnh"}
            </button>
          </div>
        </>
      )}
      {data.admin && person.role === "gm" && (
        <>
          <h3>Phân công ngày {short(day)}</h3>
          {data.shifts
            .filter((t) => t.start.startsWith(day) && !t.code && t.end > data.now)
            .map((t) => (
              <button className={s.choice} key={t.id} onClick={() => open(t, person.member)}>
                {clocks(t)} · {t.title || "Chưa chốt hồ sơ"} →
              </button>
            ))}
        </>
      )}
    </>
  );
}
function Assign({ data, slot: t, preferred, finish }: Finish & { slot: Shift; preferred: string }) {
  const [scenario, choose] = useState(t.booked || t.scenario || ""),
    [guide, pick] = useState(t.requested || preferred || t.guide || "");
  const [error, fail] = useState(""),
    [warning, warn] = useState(false),
    [waiting, start] = useTransition();
  const guides = data.team
    .filter((p) => p.role === "gm")
    .map((p) => ({ ...p, ...ready(data, p, t, scenario) }))
    .sort((a, b) => Number(b.free && b.trained && !b.busy) - Number(a.free && a.trained && !a.busy));
  const duration = (Date.parse(t.end + "Z") - Date.parse(t.start + "Z")) / 60000;
  const editable = data.admin && !t.code && t.end > data.now;
  return (
    <>
      <h2 id="edit-title">{t.title || "Ca chơi"}</h2>
      <p>
        {short(t.start)} · {clocks(t)} · {data.location.name} · {t.held}/{t.max} khách
      </p>
      {editable ? (
        <form
          onChange={() => {
            warn(false);
            fail("");
          }}
          onSubmit={(e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            f.set("slotId", t.id);
            if (warning) f.set("confirmShortGuideGap", "true");
            start(async () => {
              const r = await saveAssignments({}, f);
              if (r.warning) warn(true);
              else if (r.error) fail(r.error);
              else finish("Đã phân công · " + short(t.start) + " · " + clocks(t));
            });
          }}
        >
          <label>
            Kịch bản
            <select name="scenarioId" required value={scenario} onChange={(e) => choose(e.target.value)}>
              <option value="">Chọn hồ sơ</option>
              {data.scripts.map((x) => (
                <option
                  key={x.id}
                  value={x.id}
                  disabled={x.duration > duration || (!!t.booked && t.booked !== x.id)}
                >
                  {x.name} · {x.duration} phút
                </option>
              ))}
            </select>
          </label>
          <label>
            Người dẫn
            <select name="guideId" required value={guide} onChange={(e) => pick(e.target.value)}>
              <option value="">Chọn DM</option>
              {guides.map((p) => (
                <option key={p.id} value={p.member} disabled={!!t.requested && t.requested !== p.member}>
                  {p.name} · {p.busy ? "Có ca cùng giờ" : p.free ? "Đã báo rảnh" : "Chưa báo rảnh"}
                  {p.trained ? " · Có dẫn hồ sơ" : ""}
                </option>
              ))}
            </select>
          </label>
          {t.requested && <p>Giữ DM khách đã chọn.</p>}
          {!guides.length && <a href={"/admin/nhan-vien?coSo=" + data.location.id}>Thêm người dẫn →</a>}
          <label>
            Phòng
            <select required name="roomId" defaultValue={t.room || ""}>
              <option value="">Chọn phòng</option>
              {data.availableRooms.map((r) => (
                <option value={r.id} key={r.id} disabled={r.capacity < t.max}>
                  {r.name} · {r.capacity} chỗ
                </option>
              ))}
            </select>
          </label>
          {warning && (
            <p role="alert" className={s.notice}>
              Hai ca cách nhau dưới 4 giờ. Hãy xác nhận với DM trước khi lưu.
            </p>
          )}
          {error && (
            <p role="alert" className={s.notice}>
              {error}
            </p>
          )}
          <button className={s.action} disabled={waiting || !guides.length}>
            {waiting ? "Đang lưu…" : warning ? "Xác nhận và lưu" : "Lưu phân công"}
          </button>
        </form>
      ) : (
        <p>
          {t.roomName} · {t.code || "Chưa xuất ca"}
        </p>
      )}
      {data.admin && (
        <a className={s.choice} href={"/admin/ca/" + t.id}>
          Chi tiết, cọc và xuất ca →
        </a>
      )}
    </>
  );
}
