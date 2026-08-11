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

});


export const env =
  envSchema.parse(
    process.env,
  );
