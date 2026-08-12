import { db, bills, billLines } from "@onetok/db";
import { eq, and, ne, asc, desc, sql } from "drizzle-orm";


type Tx =
  Parameters<
    Parameters<typeof db.transaction>[0]
  >[0];


export class BillRepository {
  async withTransaction<T>(
    fn: (tx: Tx) => Promise<T>,
  ): Promise<T> {

    return db.transaction(fn);

  }

  async findById(id: string, tx?: Tx) {
    const client = tx ?? db;
    const [row] = await client.select().from(bills).where(eq(bills.id, id)).limit(1);
    return row ?? null;
  }

  async findLinesByBillId(billId: string) {
    return db.select().from(billLines).where(eq(billLines.billId, billId));
  }

  async findByCompanyId(companyId: string, options?: { status?: string }) {
    const conditions = [eq(bills.companyId, companyId)];
    if (options?.status) conditions.push(eq(bills.status, options.status));
    return db.select().from(bills).where(and(...conditions)).orderBy(desc(bills.date));
  }

  async findOutstandingByCompanyId(companyId: string) {
    return db.select().from(bills).where(
      and(
        eq(bills.companyId, companyId),
        eq(bills.status, "posted"),
        sql`${bills.amountPaid}::numeric < ${bills.total}::numeric`,
      ),
    ).orderBy(asc(bills.dueDate));
  }

  async findBySupplierId(supplierId: string, companyId: string) {
    return db.select().from(bills).where(and(eq(bills.supplierId, supplierId), eq(bills.companyId, companyId))).orderBy(desc(bills.date));
  }

  async create(data: typeof bills.$inferInsert) {
    const [row] = await db.insert(bills).values(data).returning();
    return row;
  }

  async update(id: string, data: Partial<typeof bills.$inferInsert>, tx?: Tx) {
    const client = tx ?? db;
    const [row] = await client.update(bills).set(data).where(eq(bills.id, id)).returning();
    return row ?? null;
  }

  async findByIdInCompany(id: string, companyId: string) {
    const [row] = await db.select().from(bills).where(and(eq(bills.id, id), eq(bills.companyId, companyId))).limit(1);
    return row ?? null;
  }

  async updateStatusIf(id: string, fromStatus: string, toStatus: string, tx?: Tx) {
    const client = tx ?? db;
    const [row] = await client.update(bills)
      .set({ status: toStatus })
      .where(and(eq(bills.id, id), eq(bills.status, fromStatus)))
      .returning();
    return row ?? null;
  }

  async markVoided(id: string, data: { voidedBy: string; voidReason: string | null }, tx?: Tx) {
    const client = tx ?? db;
    const [row] = await client.update(bills)
      .set({
        status: "voided",
        voidedAt: new Date(),
        voidedBy: data.voidedBy,
        voidReason: data.voidReason,
      })
      .where(and(eq(bills.id, id), ne(bills.status, "voided")))
      .returning();
    return row ?? null;
  }

  async applyPayment(id: string, companyId: string, amount: string, tx?: Tx) {
    const client = tx ?? db;
    const [row] = await client.update(bills)
      .set({
        amountPaid: sql`${bills.amountPaid}::numeric + ${amount}::numeric`,
        status: sql`CASE WHEN ${bills.amountPaid}::numeric + ${amount}::numeric >= ${bills.total}::numeric THEN 'paid' ELSE ${bills.status} END`,
      })
      .where(and(eq(bills.id, id), eq(bills.companyId, companyId)))
      .returning();
    return row ?? null;
  }

  async reversePayment(id: string, companyId: string, amount: string, tx?: Tx) {
    const client = tx ?? db;
    const [row] = await client.update(bills)
      .set({
        amountPaid: sql`GREATEST(${bills.amountPaid}::numeric - ${amount}::numeric, 0)`,
        status: sql`CASE WHEN ${bills.amountPaid}::numeric - ${amount}::numeric <= 0 THEN 'posted' WHEN ${bills.amountPaid}::numeric - ${amount}::numeric >= ${bills.total}::numeric THEN 'paid' ELSE 'posted' END`,
      })
      .where(and(eq(bills.id, id), eq(bills.companyId, companyId)))
      .returning();
    return row ?? null;
  }

  async createLines(lines: typeof billLines.$inferInsert[]) {
    return db.insert(billLines).values(lines).returning();
  }

  async getNextNumber(companyId: string) {
    const result = await db.select({ maxNum: sql<string>`COALESCE(MAX(NULLIF(REGEXP_REPLACE(${bills.number}, '^BILL-', '', 'g'), '')::int), 0)` }).from(bills).where(eq(bills.companyId, companyId));
    const nextNum = (Number(result[0]?.maxNum ?? 0) + 1).toString().padStart(6, "0");
    return `BILL-${nextNum}`;
  }
}
