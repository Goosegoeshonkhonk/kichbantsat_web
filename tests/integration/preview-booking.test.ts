import {randomUUID} from "node:crypto";
import {eq, inArray, sql} from "drizzle-orm";
import {it,expect} from "vitest";
import {withService} from "@/db/client";
import {bookings,bookingSubmitLimits,locations,slots,scenarioLocations,scenarios,outboxEvents} from "@/db/schema";
import {cancelDemoBooking,createPublicBooking,getPublicBookingRecap,listBookingsNeedingContact} from "@/modules/booking";

it.skipIf(!process.env.DATABASE_URL)("reserves only demo seats, deduplicates retries, allows private cancellation and releases a flexible slot",async()=>{
  const locationId=randomUUID(),slotId=randomUUID(),scenarioId=randomUUID();
  const client=randomUUID(),nonce=randomUUID();
  const input={locationId,scenarioId,slotId,name:"Khách đặt thử",phone:"0000000000",mode:"open" as const,playerCount:2,npcRequested:false,costumeRequested:false,consent:true as const};
  await withService(async tx=>{
    await tx.insert(locations).values({id:locationId,city:"Test",slug:"private-"+locationId,name:"Test"});
    await tx.insert(scenarios).values({id:scenarioId,slug:"demo-"+scenarioId,name:"Test",difficulty:2,playersMin:5,playersMax:5,durationMin:60,durationMax:90,priceDay:0,priceNight:0,status:"published"});
    await tx.insert(scenarioLocations).values({locationId,scenarioId});
    await tx.insert(slots).values({id:slotId,locationId,startAt:new Date(Date.now()+86400000),endAt:new Date(Date.now()+93600000),seatsMax:5});
  });
  try {
    expect((await createPublicBooking(input,client,nonce)).ok).toBe(false);
    await withService(tx=>tx.update(locations).set({slug:"demo-"+locationId}).where(eq(locations.id,locationId)));
    const [a,b]=await Promise.all([createPublicBooking(input,client,nonce),createPublicBooking(input,client,nonce)]);
    if(!a.ok)throw Error(a.reason);
    expect(b).toEqual(a);
    // A real request must never join a trial group on a shared database.
    expect(await createPublicBooking({...input, mode:"join", phone:"0912345678"},client)).toMatchObject({ok:false,reason:"unavailable"});
    const queue=await listBookingsNeedingContact(locationId);
    expect(queue).toHaveLength(1);
    expect(queue[0]).toMatchObject({code:a.code,held:2});
    expect(await withService(tx=>tx.select({id:outboxEvents.id}).from(outboxEvents).where(sql`${outboxEvents.payload}->>'targetId' = ${queue[0].id}`))).toHaveLength(0);
    expect(await cancelDemoBooking(a.code,"wrong")).toBe(false);
    expect(await cancelDemoBooking(a.code,a.token)).toBe(true);
    expect(await cancelDemoBooking(a.code,a.token)).toBe(false);
    expect(await getPublicBookingRecap(a.code,a.token)).toMatchObject({trial:true,status:"cancelled"});
    expect(await withService(tx=>tx.select().from(slots).where(eq(slots.id,slotId)))).toMatchObject([{seatsHeld:0,scenarioId:null}]);
  } finally {
    await withService(async tx=>{
      const ids=(await tx.select({id:bookings.id}).from(bookings).where(eq(bookings.slotId,slotId))).map(b=>b.id);
      await tx.delete(outboxEvents).where(inArray(sql`${outboxEvents.payload}->>'targetId'`, ids));
      await tx.delete(bookings).where(eq(bookings.slotId,slotId));
      await tx.delete(bookingSubmitLimits).where(eq(bookingSubmitLimits.key,client));
      await tx.delete(slots).where(eq(slots.id,slotId));
      await tx.delete(scenarioLocations).where(eq(scenarioLocations.locationId,locationId));
      await tx.delete(scenarios).where(eq(scenarios.id,scenarioId));
      await tx.delete(locations).where(eq(locations.id,locationId));
    });
  }
});
