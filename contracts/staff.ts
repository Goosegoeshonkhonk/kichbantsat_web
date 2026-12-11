import { z } from "zod";

export const staffAccountSchema = z.object({
  username: z.string().trim().toLowerCase().min(3).max(32).regex(/^[a-z0-9._-]+$/),
  name: z.string().trim().min(2).max(120),
  password: z.string().min(10).max(128),
  role: z.enum(["admin", "page_duty", "gm"]),
  locationId: z.union([z.uuid(), z.literal("")]).optional(),
}).refine((value) => value.role === "admin" || Boolean(value.locationId), { path: ["locationId"], message: "Chọn cơ sở cho tài khoản nhân viên." });

export type StaffAccountInput = z.infer<typeof staffAccountSchema>;
