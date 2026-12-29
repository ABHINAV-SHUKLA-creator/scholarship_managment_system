import { z } from "zod";

const MAX_BCRYPT_BYTES = 72; // bcrypt only uses the first 72 bytes of a password
export const registerSchema = z.object({
  username: z.string().trim().min(3).max(30),
  email: z.email().trim().toLowerCase(),
  password: z.string().min(8, "Password must be at least 8 characters long").refine((val) => Buffer.byteLength(val, 'utf8') <= MAX_BCRYPT_BYTES, "Password must not exceed 72 bytes"), // bcrypt only uses the first 72 bytes
});

export const loginSchema = z.object({
  email: z.email().trim().toLowerCase(),
  password: z.string().min(1),
});
