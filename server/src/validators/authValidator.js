import { z } from "zod";

export const registerSchema = z.object({
  username: z.string().trim().min(3).max(40),
  email: z.email().toLowerCase(),
  password: z.string().min(8).max(72), // bcrypt only uses the first 72 bytes
});

export const loginSchema = z.object({
  email: z.email().toLowerCase(),
  password: z.string().min(1),
});
