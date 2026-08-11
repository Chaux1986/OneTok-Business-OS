import dotenv from "dotenv";
import path from "node:path";

import postgres from "postgres";

import {
  drizzle,
} from "drizzle-orm/postgres-js";

import * as schema from "./schema/index.js";


dotenv.config({
  path: path.resolve(
    process.cwd(),
    "../../.env",
  ),
});


const DATABASE_URL =
  process.env.DATABASE_URL;


if (!DATABASE_URL) {

  throw new Error(
    "DATABASE_URL is not defined",
  );

}


export const sql =
  postgres(
    DATABASE_URL,
  );


export const db =
  drizzle(
    sql,
    {
      schema,
    },
  );
