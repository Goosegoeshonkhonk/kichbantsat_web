import { currentOffer } from "@/modules/booking";
import { Promotion } from "@/ui/Promotion";
import { JsonLd } from "@/ui/JsonLd";
import { breadcrumbSchema, locationMeta, locationSchema } from "../../page-meta";
import { getCachedHomeData } from "../../home-data";
import type { Metadata } from "next";
import { io } from "next/cache";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { formatGathering } from "@/ui/format";
import { ScriptCard } from "@/ui/ScriptCard";
import { listPublicLocationSchedule } from "@/modules/booking";
import { getCachedPublicLocation } from "../../content-data";
import GuestLoading from "../../GuestLoading";
import styles from "@/ui/location-pages.module.css";

type Props = PageProps<"/co-so/[slug]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await io();
  const { slug } = await params;
  const location = await getCachedPublicLocation(slug);
  if (!location) return { title: "Không tìm thấy cơ sở" };
  return locationMeta(location, (await getCachedHomeData()).venue);
}

export default async function LocationDetailPage({ params }: Props) {
  await io();
  const { slug } = await params;
  const location = await getCachedPublicLocation(slug);
  if (!location) notFound();
  return (
    <Suspense fallback={<GuestLoading />}>
      <LocationDetail location={location} slug={slug} />
    </Suspense>
  );
}

type Location = NonNullable<Awaited<ReturnType<typeof getCachedPublicLocation>>>;

async function LocationDetail({ location, slug }: { location: Location; slug: string }) {
  const [schedule, offer, { venue }] = await Promise.all([
    listPublicLocationSchedule(slug),
    currentOffer(location.city, location.slug),
    getCachedHomeData(),
  ]);

  return (
    <main className={styles.page}>
      <JsonLd data={locationSchema(location, venue)} />
      <JsonLd data={breadcrumbSchema([["Các cơ sở", "/co-so"], [location.name, `/co-so/${location.slug}`]])} />
      <nav className={styles.breadcrumb} aria-label="Đường dẫn">
        <Link href="/co-so">Các cơ sở</Link>
        <span aria-hidden="true">/</span>
        <span>{location.name}</span>
      </nav>
      <header className={styles.locationHero}>
        <p className={styles.kicker}>{location.city} · HỒ SƠ CƠ SỞ</p>
        <h1>{location.name}</h1>
        <div className={styles.details}>
          {location.address && (
            <p>
              <span>Địa chỉ</span>
              {location.address}
            </p>
          )}
          {location.openingHours && (
            <p>
              <span>Giờ mở cửa</span>
              {location.openingHours}
            </p>
          )}
          {location.phone && (
            <p>
              <span>Điện thoại</span>
              <a href={`tel:${location.phone}`}>{location.phone}</a>
            </p>
          )}
          {location.mapUrl && (
            <p>
              <span>Bản đồ</span>
              <a href={location.mapUrl} target="_blank" rel="noreferrer">
                Mở bản đồ ↗
              </a>
            </p>
          )}
        </div>
      </header>
      <Promotion offer={offer} />

      <section className={styles.scripts} aria-labelledby="schedule-title">
        <div className={styles.sectionHead}>
          <div>
            <p className={styles.kicker}>LỊCH MỞ TRONG 14 NGÀY</p>
            <h2 id="schedule-title">Ca sắp tới</h2>
          </div>
        </div>
        {schedule.length ? (
          <ul className={styles.scheduleList}>
            {schedule.map((slot) => (
              <li key={slot.id}>
                <span>
                  {new Intl.DateTimeFormat("vi-VN", {
                    weekday: "short",
                    day: "2-digit",
                    month: "2-digit",
                    hour: "2-digit",
                    minute: "2-digit",
                    timeZone: "Asia/Ho_Chi_Minh",
                  }).format(slot.startAt)}
                </span>
                <span>{slot.isMatch ? (slot.seatsHeld-slot.waiting)+"/"+slot.seatsMax+" đã xác nhận" : (slot.seatsMax-slot.seatsHeld)+" chỗ còn"}</span>
                <small>{slot.scenarioName ? `${slot.scenarioName} · ` : ""}{slot.isMatch ? slot.waiting+" người chờ xác nhận" : formatGathering(slot.seatsHeld, slot.scenarioPlayersMin)}</small>
                {slot.seatsHeld>=slot.seatsMax ? <span>{slot.waiting ? "Chờ duyệt" : "Đã đủ người"}</span> : <Link
                  href={`/dat-lich?co-so=${location.slug}${slot.scenarioSlug ? `&kich-ban=${slot.scenarioSlug}` : ""}&slot=${slot.id}`}
                >
                  {slot.isMatch ? "Vào kèo" : "Chọn ca"} →
                </Link>}
              </li>
            ))}
          </ul>
        ) : (
          <p className={styles.muted}>Cơ sở chưa mở ca trong 14 ngày tới. Lịch sẽ xuất hiện ở đây khi tiệm mở bán.</p>
        )}
      </section>

      <section className={styles.experiences} aria-labelledby="experience-title">
        <p className={styles.kicker}>TRẢI NGHIỆM CÓ THỂ ĐẶT</p>
        <h2 id="experience-title">Thêm vai diễn vào cuộc chơi</h2>
        <div className={styles.addons}>
          {location.npcAvailable && (
            <p>
              <strong>NPC</strong>
              <span>Có thể yêu cầu người chơi phụ trong vai diễn. Chi phí được cơ sở xác nhận.</span>
            </p>
          )}
          {location.costumeAvailable && (
            <p>
              <strong>Trang phục cổ trang</strong>
              <span>Có thể hỏi mượn trang phục tại cơ sở. Tình trạng và chi phí được xác nhận khi đặt.</span>
            </p>
          )}
          {!location.npcAvailable && !location.costumeAvailable && (
            <p>Cơ sở chưa cung cấp add-on NPC hoặc trang phục cổ trang.</p>
          )}
        </div>
      </section>

      <section className={styles.scripts} aria-labelledby="scripts-title">
        <div className={styles.sectionHead}>
          <div>
            <p className={styles.kicker}>THƯ VIỆN TẠI ĐÂY</p>
            <h2 id="scripts-title">Kịch bản có ở cơ sở</h2>
          </div>
          <Link href="/kich-ban">Mở toàn bộ hồ sơ →</Link>
        </div>
        {location.scenarios.length ? (
          <div className={styles.scriptGrid}>
            {location.scenarios.map((scenario) => (
              <ScriptCard key={scenario.slug} scenario={scenario} />
            ))}
          </div>
        ) : (
          <p className={styles.muted}>Danh sách kịch bản đang được xác minh.</p>
        )}
      </section>

      <div className={styles.bookingLink}>
        <Link href={`/dat-lich?co-so=${location.slug}`}>
          Tìm lịch tại cơ sở này <span aria-hidden="true">→</span>
        </Link>
      </div>
    </main>
  );
}
