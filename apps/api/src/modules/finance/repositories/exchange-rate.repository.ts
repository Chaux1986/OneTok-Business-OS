import { db, exchangeRates } from "@onetok/db";
import { eq, and } from "drizzle-orm";

export class ExchangeRateRepository {
  async findByCompanyAndPair(companyId: string, fromCurrency: string, toCurrency: string) {
    const [row] = await db.select().from(exchangeRates)
      .where(and(eq(exchangeRates.companyId, companyId), eq(exchangeRates.fromCurrency, fromCurrency), eq(exchangeRates.toCurrency, toCurrency))).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(exchangeRates).where(eq(exchangeRates.companyId, companyId));
  }
  async create(data: typeof exchangeRates.$inferInsert) {
    const [row] = await db.insert(exchangeRates).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof exchangeRates.$inferInsert>) {
    const [row] = await db.update(exchangeRates).set(data).where(eq(exchangeRates.id, id)).returning();
    return row ?? null;
  }
  async upsert(data: { companyId: string; fromCurrency: string; toCurrency: string; rate: string }) {
    const [row] = await db
      .insert(exchangeRates)
      .values({ ...data, isActive: true })
      .onConflictDoUpdate({
        target: [exchangeRates.companyId, exchangeRates.fromCurrency, exchangeRates.toCurrency],
        set: { rate: data.rate, updatedAt: new Date() },
      })
      .returning();
    return row ?? null;
  }
}
