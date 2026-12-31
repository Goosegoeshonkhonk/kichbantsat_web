import { z } from "zod";
import { normalizeVnPhone } from "./phone";

function contact(value: string) {
  if (/^[a-z0-9]/i.test(value) && z.email().safeParse(value).success) return value.toLowerCase();
  const phone=normalizeVnPhone(value);
  if(phone) return phone;
  const profile=value.match(/^(?:https?:\/\/)?(?:(?:www|m)\.)?(?:facebook\.com|fb\.com)\/([a-z0-9.]{3,80}|profile\.php\?id=\d{5,25})\/?$/i);
  if(!profile || /^(?:profile\.php|groups|pages|share|watch|reel|photo\.php|\.+)$/i.test(profile[1])) return null;
  return "https://www.facebook.com/"+profile[1].toLowerCase();
}

export const publicBookingSchema = z.object({
  locationId: z.uuid(),
  scenarioId: z.uuid(),
  mode: z.enum(["open", "join"]).optional(),
  dm: z.uuid().optional(),
  firstTime: z.boolean().optional(),
  slotId: z.uuid(),
  name: z.string().trim().min(2).max(120),
  contactChannel:z.enum(["phone","messenger","zalo","email"]).optional(),
  phone: z.string().trim().max(140).transform(contact).pipe(z.string()),
  playerCount: z.coerce.number().int().min(1).max(20),
  npcRequested: z.boolean(),
  costumeRequested: z.boolean(),
  consent: z.literal(true),
}).refine(b=>b.contactChannel==="email" ? b.phone.includes("@") : b.contactChannel==="messenger" ? b.phone.startsWith("https://") : /^0\d{9}$/.test(b.phone))
  .refine(b=>b.mode!=="join" || !(b.dm||b.firstTime||b.npcRequested||b.costumeRequested));

export type PublicBookingInput = z.infer<typeof publicBookingSchema>;

export const bookingLookupSchema = z.object({
  code: z.string().trim().toUpperCase().regex(/^KBS-[2-9A-HJ-NP-Z]{8}$/),
  phone: z.string().trim().min(8).max(24).transform(normalizeVnPhone).pipe(z.string().regex(/^0\d{9}$/)),
});
