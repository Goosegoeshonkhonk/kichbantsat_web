import { and, eq, asc, lt, gte, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { withService } from "@/db/client";
import {
  staffCalendar,
  staffRoles,
  staff,
  locations,
  slots,
  scenarios,
  rooms,
  sessions,
  auditLog,
  scenarioLocations,
  dmScripts,
  dmProfiles,
  bookings,
} from "@/db/schema";
import { vietnam, addDay, weekStart, overlaps } from "@/contracts/calendar";

const hour = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const edit = z.object({
  roleId: z.uuid(),
  kind: z.enum(["free", "duty"]),
  note: z.string().trim().max(240),
  days: z
    .array(z.object({ day: z.iso.date(), revision: z.number().int().nonnegative() }))
    .min(1)
    .max(7),
  windows: z.array(z.object({ from: hour, to: hour })).max(6),
});
export async function editCalendar(actor: string, input: unknown) {
  const result = edit.safeParse(input);
  if (!result.success) return "Kiểm tra ngày, giờ và ghi chú.";
  const { roleId, kind, days, windows, note } = result.data;
  windows.sort((a, b) => a.from.localeCompare(b.from));
  if (
    new Set(days.map((x) => x.day)).size !== days.length ||
    windows.some(
      (w, i) =>
        w.from === w.to ||
        (w.from > w.to && (kind === "duty" || w.from < "12:00" || w.to > "06:00")) ||
        (i > 0 && overlaps(w, windows[i - 1])),
    )
  )
    return "Kiểm tra khoảng giờ trùng hoặc giờ kết thúc. Giờ rảnh qua đêm phải bắt đầu từ 12:00 và kết thúc trước 06:01 hôm sau.";
  return withService(async (tx) => {
    const rights = await tx
      .select({ role: staffRoles.role })
      .from(staffRoles)
      .innerJoin(staff, eq(staff.id, staffRoles.staffId))
      .where(and(eq(staff.active, true), eq(staff.id, actor)));
    const admin = rights.some((r) => r.role === "admin");
    const [target] = await tx
      .select({ member: staff.id, role: staffRoles.role })
      .from(staffRoles)
      .innerJoin(staff, eq(staff.id, staffRoles.staffId))
      .innerJoin(locations, eq(locations.id, staffRoles.locationId))
      .where(and(eq(staffRoles.id, roleId), eq(staff.active, true), eq(locations.active, true)))
      .for("update", { of: staff });
    if (
      !target ||
      target.role === "admin" ||
      (!admin && (target.member !== actor || kind !== "free")) ||
      (kind === "duty" && target.role !== "page_duty")
    )
      return "Bạn không có quyền sửa lịch này.";
    const now = vietnam(new Date()),
      today = now.slice(0, 10);
    if (!admin && days.some((d) => d.day <= today || (now.slice(11) === "23:59" && d.day === addDay(today, 1))))
      return "Đã khóa đăng ký lúc 23:59 hôm trước. Hãy liên hệ quản lý.";
    const prior = await tx
      .select()
      .from(staffCalendar)
      .where(
        and(
          eq(staffCalendar.roleId, roleId),
          eq(staffCalendar.kind, kind),
          inArray(
            staffCalendar.day,
            days.map((d) => d.day),
          ),
        ),
      );
    if (days.some((d) => (prior.find((row) => row.day === d.day)?.revision ?? 0) !== d.revision))
      return "Lịch vừa thay đổi. Tải lại trang trước khi sửa tiếp.";
    if (kind === "duty" && windows.length) {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${"guide:" + target.member}, 0))`);
      const other = await tx
        .select({ windows: staffCalendar.windows })
        .from(staffCalendar)
        .innerJoin(staffRoles, eq(staffRoles.id, staffCalendar.roleId))
        .where(
          and(
            eq(staffRoles.staffId, target.member),
            eq(staffCalendar.kind, "duty"),
            sql`${staffCalendar.roleId} <> ${roleId}`,
            inArray(
              staffCalendar.day,
              days.map((d) => d.day),
            ),
          ),
        );
      if (other.some((row) => row.windows.some((a) => windows.some((b) => overlaps(a, b)))))
        return "Đã có ca trực trùng giờ tại cơ sở khác.";
      for (const { day } of days) {
        const busy = await tx
          .select({ start: slots.startAt, end: slots.endAt })
          .from(slots)
          .where(
            and(
              eq(slots.status, "open"),
              eq(slots.assignedStaffId, target.member),
              lt(slots.startAt, new Date(addDay(day, 1) + "T00:00+07:00")),
              sql`${slots.endAt} > ${day + "T00:00+07:00"}::timestamptz`,
            ),
          );
        if (
          busy.some((s) =>
            windows.some((w) => vietnam(s.start) < day + "T" + w.to && vietnam(s.end) > day + "T" + w.from),
          )
        )
          return "Nhân viên đã có ca dẫn trùng giờ.";
      }
    }
    for (const { day, revision } of days) {
      const values = {
        roleId,
        day,
        kind,
        windows,
        note: windows.length ? note : "",
        editor: actor,
        revision: revision + 1,
      };
      const [saved] = await tx
        .insert(staffCalendar)
        .values(values)
        .onConflictDoUpdate({
          target: [staffCalendar.roleId, staffCalendar.day, staffCalendar.kind],
          set: values,
        })
        .returning();
      await tx.insert(auditLog).values({
        actorStaffId: actor,
        source: "portal",
        tableName: "staff_calendar",
        rowId: saved.id,
        action: kind === "free" ? "availability" : "page_duty",
        before: prior.find((row) => row.day === day),
        after: saved,
      });
    }
    return null;
  });
}

export async function calendarWeek(actor: string, admin: boolean, branch?: string, date?: string) {
  const now = vietnam(new Date()),
    today = now.slice(0, 10);
  const first = weekStart(date && /^20\d\d-/.test(date) && z.iso.date().safeParse(date).success ? date : today);
  const days = Array.from({ length: 7 }, (_, i) => addDay(first, i));
  const start = new Date(first + "T00:00+07:00"),
    end = new Date(addDay(first, 7) + "T00:00+07:00");
  return withService(async (tx) => {
    const own = await tx
      .select({ role: staffRoles.role, branch: staffRoles.locationId })
      .from(staffRoles)
      .innerJoin(staff, eq(staff.id, staffRoles.staffId))
      .where(and(eq(staff.id, actor), eq(staff.active, true)));
    const authorized = admin && own.some((r) => r.role === "admin");
    if (admin && !authorized) return null;
    const branches = await tx
      .select({ id: locations.id, name: locations.name, city: locations.city })
      .from(locations)
      .where(
        and(
          eq(locations.active, true),
          authorized
            ? undefined
            : inArray(
                locations.id,
                own.flatMap((r) => (r.branch ? [r.branch] : [])),
              ),
        ),
      )
      .orderBy(asc(locations.city), asc(locations.name));
    const staffed =
      authorized && !branch
        ? await tx
            .select({ branch: staffRoles.locationId })
            .from(staffRoles)
            .innerJoin(staff, eq(staff.id, staffRoles.staffId))
            .where(and(eq(staff.active, true), inArray(staffRoles.role, ["gm", "page_duty"])))
        : [];
    const location =
      branches.find((b) => b.id === branch) ??
      branches.find((b) => staffed.some((r) => r.branch === b.id)) ??
      branches[0];
    if (!location) return null;
    const team = await tx
      .select({ id: staffRoles.id, member: staff.id, name: staff.name, role: staffRoles.role })
      .from(staffRoles)
      .innerJoin(staff, eq(staff.id, staffRoles.staffId))
      .where(
        and(
          eq(staff.active, true),
          eq(staffRoles.locationId, location.id),
          inArray(staffRoles.role, ["gm", "page_duty"]),
        ),
      )
      .orderBy(staff.name);
    const records = await tx
      .select()
      .from(staffCalendar)
      .where(
        and(
          inArray(
            staffCalendar.roleId,
            team.map((t) => t.id),
          ),
          inArray(staffCalendar.day, authorized ? [...days, addDay(first, 7)] : days),
        ),
      );
    const entries = records.flatMap(({ roleId, day, kind, windows, note, revision, editor }) => {
      const mine = team.some((t) => t.id === roleId && t.member === actor);
      if (!authorized && !mine && kind === "duty") return [];
      return [
        {
          roleId,
          day,
          kind,
          windows,
          note: authorized || mine ? note : "",
          revision,
          changed: mine && !!editor && editor !== actor,
        },
      ];
    });
    const shifts = await tx
      .select({
        id: slots.id,
        start: slots.startAt,
        end: slots.endAt,
        title: scenarios.name,
        scenario: slots.scenarioId,
        guide: slots.assignedStaffId,
        room: slots.roomId,
        roomName: rooms.name,
        held: slots.seatsHeld,
        max: slots.seatsMax,
        code: sessions.code,
      })
      .from(slots)
      .leftJoin(scenarios, eq(slots.scenarioId, scenarios.id))
      .leftJoin(rooms, eq(rooms.id, slots.roomId))
      .leftJoin(sessions, eq(sessions.slotId, slots.id))
      .where(
        and(
          eq(slots.status, "open"),
          eq(slots.locationId, location.id),
          gte(slots.startAt, start),
          lt(slots.startAt, end),
          authorized
            ? undefined
            : team.some((p) => p.member === actor && p.role === "gm")
              ? eq(slots.assignedStaffId, actor)
              : sql`false`,
        ),
      )
      .orderBy(slots.startAt);
    const availableRooms = authorized
      ? await tx
          .select({ id: rooms.id, name: rooms.name, capacity: rooms.capacity })
          .from(rooms)
          .where(eq(rooms.locationId, location.id))
          .orderBy(rooms.name)
      : [];
    const scripts = authorized
      ? await tx
          .select({ id: scenarios.id, name: scenarios.name, duration: scenarios.durationMax })
          .from(scenarios)
          .innerJoin(scenarioLocations, eq(scenarios.id, scenarioLocations.scenarioId))
          .where(and(eq(scenarioLocations.locationId, location.id), eq(scenarios.status, "published")))
          .orderBy(scenarios.name)
      : [];
    const trained = authorized
      ? await tx
          .select({ member: dmProfiles.staffId, scenario: dmScripts.scenarioId })
          .from(dmScripts)
          .innerJoin(dmProfiles, eq(dmProfiles.id, dmScripts.profileId))
          .where(
            inArray(
              dmProfiles.staffId,
              team.map((t) => t.member),
            ),
          )
      : [];
    const requests = authorized
      ? await tx
          .select({ id: bookings.slotId, person: bookings.requestedDmId, script: bookings.scenarioId })
          .from(bookings)
          .where(
            and(
              inArray(
                bookings.slotId,
                shifts.map((s) => s.id),
              ),
              sql`${bookings.status} <> 'cancelled'`,
            ),
          )
      : [];
    return {
      admin: authorized,
      actor,
      branches,
      location,
      team,
      entries,
      scripts,
      availableRooms,
      trained,
      days,
      today,
      now,
      shifts: shifts.map((s) => ({
        ...s,
        start: vietnam(s.start),
        end: vietnam(s.end),
        requested: requests.find((b) => b.id === s.id && b.person)?.person,
        booked: requests.find((b) => b.id === s.id)?.script,
      })),
    };
  });
}
export type WeekData = NonNullable<Awaited<ReturnType<typeof calendarWeek>>>;
