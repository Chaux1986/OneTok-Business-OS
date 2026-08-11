import { NotFoundError, BadRequestError } from "@onetok/shared";
import { db, forecasts, forecastLines, accounts } from "@onetok/db";
import { eq, and, sql } from "drizzle-orm";
import type { AccountRepository } from "../repositories/account.repository.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class ForecastService {
  constructor(private readonly accountRepo: AccountRepository) {}

  async list(companyId: string) {
    return db.select().from(forecasts).where(eq(forecasts.companyId, companyId));
  }

  async getById(id: string, companyId: string) {
    const [forecast] = await db.select().from(forecasts).where(and(eq(forecasts.id, id), eq(forecasts.companyId, companyId))).limit(1);
    if (!forecast) throw new NotFoundError("Forecast not found");
    const lines = await db.select().from(forecastLines).where(eq(forecastLines.forecastId, id));
    return { ...forecast, lines };
  }

  async create(data: {
    companyId: string; name: string; type: string; fiscalYear: string;
    method?: string; description?: string; parameters?: Record<string, unknown>;
    lines?: { accountId: string; month: string; amount: string }[];
  }) {
    const [forecast] = await db.insert(forecasts).values({
      companyId: data.companyId, name: data.name, type: data.type,
      fiscalYear: data.fiscalYear, method: data.method || "linear",
      status: "draft", description: data.description || null,
      parameters: data.parameters || null,
    }).returning();

    if (data.lines?.length) {
      await db.insert(forecastLines).values(data.lines.map((l) => ({
        forecastId: forecast.id, accountId: l.accountId, month: l.month, amount: l.amount,
      })));
    }

    return this.getById(forecast.id, data.companyId);
  }

  async generate(companyId: string, type: string, fiscalYear: string) {
    const historyAccounts = await this.accountRepo.findByTypeAndCompany(type === "revenue" ? "income" : "expense", companyId);
    const lines: { accountId: string; month: string; amount: string }[] = [];

    for (const account of historyAccounts) {
      for (let m = 1; m <= 12; m++) {
        const month = m.toString().padStart(2, "0");
        lines.push({ accountId: account.id, month, amount: "0" });
      }
    }

    const [forecast] = await db.insert(forecasts).values({
      companyId, name: `${fiscalYear} ${type} Forecast`, type,
      fiscalYear, method: "linear", status: "draft",
    }).returning();

    if (lines.length) {
      await db.insert(forecastLines).values(lines.map((l) => ({ ...l, forecastId: forecast.id })));
    }

    return this.getById(forecast.id, companyId);
  }

  async update(id: string, data: { name?: string; status?: string; description?: string; lines?: { accountId: string; month: string; amount: string }[] }, companyId: string) {
    const [forecast] = await db.select().from(forecasts).where(and(eq(forecasts.id, id), eq(forecasts.companyId, companyId))).limit(1);
    if (!forecast) throw new NotFoundError("Forecast not found");
    const updateData = sanitizeUpdate(data, { nullEmpty: ["description"], dropEmpty: ["name", "status"] });
    if (Object.keys(updateData).length) {
      await db.update(forecasts).set(updateData).where(eq(forecasts.id, id));
    }
    if (data.lines) {
      await db.delete(forecastLines).where(eq(forecastLines.forecastId, id));
      await db.insert(forecastLines).values(data.lines.map((l) => ({ ...l, forecastId: id })));
    }
    const lines = await db.select().from(forecastLines).where(eq(forecastLines.forecastId, id));
    return { ...forecast, lines };
  }

  async delete(id: string, companyId: string) {
    const [forecast] = await db.select().from(forecasts).where(and(eq(forecasts.id, id), eq(forecasts.companyId, companyId))).limit(1);
    if (!forecast) throw new NotFoundError("Forecast not found");
    await db.delete(forecastLines).where(eq(forecastLines.forecastId, id));
    await db.delete(forecasts).where(eq(forecasts.id, id));
  }
}
