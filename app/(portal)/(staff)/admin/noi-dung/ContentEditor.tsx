import paper from "@/ui/scenario-detail.module.css";
import { EffectField } from "./EffectField";
import { validImage } from "@/contracts/covers";
import { Scene } from "@/ui/Scene";
import Link from "next/link";
import Image from "next/image";
import { saveDraftAction } from "./actions";
import styles from "@/ui/ops.module.css";
import { renderContentBlocks } from "@/ui/ContentBlocks";
import { textToBlocks } from "@/contracts/admin-content";
import { MediaUploadField } from "./MediaUploadField";
import { ContentPublishControls } from "./ContentPublishControls";

type Entity = "scenario" | "news" | "page" | "faq" | "location" | "site_settings";
type Props = {
  liveCover?: string; liveSlug?: string;
  entityType: Entity;
  entityId: string;
  label: string;
  payload: Record<string, unknown>;
  diff: { field: string; before: unknown; after: unknown }[];
  draftAt: Date | null;
  latestRevision: { version: number; action: "publish" | "undo"; createdAt: Date } | null;
  genreOptions?: { id: string; name: string }[];
  locationOptions?: { id: string; name: string; city: string; active: boolean }[];
  scenarioOptions?: { id: string; name: string }[];
  result?: string;
  preview?: boolean;
  priceImpactCount?: number;
  supabaseUrl: string;
  publishableKey: string;
  mediaOptions: { id: string; label: string; alt: string; url: string }[];
};

function TextField({ name, label, value, type = "text", multiline = false }: { name: string; label: string; value: unknown; type?: string; multiline?: boolean }) {
  const stringValue = value instanceof Date ? value.toISOString().slice(0, 16) : String(value ?? "");
  return <label className={styles.field}>{label}{multiline ? <textarea name={name} defaultValue={stringValue} rows={5} /> : <input name={name} type={type} defaultValue={stringValue} />}</label>;
}

function StatusField({ value }: { value: unknown }) {
  return <label className={styles.field}>Trạng thái<select name="status" defaultValue={String(value ?? "draft")}><option value="draft">Nháp</option><option value="published">Đang công khai</option><option value="hidden">Đã ẩn</option></select></label>;
}

function diffValue(value: unknown) {
  if (Array.isArray(value)) return `${value.length} mục`;
  const text = String(value ?? "—").replace(/\s+/g, " ");
  return text.length > 160 ? `${text.slice(0, 160)}…` : text;
}

const diffLabels: Record<string, string> = {
  slug: "Đường dẫn", name: "Tên hồ sơ", lede: "Mô tả ngắn", description: "Giới thiệu", badge: "Nhãn",
  playersMin: "Số người tối thiểu", playersMax: "Số người tối đa", durationMin: "Thời lượng ngắn nhất",
  durationMax: "Thời lượng dài nhất", priceDay: "Giá ban ngày", priceNight: "Giá buổi tối", gmRate: "Đơn giá người dẫn",
  coverUrl: "Ảnh bìa", coverAlt: "Mô tả ảnh", metaTitle: "Tiêu đề SEO", metaDescription: "Mô tả SEO",
  title: "Tiêu đề", summary: "Tóm tắt", body: "Nội dung", status: "Trạng thái", question: "Câu hỏi", answer: "Trả lời",
  city: "Thành phố", address: "Địa chỉ", phone: "Điện thoại", openingHours: "Giờ mở cửa", mapUrl: "Bản đồ",
  npcAvailable: "Có thể đặt NPC", costumeAvailable: "Trang phục cổ trang", active: "Đang hoạt động",
  genreIds: "Thể loại", locationIds: "Cơ sở", ageMin: "Độ tuổi tối thiểu", difficulty: "Độ khó", horror: "Mức kinh dị",
};

