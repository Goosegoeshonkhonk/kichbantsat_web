import { z } from "zod";

/** Staff login. The email is trimmed and lowercased before validation (Review Focus 1). */
export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(8),
});

export type LoginInput = z.infer<typeof loginSchema>;
