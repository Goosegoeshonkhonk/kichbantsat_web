import { z } from "zod";

const name = z.string().transform((value) => value.normalize("NFC").replace(/\s+/g, " ").trim()).pipe(z.string().min(1).max(60));
const capacity = z.number().int().min(1).max(50);

export const newRoomSchema = z.object({ locationId: z.uuid(), name, capacity });
export const roomEditSchema = z.object({ roomId: z.uuid(), name, capacity });

export type NewRoomInput = z.input<typeof newRoomSchema>;
export type RoomEditInput = z.input<typeof roomEditSchema>;
export type RoomResult = { ok: true; id: string } | { ok: false; reason: "invalid" | "duplicate" | "too_small" | "in_use" };
