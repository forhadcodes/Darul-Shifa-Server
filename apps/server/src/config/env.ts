import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';

const envPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../.env');
dotenv.config({ path: envPath });

const optionalEnv = z
  .string()
  .optional()
  .transform((value) => {
    const trimmed = value?.trim();
    return trimmed ? trimmed : undefined;
  });

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(5000),
  DATABASE_URL: z.string().trim().min(1).default('mongodb://127.0.0.1:27017/darul-shifa'),
  CLIENT_URL: z.string().trim().url().default('http://localhost:3000'),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  STRIPE_SECRET_KEY: optionalEnv,
  STRIPE_WEBHOOK_SECRET: optionalEnv,
  STRIPE_PUBLISHABLE_KEY: optionalEnv,
  GEMINI_API_KEY: optionalEnv,
});

export const env = envSchema.parse(process.env);
export type Env = z.infer<typeof envSchema>;
