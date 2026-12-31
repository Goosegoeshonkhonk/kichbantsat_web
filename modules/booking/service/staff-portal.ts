import {and,asc,eq,gt,ne,sql} from "drizzle-orm";
import {withService} from "@/db/client";
import {staffCalendar,bookings, locations,rooms,scenarios,sessions,slots,staff,staffRoles} from "@/db/schema";

export function staffAgenda(staffId:string) {
  return withService(async tx=>{
    const current = and(eq(staff.id,staffId),eq(staff.active,true),eq(locations.active,true),
      eq(staffRoles.locationId,slots.locationId));
    const shifts=await tx.select({id:slots.id, start:slots.startAt,end:slots.endAt,title:scenarios.name,
      branch:locations.name,room:rooms.name,code:sessions.code,chat:slots.groupChatUrl,
      count:slots.seatsHeld,npc:sql<boolean>`bool_or(${bookings.npcRequested})`,
      costume:sql<boolean>`bool_or(${bookings.costumeRequested})`,firstTime:sql<boolean>`bool_or(${bookings.firstTime})`})
      .from(slots).innerJoin(locations,eq(locations.id,slots.locationId))
      .innerJoin(staff,eq(staff.id,slots.assignedStaffId))
      .innerJoin(staffRoles,and(eq(staffRoles.staffId,staff.id),eq(staffRoles.role,"gm")))
      .leftJoin(scenarios,eq(scenarios.id,slots.scenarioId)).leftJoin(rooms,eq(rooms.id,slots.roomId))
      .leftJoin(sessions,eq(sessions.slotId,slots.id))
      .leftJoin(bookings,and(eq(bookings.slotId,slots.id),ne(bookings.status,"cancelled")))
      .where(and(current,gt(slots.endAt,sql`now()`),eq(slots.status,"open")))
      .groupBy(slots.id,scenarios.id,locations.id,rooms.id,sessions.id).orderBy(asc(slots.startAt));
    const queue=await tx.select({id:bookings.id,code:bookings.code,name:bookings.name,phone:bookings.phone,contactChannel:bookings.contactChannel,
      players:bookings.playerCount,match:bookings.isMatch,branch:locations.name,title:scenarios.name,
      start:slots.startAt,minimum:scenarios.playersMin,held:slots.seatsHeld})
      .from(bookings).innerJoin(slots,eq(slots.id,bookings.slotId)).innerJoin(locations,eq(locations.id,slots.locationId))
      .innerJoin(scenarios,eq(scenarios.id,bookings.scenarioId))
      .innerJoin(staffRoles,and(eq(staffRoles.locationId,slots.locationId),eq(staffRoles.role,"page_duty")))
      .innerJoin(staff,eq(staff.id,staffRoles.staffId))
      .where(and(current,eq(bookings.status,"awaiting_contact"),eq(slots.status,"open")))
      .orderBy(asc(bookings.createdAt)).limit(100);
    const duties=await tx.select({id:staffCalendar.id,day:staffCalendar.day,windows:staffCalendar.windows,note:staffCalendar.note,branch:locations.name})
      .from(staffCalendar).innerJoin(staffRoles,eq(staffRoles.id,staffCalendar.roleId))
      .innerJoin(locations,eq(locations.id,staffRoles.locationId)).innerJoin(staff,eq(staff.id,staffRoles.staffId))
      .where(and(eq(staff.active,true),eq(staff.id,staffId),eq(locations.active,true),eq(staffRoles.role,"page_duty"),eq(staffCalendar.kind,"duty"),
        sql`${staffCalendar.day} >= (now() at time zone 'Asia/Ho_Chi_Minh')::date and jsonb_array_length(${staffCalendar.windows})>0`)).orderBy(asc(staffCalendar.day)).limit(30);
    return {shifts,queue,duties};
  });
}
