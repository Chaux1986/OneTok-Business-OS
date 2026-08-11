import type { FastifyInstance } from "fastify";
import { container } from "../../../container/index.js";
import { requireUser } from "../../auth/guards/auth.guard.js";
import { requirePermission } from "../../auth/guards/permission.guard.js";


export async function importRoutes(app: FastifyInstance) {
  const handlers: Record<string, { permission: string; handler: (rows: string[][], headers: string[], companyId: string) => Promise<ImportResult> }> = {
    customers: { permission: "customers.create", handler: importCustomers },
    products: { permission: "products.create", handler: importProducts },
    accounts: { permission: "accounts.create", handler: importAccounts },
  };

  for (const [entity, { permission, handler }] of Object.entries(handlers)) {
    app.post(`/${entity}`, { preHandler: [app.authenticate, requirePermission(permission)] }, async (request, reply) => {
      const authUser = requireUser(request);

      const data = await request.file();
      if (!data) {
        return reply.code(400).send({ success: false, error: "No file uploaded" });
      }

      const buffer = await data.toBuffer();
      const content = buffer.toString("utf-8");

      const lines = content.split("\n").filter(Boolean);
      if (lines.length < 2) {
        return reply.code(400).send({ success: false, error: "CSV must have a header row and at least one data row" });
      }

      const headers = parseCSVRow(lines[0]);
      const rows = lines.slice(1).map(parseCSVRow);

      const result = await handler(rows, headers, authUser.companyId);
      return reply.send({ success: true, data: result });
    });
  }
}

interface ImportResult {
  imported: number;
  errors: { row: number; message: string }[];
}

function parseCSVRow(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') { current += '"'; i++; }
      else { inQuotes = !inQuotes; }
    } else if (char === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }
  result.push(current.trim());
  return result;
}

function getValue(headers: string[], row: string[], field: string): string {
  const idx = headers.findIndex((h) => h.toLowerCase().trim() === field.toLowerCase());
  return idx >= 0 ? row[idx] || "" : "";
}


async function importCustomers(rows: string[][], headers: string[], companyId: string): Promise<ImportResult> {
  const svc = container.services.customer;
  const result: ImportResult = { imported: 0, errors: [] };

  for (let i = 0; i < rows.length; i++) {
    try {
      const code = getValue(headers, rows[i], "code");
      const name = getValue(headers, rows[i], "name");
      if (!code || !name) {
        result.errors.push({ row: i + 2, message: "code and name are required" });
        continue;
      }
      await svc.create({
        companyId,
        code,
        name,
        email: getValue(headers, rows[i], "email") || undefined,
        phone: getValue(headers, rows[i], "phone") || undefined,
        address: getValue(headers, rows[i], "address") || undefined,
        taxNumber: getValue(headers, rows[i], "taxNumber") || undefined,
        creditLimit: getValue(headers, rows[i], "creditLimit") || undefined,
        notes: getValue(headers, rows[i], "notes") || undefined,
      });
      result.imported++;
    } catch (err: unknown) {
      result.errors.push({ row: i + 2, message: err instanceof Error ? err.message : String(err) });
    }
  }

  return result;
}


async function importProducts(rows: string[][], headers: string[], companyId: string): Promise<ImportResult> {
  const svc = container.services.product;
  const result: ImportResult = { imported: 0, errors: [] };

  for (let i = 0; i < rows.length; i++) {
    try {
      const sku = getValue(headers, rows[i], "sku");
      const name = getValue(headers, rows[i], "name");
      if (!sku || !name) {
        result.errors.push({ row: i + 2, message: "sku and name are required" });
        continue;
      }
      await svc.create({
        companyId,
        sku,
        name,
        categoryId: getValue(headers, rows[i], "categoryId") || undefined,
        description: getValue(headers, rows[i], "description") || undefined,
        type: (getValue(headers, rows[i], "type") || "inventory") as "service" | "inventory" | "non_inventory",
        unit: getValue(headers, rows[i], "unit") || "each",
        costPrice: getValue(headers, rows[i], "costPrice") || "0",
        sellPrice: getValue(headers, rows[i], "sellPrice") || "0",
        taxRate: getValue(headers, rows[i], "taxRate") || "10",
        minStock: Number(getValue(headers, rows[i], "minStock")) || 0,
        reorderPoint: Number(getValue(headers, rows[i], "reorderPoint")) || 0,
        barcode: getValue(headers, rows[i], "barcode") || undefined,
        trackBatch: Number(getValue(headers, rows[i], "trackBatch")) || 0,
        trackSerial: Number(getValue(headers, rows[i], "trackSerial")) || 0,
      });
      result.imported++;
    } catch (err: unknown) {
      result.errors.push({ row: i + 2, message: err instanceof Error ? err.message : String(err) });
    }
  }

  return result;
}


async function importAccounts(rows: string[][], headers: string[], companyId: string): Promise<ImportResult> {
  const svc = container.services.account;
  const result: ImportResult = { imported: 0, errors: [] };

  for (let i = 0; i < rows.length; i++) {
    try {
      const code = getValue(headers, rows[i], "code");
      const name = getValue(headers, rows[i], "name");
      const type = getValue(headers, rows[i], "type");
      if (!code || !name || !type) {
        result.errors.push({ row: i + 2, message: "code, name, and type are required" });
        continue;
      }
      await svc.create({
        companyId,
        code,
        name,
        type: type as "asset" | "liability" | "equity" | "income" | "expense" | "cogs" | "other_income" | "other_expense",
        subType: getValue(headers, rows[i], "subType") || undefined,
        parentId: getValue(headers, rows[i], "parentId") || undefined,
        description: getValue(headers, rows[i], "description") || undefined,
        currency: getValue(headers, rows[i], "currency") || "PGK",
      });
      result.imported++;
    } catch (err: unknown) {
      result.errors.push({ row: i + 2, message: err instanceof Error ? err.message : String(err) });
    }
  }

  return result;
}