function DraftPreview({ entityType, payload }: Pick<Props, "entityType" | "payload">) {
  const title = String(payload.name ?? payload.title ?? payload.question ?? "Bản xem trước");
  const description = String(payload.lede ?? payload.summary ?? payload.description ?? payload.answer ?? "");
  const imageUrl = typeof payload.coverUrl === "string" && validImage(payload.coverUrl) ? payload.coverUrl : "";
  const imageAlt = String(payload.coverAlt ?? "");
  const body = typeof payload.bodyText === "string" ? payload.bodyText : "";
  return <section className={styles.preview} aria-label="Bản xem trước nội dung nháp">
    <p className={styles.kicker}>BẢN XEM TRƯỚC · CHỈ ADMIN</p>
    {entityType==="scenario" && <div className={styles.heroPreview}><Scene card={{slug:String(payload.slug),coverUrl:imageUrl,name:title,sceneEffect:String(payload.sceneEffect||"")}} animated/></div>}
    {imageUrl && entityType!=="scenario" && <Image className={styles.previewImage} src={imageUrl} alt={imageAlt} width={960} height={540} unoptimized />}
    <h2>{title}</h2>
    {description && <p>{description}</p>}
    {entityType === "scenario" && <dl className={styles.previewFacts}>
      <div><dt>Số người</dt><dd>{String(payload.playersMin ?? "—")}–{String(payload.playersMax ?? "—")}</dd></div>
      <div><dt>Thời lượng</dt><dd>{String(payload.durationMin ?? "—")}–{String(payload.durationMax ?? "—")} phút</dd></div>
      <div><dt>Ban ngày</dt><dd>{Number(payload.priceDay ?? 0).toLocaleString("vi-VN")}đ</dd></div>
      <div><dt>Buổi tối</dt><dd>{Number(payload.priceNight ?? 0).toLocaleString("vi-VN")}đ</dd></div>
    </dl>}
    {body && <div className={styles.previewBody}>{renderContentBlocks(textToBlocks(body))}</div>}
  </section>;
}

