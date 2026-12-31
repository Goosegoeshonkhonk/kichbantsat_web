import records from "./facebook.json";
import {formatDifficulty,formatDuration,formatVnd} from "./format";

export function FacebookArchive({exclude}: {exclude:string[]}) {
  const entries=records.filter(r=>!exclude.some(name=>name.localeCompare(r.title,"vi",{sensitivity:"base"})===0));
  if (!entries.length) return null;
  return <details className="fbArchive">
    <summary>Kịch bản từng giới thiệu · {entries.length}</summary>
    <p>Thông tin từ Facebook của X tại thời điểm đăng. Xem lịch hiện có trong kho phía trên.</p>
    {entries.map(r=><div key={r.title}>
      <a href={r.source} target="_blank" rel="noreferrer">{r.title} ↗</a>
      {r.people && r.minMinutes && r.maxMinutes && r.dayVND && r.nightVND && <>
        <small>{r.people} người · {formatDuration(r.minMinutes,r.maxMinutes)} · Ngày {formatVnd(r.dayVND)} · Sau 20 giờ {formatVnd(r.nightVND)}</small>
        <small>{r.summary} {r.difficulty7 && "Độ khó "+formatDifficulty(r.difficulty7)} {r.horror5 && " · Kinh dị "+r.horror5+"/5"}</small>
      </>}
    </div>)}
  </details>;
}
