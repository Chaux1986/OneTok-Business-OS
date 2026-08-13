import { beforeAll, describe, expect, test } from "bun:test";
import { sql } from "../client.js";
let connected = false;

beforeAll(async () => {
  try {
    await sql`SELECT 1`;
    connected = true;
  } catch {
    connected = false;
  }
});

const q = async (query: string): Promise<Record<string, number | string>[]> => {
  if (!connected) return [];
  return sql.unsafe(query) as Promise<Record<string, number | string>[]>;
};

describe("live database schema (integration)", () => {
  test("connects to the database", async () => {
    expect(connected).toBe(true);
  });

  test("users_company_email_key unique index is present", async () => {
    const rows = await q(
      "SELECT count(*)::int AS n FROM pg_indexes WHERE indexname = 'users_company_email_key'",
    );
    expect(rows[0]?.n).toBe(1);
  });

  test("sessions.last_used_at column is present", async () => {
    const rows = await q(
      "SELECT count(*)::int AS n FROM information_schema.columns WHERE table_name = 'sessions' AND column_name = 'last_used_at'",
    );
    expect(rows[0]?.n).toBe(1);
  });

  test("workflow_steps and document_versions have NOT NULL company_id", async () => {
    const rows = await q(
      "SELECT table_name FROM information_schema.columns WHERE column_name = 'company_id' AND is_nullable = 'NO' AND table_name IN ('workflow_steps', 'workflow_transitions', 'document_versions')",
    );
    const present = rows.map((r) => String(r.table_name)).sort();
    expect(present).toEqual(["document_versions", "workflow_steps", "workflow_transitions"]);
  });

  test("workflow_transitions has company, workflow, from-step and to-step FKs", async () => {
    const rows = await q(
      "SELECT count(*)::int AS n FROM pg_constraint WHERE conrelid = 'workflow_transitions'::regclass AND contype = 'f'",
    );
    expect(rows[0]?.n).toBe(4);
  });

  test("subscriptions.plan_id references subscription_plans", async () => {
    const rows = await q(
      `SELECT count(*)::int AS n
         FROM pg_constraint c
         JOIN pg_attribute a
           ON a.attrelid = c.conrelid
          AND a.attnum = ANY (c.conkey)
          AND a.attname = 'plan_id'
        WHERE c.contype = 'f'
          AND c.conrelid = 'subscriptions'::regclass
          AND c.confrelid = 'subscription_plans'::regclass`,
    );
    expect(rows[0]?.n).toBe(1);
  });

  test("journal_entries.created_by is nullable", async () => {
    const rows = await q(
      "SELECT is_nullable FROM information_schema.columns WHERE table_name = 'journal_entries' AND column_name = 'created_by'",
    );
    expect(String(rows[0]?.is_nullable)).toBe("YES");
  });

  test("no NOT NULL column is governed by an ON DELETE SET NULL FK", async () => {
    const rows = await q(
      `SELECT tc.table_name, kcu.column_name
         FROM information_schema.table_constraints tc
         JOIN information_schema.referential_constraints rc
           ON rc.constraint_name = tc.constraint_name
         JOIN information_schema.key_column_usage kcu
           ON kcu.constraint_name = tc.constraint_name
        WHERE tc.constraint_type = 'FOREIGN KEY'
          AND rc.delete_rule = 'SET NULL'
          AND EXISTS (
            SELECT 1
              FROM information_schema.columns c
             WHERE c.table_name = tc.table_name
               AND c.column_name = kcu.column_name
               AND c.is_nullable = 'NO'
          )`,
    );
    expect(rows).toEqual([]);
  });
});
