import dotenv from "dotenv";
import { z } from "zod";
import path from "node:path";


dotenv.config({
  path: path.resolve(
    process.cwd(),
    "../../.env",
  ),
});


const envSchema = z.object({

  NODE_ENV: z
    .enum([
      "development",
      "test",
      "production",
    ])
    .default("development"),


  PORT: z
    .string()
    .default("3000")
    .transform(Number),


  DATABASE_URL: z
    .string()
    .min(1),


  JWT_SECRET: z
    .string()
    .min(
      16,
      "JWT_SECRET must be at least 16 characters",
    ),


  CORS_ORIGIN: z
    .string()
    .optional(),


  APP_URL: z
    .string()
    .default("http://localhost:5173"),


  // Outbound email (SMTP). When SMTP_HOST is unset the app falls back to
  // logging emails to the console (development only).
  SMTP_HOST: z
    .string()
    .optional(),


  SMTP_PORT: z
    .string()
    .optional()
    .transform(
      (value) =>
        value
          ? Number(value)
          : 587,
    ),


  SMTP_USER: z
    .string()
    .optional(),


  SMTP_PASS: z
    .string()
    .optional(),


  SMTP_FROM: z
    .string()
    .optional()
    .default("Wantok Ledger <no-reply@wantokledger.com>"),


  // In-process subscription renewal scheduler. Runs due renewals on an
  // interval. Set to false to disable and drive renewals from an external
  // scheduler via POST /api/billing-invoices/renewals/process instead.
  BILLING_RENEWAL_ENABLED: z
    .string()
    .default("true")
    .transform(
      (value) =>
        value === "true",
    ),


  BILLING_RENEWAL_INTERVAL_MS: z
    .string()
    .default("3600000")
    .transform(Number),

});


export const env =
  envSchema.parse(
    process.env,
  );
