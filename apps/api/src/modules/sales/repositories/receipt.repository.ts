import {
  db,
  receipts,
} from "@onetok/db";

import {
  eq,
  and,
  desc,
  sql,
} from "drizzle-orm";


type Tx =
  Parameters<
    Parameters<typeof db.transaction>[0]
  >[0];


export class ReceiptRepository {


  async withTransaction<T>(
    fn: (tx: Tx) => Promise<T>,
  ): Promise<T> {

    return db.transaction(fn);

  }


  async findById(id: string) {
    const [row] = await db.select().from(receipts).where(eq(receipts.id, id)).limit(1);
    return row ?? null;
  }


  async findByCompanyId(companyId: string) {
    return db.select().from(receipts).where(eq(receipts.companyId, companyId)).orderBy(desc(receipts.date));
  }


  async findByCustomerId(customerId: string, companyId: string) {
    return db.select().from(receipts).where(and(eq(receipts.customerId, customerId), eq(receipts.companyId, companyId))).orderBy(desc(receipts.date));
  }


  async findByInvoiceId(invoiceId: string) {
    return db.select().from(receipts).where(eq(receipts.invoiceId, invoiceId));
  }


  async create(data: typeof receipts.$inferInsert, tx?: Tx) {
    const client = tx ?? db;
    const [row] = await client.insert(receipts).values(data).returning();
    return row;
  }


  async update(id: string, data: Partial<typeof receipts.$inferInsert>, tx?: Tx) {
    const client = tx ?? db;
    const [row] = await client.update(receipts).set(data).where(eq(receipts.id, id)).returning();
    return row ?? null;
  }


  async getNextNumber(companyId: string) {
    const result = await db.select({ maxNum: sql<string>`COALESCE(MAX(NULLIF(REGEXP_REPLACE(${receipts.number}, '^RCP-', '', 'g'), '')::int), 0)` }).from(receipts).where(eq(receipts.companyId, companyId));
    const nextNum = (Number(result[0]?.maxNum ?? 0) + 1).toString().padStart(6, "0");
    return `RCP-${nextNum}`;
  }


}
