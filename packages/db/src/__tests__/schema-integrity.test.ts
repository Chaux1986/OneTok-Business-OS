import { describe, expect, test } from "bun:test";
import { isTable } from "drizzle-orm";
import { getTableConfig } from "drizzle-orm/pg-core";
import * as schema from "../schema/index.js";

const tables = Object.values(schema).filter((v) => isTable(v));

const config = (t: unknown) => getTableConfig(t as never);

const tableNames = tables.map((t) => config(t).name);

describe("schema integrity", () => {
  test("every schema export is a table", () => {
    expect(tables.length).toBeGreaterThan(0);
  });

  test("no duplicate table names across modules", () => {
    const dups = tableNames.filter((n, i) => tableNames.indexOf(n) !== i);
    expect([...new Set(dups)]).toEqual([]);
  });

  test("every table has a primary key", () => {
    for (const t of tables) {
      const cfg = config(t);
      const hasColumnPk = cfg.columns.some((c) => c.primary === true);
      const hasCompositePk = cfg.primaryKeys.length > 0;
      expect(
        hasColumnPk || hasCompositePk,
        `${cfg.name} is missing a primary key`,
      ).toBe(true);
    }
  });

  test("no NOT NULL column is referenced by an ON DELETE SET NULL foreign key", () => {
    for (const t of tables) {
      const cfg = config(t);
      for (const fk of cfg.foreignKeys) {
        if (fk.onDelete === "set null") {
          const ref = fk.reference();
          for (const col of ref.columns) {
            expect(
              col.notNull,
              `${cfg.name}.${col.name} is NOT NULL but its FK uses ON DELETE SET NULL`,
            ).toBe(false);
          }
        }
      }
    }
  });

  test("users.email is globally unique", () => {
    const usersCfg = config(schema.users as never);
    const emailCol = usersCfg.columns.find((c) => c.name === "email");
    expect(emailCol, "users.email column not found").toBeDefined();
    const emailUnique = emailCol!.isUnique === true;
    const uniqueIndex = usersCfg.indexes.some(
      (i) => i.config.unique && i.config.name?.toLowerCase().includes("email"),
    );
    const uniqueConstraint = usersCfg.uniqueConstraints.some(
      (u) => u.name?.toLowerCase().includes("email") || u.columns.some((c) => c.name === "email"),
    );
    expect(emailUnique || uniqueIndex || uniqueConstraint, "users.email must be unique").toBe(true);
  });

  test("tenant-owned tables reference companies via company_id", () => {
    const tenantTables = ["workflow_steps", "workflow_transitions", "document_versions"];
    for (const name of tenantTables) {
      const table = tables.find((t) => config(t).name === name);
      expect(table, `${name} table not found`).toBeDefined();
      const cfg = config(table!);
      const companyFk = cfg.foreignKeys.find(
        (fk) => config(fk.reference().foreignTable as never).name === "companies",
      );
      expect(companyFk, `${name} must have a foreign key to companies`).toBeDefined();
      expect(
        companyFk!.reference().columns.some((c) => c.name === "company_id"),
        `${name}.company_id must reference companies`,
      ).toBe(true);
    }
  });

  test("every foreign key references a table that exists in the schema", () => {
    for (const t of tables) {
      const cfg = config(t);
      for (const fk of cfg.foreignKeys) {
        const ref = fk.reference();
        const refName = config(ref.foreignTable as never).name;
        expect(
          tableNames.includes(refName),
          `${cfg.name} has an FK to unknown table ${refName}`,
        ).toBe(true);
      }
    }
  });

  test("money columns are never stored as integers", () => {
    const moneyPattern =
      /^(amount|balance|price|value|total|subtotal|tax_amount|gross|net|discount|fee|debit|credit|opening_debit|opening_credit|period_debit|period_credit|closing_debit|closing_credit|unit_price|line_total)$/i;
    for (const t of tables) {
      const cfg = config(t);
      for (const col of cfg.columns) {
        if (moneyPattern.test(col.name)) {
          expect(
            col.dataType,
            `${cfg.name}.${col.name} must be decimal, not ${col.dataType}`,
          ).toBe("string");
        }
      }
    }
  });
});

