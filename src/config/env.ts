import dotenv from "dotenv";
import { z } from "zod";

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "production", "test"]),
  PORT: z.coerce.number().int().min(1).max(65535),
  CLIENT_URL: z.url(),
  DATABASE_URL: z
    .string()
    .min(1)
    .refine(
      (value) =>
        value.startsWith("postgresql://") || value.startsWith("postgres://"),
      "DATABASE_URL must be a valid PostgreSQL connection string"
    ),
  JWT_SECRET: z
    .string()
    .min(32, "JWT_SECRET must be at least 32 characters long"),
  JWT_EXPIRES_IN: z.string().min(1),
  GOOGLE_CLIENT_ID: z.string().min(1),
  IMGBB_API_KEY: z.string().min(1),
  STRIPE_SECRET_KEY: z
    .string()
    .min(1)
    .refine(
      (value) => value.startsWith("sk_"),
      "STRIPE_SECRET_KEY must start with sk_"
    ),
  STRIPE_WEBHOOK_SECRET: z
    .string()
    .min(1)
    .refine(
      (value) => value.startsWith("whsec_"),
      "STRIPE_WEBHOOK_SECRET must start with whsec_"
    ),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const details = parsed.error.issues
    .map((issue) => `  - ${issue.path.join(".") || "env"}: ${issue.message}`)
    .join("\n");

  process.stderr.write(`Invalid environment configuration:\n${details}\n`);
  process.exit(1);
}

export type Env = z.infer<typeof envSchema>;
export const env: Readonly<Env> = Object.freeze(parsed.data);
