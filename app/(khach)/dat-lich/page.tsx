import type { Metadata } from "next";
import { io } from "next/cache";
import { notFound } from "next/navigation";
import { listPublicBookingOptions } from "@/modules/booking";
import { BookingForm } from "./BookingForm";
import styles from "@/ui/publication.module.css";

export const metadata: Metadata = { title: "Đặt lịch", description: "Chọn hồ sơ và ca đang mở tại cơ sở Kịch Bản Sát." };
type Props = PageProps<"/dat-lich">;

export default async function BookingPage({ searchParams }: Props) {
  await io();
  const query = await searchParams;
  const options = await listPublicBookingOptions();
  const defaultLocation = options.locations.find((location) => location.slug === query["co-so"])?.slug;
  const defaultScenario = options.scenarios.find((scenario) => scenario.slug === query["kich-ban"])?.slug;
  const defaultSlot = typeof query.slot === "string" && options.slots.some((slot) => slot.id === query.slot) ? query.slot : undefined;
  if (query["co-so"] && !defaultLocation) notFound();
  if (query["kich-ban"] && !defaultScenario) notFound();

  return <main className={styles.page}>
    <p className={styles.eyebrow}>CHỌN CUỘC CHƠI</p>
    <h1>Đặt lịch vào vai</h1>
    <p className={styles.intro}>Chọn thành phố, cơ sở, hồ sơ và ca đang mở. Tiệm sẽ liên hệ để xác nhận yêu cầu trước khi lịch được chốt.</p>
    <BookingForm
      locations={options.locations}
      scenarios={options.scenarios}
      scenarioLocationLinks={options.scenarioLocationLinks}
      slots={options.slots.map((slot) => ({ ...slot, startAt: slot.startAt.toISOString(), endAt: slot.endAt.toISOString() }))}
      defaultLocation={defaultLocation}
      defaultScenario={defaultScenario}
      defaultSlot={defaultSlot}
    />
  </main>;
}
