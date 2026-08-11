import {
  db,
  quotes,
  quoteLines,
} from "@onetok/db";

import {
  eq,
  and,
  desc,
  sql,
} from "drizzle-orm";


export class QuoteRepository {

  async findByCustomerId(customerId: string, companyId: string) {
    return db.select().from(quotes).where(and(eq(quotes.customerId, customerId), eq(quotes.companyId, companyId))).orderBy(desc(quotes.date));
  }

  async findById(id: string) {
    const [row] = await db.select().from(quotes).where(eq(quotes.id, id)).limit(1);
    return row ?? null;
  }

  async findLinesByQuoteId(quoteId: string) {
    return db.select().from(quoteLines).where(eq(quoteLines.quoteId, quoteId));
  }

  async createLines(quoteId: string, lines: Array<Omit<typeof quoteLines.$inferInsert, "quoteId">>) {
    if (lines.length === 0) return [];
    const rows = await db.insert(quoteLines).values(lines.map((l) => ({ ...l, quoteId }))).returning();
    return rows;
  }

  async findByCompanyId(companyId: string, options?: { status?: string }) {
    const conditions = [eq(quotes.companyId, companyId)];
    if (options?.status) conditions.push(eq(quotes.status, options.status));
    return db.select().from(quotes).where(and(...conditions)).orderBy(desc(quotes.date));
  }

  async create(data: typeof quotes.$inferInsert) {
    const [row] = await db.insert(quotes).values(data).returning();
    return row;
  }

  async update(id: string, data: Partial<typeof quotes.$inferInsert>) {
    const [row] = await db.update(quotes).set(data).where(eq(quotes.id, id)).returning();
    return row ?? null;
  }

  async updateStatusIf(id: string, fromStatus: string, toStatus: string) {
    const [row] = await db.update(quotes)
      .set({ status: toStatus })
      .where(and(eq(quotes.id, id), eq(quotes.status, fromStatus)))
      .returning();
    return row ?? null;
  }

  async getNextNumber(companyId: string) {
    const result = await db.select({ maxNum: sql<string>`COALESCE(MAX(NULLIF(REGEXP_REPLACE(${quotes.number}, '^QUO-', '', 'g'), '')::int), 0)` }).from(quotes).where(eq(quotes.companyId, companyId));
    const nextNum = (Number(result[0]?.maxNum ?? 0) + 1).toString().padStart(6, "0");
    return `QUO-${nextNum}`;
  }


}