export function ContentEditor(props: Props) {
  const { entityType, entityId, label, payload, draftAt, latestRevision, result, preview, priceImpactCount = 0 } = props;
  const scenarioSlug=entityType==="scenario"?String(payload.slug):undefined;
  return <main className={styles.main}>
    <p className={styles.kicker}>QUẢN TRỊ · NỘI DUNG</p><h1>{String(payload.name||payload.title||label)}</h1>{props.liveSlug && entityType==="scenario" && <a href={"/kich-ban/"+props.liveSlug} target="_blank" rel="noreferrer">Xem trên website ↗</a>}<p><Link href="/admin/noi-dung">← Danh sách nội dung</Link></p>
    {result && <p className={styles.notice} role="status">{{ "draft-created": "Đã tạo mục mới ở trạng thái nháp, chưa hiển thị cho khách.", "draft-saved": "Đã lưu nháp. Nội dung công khai chưa thay đổi.", published: "Đã đăng bản nháp.", undone: "Đã hoàn tác lần đăng gần nhất.", "publish-failed": "Không đăng được. Kiểm tra dữ liệu và slug có thể bị trùng.", "undo-failed": "Không có lần đăng gần nhất để hoàn tác.", "not-found": "Không tìm thấy nội dung.", invalid: "Thông tin không hợp lệ." }[result] ?? result}</p>}
    {draftAt && <p className={styles.copy}>Có bản nháp đã lưu lúc {new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" }).format(draftAt)}.</p>}
    {draftAt && <section className={styles.staffCreate}><h2>Thay đổi trong bản nháp</h2>{props.diff.length ? <ul className={styles.diffList}>{props.diff.map((change) => <li key={change.field}><strong>{diffLabels[change.field] ?? change.field}</strong><span><del>{diffValue(change.before)}</del><b aria-hidden="true">→</b><ins>{diffValue(change.after)}</ins></span></li>)}</ul> : <p className={styles.copy}>Chưa có thay đổi so với nội dung đang lưu.</p>}
      {entityType === "scenario" && priceImpactCount > 0 && <p className={styles.warning}>Đổi giá hồ sơ hoặc phí người dẫn sẽ ảnh hưởng {priceImpactCount} lượt đặt chỗ sắp tới chưa bị huỷ. Hãy rà soát các ca và xác nhận chính sách với khách trước khi đăng.</p>}
      <p className={styles.actions}><Link className={styles.button} href={`/admin/noi-dung/${encodeURIComponent(entityType)}/${encodeURIComponent(entityId)}?preview=${preview ? "0" : "1"}`}>{preview ? "Ẩn bản xem trước" : "Xem trước bản nháp"}</Link></p>
    </section>}
    {preview && draftAt && <DraftPreview entityType={entityType} payload={payload} />}
    {latestRevision && <p className={styles.copy}>Phiên bản {latestRevision.version} · {latestRevision.action === "publish" ? "đã đăng" : "đã hoàn tác"}.</p>}
    <form action={saveDraftAction} className={styles.editor}>
      <input type="hidden" name="entityType" value={entityType} /><input type="hidden" name="entityId" value={entityId} />
      {entityType === "scenario" && <>
        <article className={paper.caseFile} style={{gridColumn:"1/-1"}}>
          <MediaUploadField key={String(payload.coverUrl)} liveCover={props.liveCover} slug={scenarioSlug} name="coverUrl" altName="coverAlt" label="Ảnh bìa" initialUrl={payload.coverUrl} initialAlt={payload.coverAlt} projectUrl={props.supabaseUrl} publishableKey={props.publishableKey} canUpload={Boolean(process.env.MEDIA_PROCESSOR_URL && process.env.MEDIA_PROCESSOR_SECRET)} library={props.mediaOptions} />
          <div className={paper.content}><p className={paper.kicker}>Chỉnh trực tiếp trên hồ sơ</p>
            <h1><input className={paper.inlineField} aria-label="Tên hồ sơ" name="name" required defaultValue={String(payload.name||"")}/></h1>
            <textarea className={paper.inlineField+" "+paper.lede} aria-label="Mô tả ngắn" placeholder="Mô tả ngắn" name="lede" rows={3} defaultValue={String(payload.lede||"")}/>
            <div className={paper.editFacts}>
<TextField name="ageMin" label="Độ tuổi tối thiểu" value={payload.ageMin} type="number" />
<TextField name="difficulty" label="Độ khó (1–7 sao)" value={payload.difficulty} type="number" />
<TextField name="horror" label="Mức kinh dị (0–5)" value={payload.horror} type="number" />
<TextField name="playersMin" label="Số người tối thiểu" value={payload.playersMin} type="number" />
<TextField name="playersMax" label="Số người tối đa" value={payload.playersMax} type="number" />
<TextField name="durationMin" label="Thời lượng ngắn nhất (phút)" value={payload.durationMin} type="number" />
<TextField name="durationMax" label="Thời lượng dài nhất (phút)" value={payload.durationMax} type="number" />
<TextField name="priceDay" label="Giá ban ngày (đồng)" value={payload.priceDay} type="number" />
<TextField name="priceNight" label="Giá buổi tối (đồng)" value={payload.priceNight} type="number" />
</div><section className={paper.story}><h2>Bối cảnh</h2><textarea className={paper.inlineField} name="description" aria-label="Giới thiệu" rows={5} placeholder="Giới thiệu câu chuyện" defaultValue={String(payload.description||"")}/></section>
          </div>
        </article>
        <TextField name="slug" label="Đường dẫn (slug)" value={payload.slug} />
        <EffectField key={String(payload.sceneEffect)} initial={String(payload.sceneEffect || "")} slug={String(payload.slug)} coverUrl={String(payload.coverUrl || "")} />
        <TextField name="badge" label="Nhãn" value={payload.badge} />
        <TextField name="gmRate" label="Đơn giá người dẫn (đồng)" value={payload.gmRate} type="number" />
        <TextField name="metaTitle" label="Tiêu đề SEO" value={payload.metaTitle} /><TextField name="metaDescription" label="Mô tả SEO" value={payload.metaDescription} multiline />
        <label className={styles.field}>Thể loại<select name="genreIds" multiple size={Math.min(8, Math.max(3, props.genreOptions?.length ?? 3))} defaultValue={Array.isArray(payload.genreIds) ? payload.genreIds.map(String) : []}>{props.genreOptions?.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}</select><small>Giữ Ctrl/Cmd để chọn nhiều thể loại.</small></label>
        <label className={styles.field}>Cơ sở có kịch bản<select name="locationIds" multiple size={Math.min(8, Math.max(3, props.locationOptions?.length ?? 3))} defaultValue={Array.isArray(payload.locationIds) ? payload.locationIds.map(String) : []}>{props.locationOptions?.map((option) => <option key={option.id} value={option.id}>{option.city} · {option.name}{option.active ? "" : " · đang ẩn"}</option>)}</select><small>Giữ Ctrl/Cmd để chọn nhiều cơ sở.</small></label>
        <StatusField value={payload.status} />
      </>}
      {entityType === "news" && <>
        <TextField name="slug" label="Đường dẫn (slug)" value={payload.slug} /><TextField name="title" label="Tiêu đề" value={payload.title} /><TextField name="summary" label="Tóm tắt" value={payload.summary} multiline /><TextField name="bodyText" label="Nội dung · mỗi đoạn cách nhau một dòng trống" value={payload.bodyText} multiline />
        <MediaUploadField key={String(payload.coverUrl)} liveCover={props.liveCover} slug={scenarioSlug} name="coverUrl" altName="coverAlt" label="Ảnh bìa" initialUrl={payload.coverUrl} initialAlt={payload.coverAlt} projectUrl={props.supabaseUrl} publishableKey={props.publishableKey} canUpload={Boolean(process.env.MEDIA_PROCESSOR_URL && process.env.MEDIA_PROCESSOR_SECRET)} library={props.mediaOptions} /><TextField name="metaTitle" label="Tiêu đề SEO" value={payload.metaTitle} /><TextField name="metaDescription" label="Mô tả SEO" value={payload.metaDescription} multiline /><StatusField value={payload.status} />
      </>}
      {entityType === "page" && <>
        <TextField name="slug" label="Đường dẫn (slug)" value={payload.slug} /><TextField name="title" label="Tiêu đề" value={payload.title} /><TextField name="description" label="Mô tả ngắn" value={payload.description} multiline /><TextField name="bodyText" label="Nội dung · mỗi đoạn cách nhau một dòng trống" value={payload.bodyText} multiline /><TextField name="metaTitle" label="Tiêu đề SEO" value={payload.metaTitle} /><TextField name="metaDescription" label="Mô tả SEO" value={payload.metaDescription} multiline /><StatusField value={payload.status} />
      </>}
      {entityType === "faq" && <><TextField name="question" label="Câu hỏi" value={payload.question} /><TextField name="answer" label="Trả lời" value={payload.answer} multiline /><TextField name="category" label="Nhóm" value={payload.category} /><TextField name="sortOrder" label="Thứ tự hiển thị" value={payload.sortOrder} type="number" /><StatusField value={payload.status} /></>}
      {entityType === "location" && <>
        <TextField name="city" label="Thành phố" value={payload.city} /><TextField name="name" label="Tên cơ sở" value={payload.name} /><TextField name="slug" label="Đường dẫn (slug)" value={payload.slug} /><TextField name="address" label="Địa chỉ" value={payload.address} multiline /><TextField name="phone" label="Điện thoại cơ sở" value={payload.phone} /><TextField name="openingHours" label="Giờ mở cửa" value={payload.openingHours} /><TextField name="mapUrl" label="Đường dẫn bản đồ HTTPS" value={payload.mapUrl} /><TextField name="metaTitle" label="Tiêu đề SEO" value={payload.metaTitle} /><TextField name="metaDescription" label="Mô tả SEO" value={payload.metaDescription} multiline />
        <label className={styles.field}><span><input type="checkbox" name="npcAvailable" defaultChecked={Boolean(payload.npcAvailable)} /> Có thể đặt NPC</span></label><label className={styles.field}><span><input type="checkbox" name="costumeAvailable" defaultChecked={Boolean(payload.costumeAvailable)} /> Có trang phục cổ trang</span></label><label className={styles.field}><span><input type="checkbox" name="active" defaultChecked={Boolean(payload.active)} /> Đang hoạt động</span></label>
      </>}
      {entityType === "site_settings" && <>
        <TextField name="hotline" label="Hotline" value={payload.hotline} /><TextField name="openingHours" label="Giờ mở cửa chung" value={payload.openingHours} /><TextField name="messengerUrl" label="Đường dẫn Messenger HTTPS" value={payload.messengerUrl} /><TextField name="zaloNumber" label="Số Zalo" value={payload.zaloNumber} />
        <label className={styles.field}>Hồ sơ nổi bật<select name="featuredScenarioId" defaultValue={String(payload.featuredScenarioId ?? "")}><option value="">Không chọn</option>{props.scenarioOptions?.map((option) => <option key={option.id} value={option.id}>{option.name}</option>)}</select></label>
      </>}
      <div className={styles.actions}>
        <button type="submit" className={`${styles.button} ${styles.primary}`}>Lưu bản nháp</button>
      </div>
    </form>
    <ContentPublishControls entityType={entityType} entityId={entityId} canPublish={Boolean(draftAt)} canUndo={latestRevision?.action === "publish"} />
  </main>;
}
