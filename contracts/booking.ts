import { z } from "zod";
import { normalizeVnPhone } from "./phone";

export const publicBookingSchema = z.object({
  locationId: z.uuid(),
  scenarioId: z.uuid(),
  mode: z.enum(["open", "join"]).optional(),
  dm: z.uuid().optional(),
  firstTime: z.boolean().optional(),
  slotId: z.uuid(),
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(8).max(24).transform(normalizeVnPhone).pipe(z.string().regex(/^0\d{9}$/)),
  playerCount: z.coerce.number().int().min(1).max(20),
  npcRequested: z.boolean(),
  costumeRequested: z.boolean(),
  consent: z.literal(true),
});

export type PublicBookingInput = z.infer<typeof publicBookingSchema>;

export const bookingLookupSchema = z.object({
  code: z.string().trim().toUpperCase().regex(/^KBS-[2-9A-HJ-NP-Z]{8}$/),
  phone: z.string().trim().min(8).max(24).transform(normalizeVnPhone).pipe(z.string().regex(/^0\d{9}$/)),
});
