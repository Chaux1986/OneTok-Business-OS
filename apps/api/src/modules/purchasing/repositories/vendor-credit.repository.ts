import {
  db,
  vendorCredits,
  vendorCreditLines,
} from "@onetok/db";

import {
  eq,
  and,
  desc,
  sql,
} from "drizzle-orm";

export class VendorCreditRepository {

  async findById(id: string) {
    const [row] = await db.select().from(vendorCredits).where(eq(vendorCredits.id, id)).limit(1);
    return row ?? null;
  }

  async findByCompanyId(companyId: string) {
    return db.select().from(vendorCredits).where(eq(vendorCredits.companyId, companyId)).orderBy(desc(vendorCredits.date));
  }

  async findBySupplierId(supplierId: string, companyId: string) {
    return db.select().from(vendorCredits).where(
      and(eq(vendorCredits.supplierId, supplierId), eq(vendorCredits.companyId, companyId)),
    ).orderBy(desc(vendorCredits.date));
  }

  async create(data: typeof vendorCredits.$inferInsert) {
    const [row] = await db.insert(vendorCredits).values(data).returning();
    return row;
  }

  async update(id: string, data: Partial<typeof vendorCredits.$inferInsert>) {
    const [row] = await db.update(vendorCredits).set(data).where(eq(vendorCredits.id, id)).returning();
    return row ?? null;
  }

  async delete(id: string) {
    await db.delete(vendorCredits).where(eq(vendorCredits.id, id));
  }

  async findLinesByVendorCreditId(vendorCreditId: string) {
    return db.select().from(vendorCreditLines).where(eq(vendorCreditLines.vendorCreditId, vendorCreditId));
  }

  async createLine(data: typeof vendorCreditLines.$inferInsert) {
    const [row] = await db.insert(vendorCreditLines).values(data).returning();
    return row;
  }

  async deleteLinesByVendorCreditId(vendorCreditId: string) {
    await db.delete(vendorCreditLines).where(eq(vendorCreditLines.vendorCreditId, vendorCreditId));
  }

  async getNextNumber(companyId: string) {
    const result = await db.select({ maxNum: sql<string>`COALESCE(MAX(NULLIF(REGEXP_REPLACE(${vendorCredits.number}, '^VC-', '', 'g'), '')::int), 0)` }).from(vendorCredits).where(eq(vendorCredits.companyId, companyId));
    const nextNum = (Number(result[0]?.maxNum ?? 0) + 1).toString().padStart(6, "0");
    return `VC-${nextNum}`;
  }
}
