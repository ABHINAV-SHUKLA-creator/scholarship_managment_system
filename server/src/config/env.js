import path from "node:path";
import dotenv from "dotenv";
import { z } from "zod";

dotenv.config({ path: path.join(import.meta.dirname, "../../.env"), quiet: true });

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().default(5000),
  MONGODB_URI: z.string().min(1, "MONGODB_URI is required"),
  ACCESS_SECRET_TOKEN: z.string().min(16, "ACCESS_SECRET_TOKEN must be at least 16 characters"),
  ACCESS_TOKEN_EXPIRY: z.string().default("15m"),
  REFRESH_SECRET_TOKEN: z.string().min(16, "REFRESH_SECRET_TOKEN must be at least 16 characters"),
  REFRESH_TOKEN_EXPIRY: z.string().default("7d"),
  
  CLIENT_URL: z.string().default("http://localhost:5173"),
  REDIS_URL: z.string().url().default("redis://127.0.0.1:6379"),
  
  UPLOAD_DIR: z.string().default("uploads"),
  MAX_UPLOAD_MB: z.coerce.number().default(5),

  ANTHROPIC_API_KEY: z.string().optional(),
  AI_EXTRACTION_MODEL: z.string().default("claude-sonnet-5-5"),
  AI_MESSAGE_MODEL: z.string().default("claude-haiku-5-5"),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment variables:");
  for (const issue of parsed.error.issues) {
    console.error(`  - ${issue.path.join(".")}: ${issue.message}`);
  }
  process.exit(1);
}

export default parsed.data;
