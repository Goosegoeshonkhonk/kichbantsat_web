import type { Metadata } from "next";
import { io } from "next/cache";
import { notFound } from "next/navigation";
import { getSelectedCity } from "@/lib/city";
import { listPublicBookingOptions } from "@/modules/booking";
import { BookingForm } from "./BookingForm";
import styles from "@/ui/publication.module.css";

export const metadata: Metadata = { title: "Đặt lịch", description: "Chọn hồ sơ và ca đang mở tại cơ sở Kịch Bản Sát." };
type Props = PageProps<"/dat-lich">;

export default async function BookingPage({ searchParams }: Props) {
  await io();
  const query = await searchParams;
  const [options, selectedCity] = await Promise.all([listPublicBookingOptions(), getSelectedCity()]);
  const defaultLocation = options.locations.find((location) => location.slug === query["co-so"])?.slug;
  const defaultScenario = options.scenarios.find((scenario) => scenario.slug === query["kich-ban"])?.slug;
  const defaultSlot = typeof query.slot === "string" && options.slots.some((slot) => slot.id === query.slot) ? query.slot : undefined;
  // Start from the city chosen in the header, but only if it has a location open for booking.
  const defaultCity = options.locations.some((location) => location.city === selectedCity) ? selectedCity ?? undefined : undefined;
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
      defaultCity={defaultCity}
      defaultLocation={defaultLocation}
      defaultScenario={defaultScenario}
      defaultSlot={defaultSlot}
    />
  </main>;
}
