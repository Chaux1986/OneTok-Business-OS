import postgres from "postgres";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) throw new Error("DATABASE_URL is not defined");

const migrationsDir = path.resolve(import.meta.dir, "../drizzle");
const journalPath = path.join(migrationsDir, "meta", "_journal.json");
const journal = JSON.parse(readFileSync(journalPath, "utf8"));

const sql = postgres(databaseUrl, { max: 1 });
try {
  const [{ count: tableCount }] = await sql`
    select count(*)::int as count
    from information_schema.tables
    where table_schema = 'public' and table_type = 'BASE TABLE'
  `;
  const [{ reg }] = await sql`select to_regclass('drizzle.__drizzle_migrations') as reg`;
  if (!reg) {
    console.log(JSON.stringify({ ok: false, reason: "missing_drizzle_migrations_table", tableCount }, null, 2));
    process.exit(2);
  }

  const rows = await sql`select id, hash, created_at from drizzle.__drizzle_migrations order by created_at asc`;
  if (rows.length > 0) {
    console.log(JSON.stringify({ ok: true, state: "journal_has_rows", tableCount, applied: rows.length }, null, 2));
    process.exit(0);
  }
  if (tableCount === 0) {
    console.log(JSON.stringify({ ok: true, state: "fresh_empty_db", tableCount, applied: 0 }, null, 2));
    process.exit(0);
  }

  console.log("Schema present but drizzle.__drizzle_migrations is empty.");
  console.log("This script can baseline the migration journal for an existing DB.");
  console.log("It does NOT run migrations. Run on a disposable copy first.");
  console.log(`Tables in public schema: ${tableCount}`);
  console.log(`Journal entries: ${journal.entries.length}`);

  if (process.argv.includes("--apply")) {
    for (const entry of journal.entries) {
      const file = path.join(migrationsDir, `${entry.tag}.sql`);
      const hash = createHash("sha256").update(readFileSync(file)).digest("hex");
      await sql`insert into drizzle.__drizzle_migrations (hash, created_at) values (${hash}, ${String(entry.when)})`;
      console.log(`baselined ${entry.tag}`);
    }
    const [{ count: applied }] = await sql`select count(*)::int as count from drizzle.__drizzle_migrations`;
    console.log(JSON.stringify({ ok: true, state: "baselined", tableCount, applied }, null, 2));
  } else {
    console.log("Dry run only. Re-run with --apply to insert journal rows.");
  }
} finally {
  await sql.end({ timeout: 5 });
}