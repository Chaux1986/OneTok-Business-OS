import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";
import path from "node:path";

// Load the root .env file
config({
  path: path.resolve(process.cwd(), "../../.env"),
});

export default defineConfig({
  dialect: "postgresql",

  schema: "./src/schema/**/*.ts",

  out: "./drizzle",

  dbCredentials: {
    url: process.env.DATABASE_URL!,
  },

  verbose: true,

  strict: true,
});
