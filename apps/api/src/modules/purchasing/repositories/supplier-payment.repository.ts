import { db, supplierPayments } from "@onetok/db";
import { eq, and, desc, sql } from "drizzle-orm";


type Tx =
  Parameters<
    Parameters<typeof db.transaction>[0]
  >[0];


export class SupplierPaymentRepository {
  async withTransaction<T>(
    fn: (tx: Tx) => Promise<T>,
  ): Promise<T> {
    return db.transaction(fn);
  }

  async findById(id: string) {
    const [row] = await db.select().from(supplierPayments).where(eq(supplierPayments.id, id)).limit(1);
    return row ?? null;
  }

  async findByCompanyId(companyId: string) {
    return db.select().from(supplierPayments).where(eq(supplierPayments.companyId, companyId)).orderBy(desc(supplierPayments.date));
  }

  async findBySupplierId(supplierId: string, companyId: string) {
    return db.select().from(supplierPayments)
      .where(and(eq(supplierPayments.supplierId, supplierId), eq(supplierPayments.companyId, companyId)))
      .orderBy(desc(supplierPayments.date));
  }

  async create(data: typeof supplierPayments.$inferInsert, tx?: Tx) {
    const client = tx ?? db;
    const [row] = await client.insert(supplierPayments).values(data).returning();
    return row;
  }

  async update(id: string, data: Partial<typeof supplierPayments.$inferInsert>, tx?: Tx) {
    const client = tx ?? db;
    const [row] = await client.update(supplierPayments).set(data).where(eq(supplierPayments.id, id)).returning();
    return row ?? null;
  }

  async getNextNumber(companyId: string) {
    const result = await db.select({ maxNum: sql<string>`COALESCE(MAX(NULLIF(REGEXP_REPLACE(${supplierPayments.number}, '^SHP-', '', 'g'), '')::int), 0)` }).from(supplierPayments).where(eq(supplierPayments.companyId, companyId));
    const nextNum = (Number(result[0]?.maxNum ?? 0) + 1).toString().padStart(6, "0");
    return `SHP-${nextNum}`;
  }
}
