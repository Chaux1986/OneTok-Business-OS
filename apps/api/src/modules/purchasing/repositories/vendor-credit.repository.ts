import {
  db,
  vendorCredits,
  vendorCreditLines,
} from "@onetok/db";

import {
  eq,
  and,
  ne,
  desc,
  sql,
} from "drizzle-orm";


type Tx =
  Parameters<
    Parameters<typeof db.transaction>[0]
  >[0];


export class VendorCreditRepository {

  async withTransaction<T>(
    fn: (tx: Tx) => Promise<T>,
  ): Promise<T> {
    return db.transaction(fn);
  }

  async findById(id: string, tx?: Tx) {
    const client = tx ?? db;
    const [row] = await client.select().from(vendorCredits).where(eq(vendorCredits.id, id)).limit(1);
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

  async create(data: typeof vendorCredits.$inferInsert, tx?: Tx) {
    const client = tx ?? db;
    const [row] = await client.insert(vendorCredits).values(data).returning();
    return row;
  }

  async update(id: string, data: Partial<typeof vendorCredits.$inferInsert>, tx?: Tx) {
    const client = tx ?? db;
    const [row] = await client.update(vendorCredits).set(data).where(eq(vendorCredits.id, id)).returning();
    return row ?? null;
  }

  async updateStatusIf(id: string, fromStatus: string, toStatus: string, tx?: Tx) {
    const client = tx ?? db;
    const [row] = await client.update(vendorCredits)
      .set({ status: toStatus })
      .where(and(eq(vendorCredits.id, id), eq(vendorCredits.status, fromStatus)))
      .returning();
    return row ?? null;
  }

  async markVoided(id: string, data: { voidedBy: string; voidReason: string | null }, tx?: Tx) {
    const client = tx ?? db;
    const [row] = await client.update(vendorCredits)
      .set({
        status: "voided",
        voidedAt: new Date(),
        voidedBy: data.voidedBy,
        voidReason: data.voidReason,
      })
      .where(and(eq(vendorCredits.id, id), ne(vendorCredits.status, "voided")))
      .returning();
    return row ?? null;
  }

  async delete(id: string) {
    await db.delete(vendorCredits).where(eq(vendorCredits.id, id));
  }

  async findLinesByVendorCreditId(vendorCreditId: string, tx?: Tx) {
    const client = tx ?? db;
    return client.select().from(vendorCreditLines).where(eq(vendorCreditLines.vendorCreditId, vendorCreditId));
  }

  async createLine(data: typeof vendorCreditLines.$inferInsert, tx?: Tx) {
    const client = tx ?? db;
    const [row] = await client.insert(vendorCreditLines).values(data).returning();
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
