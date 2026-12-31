import Link from "next/link";
import { getSelectedCity } from "@/lib/city";
import type { Metadata } from "next";
import { io } from "next/cache";
import { notFound } from "next/navigation";
import { listPublicBookingOptions } from "@/modules/booking";
import { BookingForm } from "./BookingForm";

export const metadata: Metadata = {
  title: "Đặt lịch",
  description: "Chọn hồ sơ và ca đang mở tại cơ sở Kịch Bản Sát.",
  robots: { index: false },
};
type Props = PageProps<"/dat-lich">;

export default async function BookingPage({ searchParams }: Props) {
  await io();
  const query = await searchParams;
  const options = await listPublicBookingOptions();
  const slot = options.slots.find((s) => s.id === query.slot);
  const joining = query.mode === "join" || slot?.isMatch;
  const defaultLocation = joining
    ? options.locations.find((l) => l.id === slot?.locationId)?.slug
    : options.locations.find((location) => location.slug === query["co-so"])?.slug;
  const defaultScenario = joining
    ? options.scenarios.find((s) => s.id === slot?.scenarioId)?.slug
    : options.scenarios.find((scenario) => scenario.slug === query["kich-ban"])?.slug;
  const defaultSlot =
    typeof query.slot === "string" && options.slots.some((slot) => slot.id === query.slot) ? query.slot : undefined;
  if (joining && (!defaultLocation || !defaultScenario || !slot?.acceptsMatch || !slot.isMatch || slot.seatsHeld>=Math.min(slot.seatsMax,options.scenarios.find(s=>s.id===slot.scenarioId)?.playersMax??0) ||
    !options.scenarioLocationLinks.some(l => l.scenarioId === slot.scenarioId && l.locationId === slot.locationId)))
    return (
      <p>
        Kèo này đã đóng. <Link href="/ghep-keo">Xem các kèo khác →</Link>
      </p>
    );
  if (query["co-so"] && !defaultLocation) notFound();
  if (query["kich-ban"] && !defaultScenario) notFound();

  const mode = joining ? "join" : query.mode === "open" ? "open" : undefined;
  return (
    <BookingForm
      key={[mode, defaultSlot, defaultScenario, defaultLocation, query.dm].join("-")}
      mode={mode}
      defaultCity={await getSelectedCity()}
      defaultDm={!joining && typeof query.dm === "string" ? query.dm : ""}
      locations={options.locations}
      scenarios={options.scenarios}
      scenarioLocationLinks={options.scenarioLocationLinks}
      slots={options.slots.map((slot) => ({
        ...slot,
        startAt: slot.startAt.toISOString(),
        endAt: slot.endAt.toISOString(),
      }))}
      defaultLocation={defaultLocation}
      defaultScenario={defaultScenario}
      defaultSlot={defaultSlot}
    />
  );
}
