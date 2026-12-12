import { and, asc, eq, gte, inArray, lt, ne, sum } from "drizzle-orm";
import { withService } from "@/db/client";
import { bookingPayments, bookings, exportLogs, locations, rooms, scenarios, sessions, slots, staff } from "@/db/schema";
import { parseExportRange } from "../domain/range";
import { toCsv } from "../domain/csv";

export type ExportEntity = "bookings" | "sessions";
const time = (value: Date) => value.toISOString();

export async function createAdminCsvExport(input: { entity: string; fromDate: string; toDate: string; locationId?: string }, actorStaffId: string) {
  if (input.entity !== "bookings" && input.entity !== "sessions") return { ok: false as const, error: "Loại dữ liệu chưa được hỗ trợ." };
  const entity: ExportEntity = input.entity;
  if (input.locationId && !/^[0-9a-f-]{36}$/i.test(input.locationId)) return { ok: false as const, error: "Cơ sở không hợp lệ." };
  const range = parseExportRange(input.fromDate, input.toDate);
  if (!range.ok) return range;

  return withService(async (tx) => {
    const [location] = input.locationId
      ? await tx.select({ id: locations.id, slug: locations.slug }).from(locations).where(eq(locations.id, input.locationId))
      : [];
    if (input.locationId && !location) return { ok: false as const, error: "Không tìm thấy cơ sở đã chọn." };
    const locationCondition = input.locationId ? eq(slots.locationId, input.locationId) : undefined;
    let csv: string;
    let rowCount: number;
    if (entity === "bookings") {
      const rows = await tx.select({
        code: bookings.code, startAt: slots.startAt, city: locations.city, location: locations.name, scenario: scenarios.name,
        customer: bookings.name, phone: bookings.phone, players: bookings.playerCount, status: bookings.status,
        npc: bookings.npcRequested, costume: bookings.costumeRequested, depositExempt: bookings.depositExempt, createdAt: bookings.createdAt,
      }).from(bookings).innerJoin(slots, eq(slots.id, bookings.slotId)).innerJoin(locations, eq(locations.id, slots.locationId)).innerJoin(scenarios, eq(scenarios.id, bookings.scenarioId))
        .where(and(gte(slots.startAt, range.from), lt(slots.startAt, range.toExclusive), locationCondition)).orderBy(asc(slots.startAt), asc(bookings.createdAt));
      rowCount = rows.length;
      csv = toCsv(["Mã đặt chỗ", "Bắt đầu", "Thành phố", "Cơ sở", "Hồ sơ", "Khách", "Điện thoại", "Số người", "Trạng thái", "NPC", "Trang phục cổ trang", "Miễn cọc", "Tạo lúc"], rows.map((row) => [row.code, time(row.startAt), row.city, row.location, row.scenario, row.customer, row.phone, row.players, row.status, row.npc ? "Có" : "Không", row.costume ? "Có" : "Không", row.depositExempt ? "Có" : "Không", time(row.createdAt)]));
    } else {
      const rows = await tx.select({
        sessionCode: sessions.code, bookingId: bookings.id, bookingCode: bookings.code, startAt: slots.startAt, endAt: slots.endAt,
        city: locations.city, location: locations.name, scenario: scenarios.name, room: rooms.name,
        guide: staff.name, customer: bookings.name, phone: bookings.phone, players: bookings.playerCount,
        bookingStatus: bookings.status,
      }).from(sessions).innerJoin(slots, eq(slots.id, sessions.slotId)).innerJoin(locations, eq(locations.id, slots.locationId)).innerJoin(scenarios, eq(scenarios.id, slots.scenarioId))
        .leftJoin(rooms, eq(rooms.id, slots.roomId)).leftJoin(staff, eq(staff.id, slots.assignedStaffId))
        .innerJoin(bookings, and(eq(bookings.slotId, slots.id), ne(bookings.status, "cancelled")))
        .where(and(gte(slots.startAt, range.from), lt(slots.startAt, range.toExclusive), locationCondition)).orderBy(asc(slots.startAt), asc(bookings.createdAt));
      const ids = [...new Set(rows.map((row) => row.bookingId))];
      const payments = ids.length ? await tx.select({ bookingId: bookingPayments.bookingId, paid: sum(bookingPayments.amount) }).from(bookingPayments)
        .where(inArray(bookingPayments.bookingId, ids)).groupBy(bookingPayments.bookingId) : [];
      const paidById = new Map(payments.map((payment) => [payment.bookingId, payment.paid ?? "0"]));
      rowCount = rows.length;
      csv = toCsv(["Mã ca", "Mã đặt chỗ", "Bắt đầu", "Kết thúc", "Thành phố", "Cơ sở", "Hồ sơ", "Phòng", "Người dẫn", "Khách", "Điện thoại", "Số người", "Đã thu cọc", "Trạng thái đặt chỗ"], rows.map((row) => [row.sessionCode, row.bookingCode, time(row.startAt), time(row.endAt), row.city, row.location, row.scenario, row.room ?? "", row.guide ?? "", row.customer, row.phone, row.players, paidById.get(row.bookingId) ?? "0", row.bookingStatus]));
    }

    await tx.insert(exportLogs).values({ entity, locationId: location?.id ?? null, fromDate: input.fromDate, toDate: input.toDate, rowCount, exportedBy: actorStaffId });
    const locationSuffix = location ? `-${location.slug.replace(/[^a-z0-9-]/gi, "-")}` : "";
    const filename = `${entity}-${input.fromDate}-${input.toDate}${locationSuffix}.csv`;
    return { ok: true as const, csv, filename, rowCount };
  });
}
