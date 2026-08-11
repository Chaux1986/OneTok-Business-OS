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


export class ReceiptRepository {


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


  async create(data: typeof receipts.$inferInsert) {
    const [row] = await db.insert(receipts).values(data).returning();
    return row;
  }


  async getNextNumber(companyId: string) {
    const result = await db.select({ maxNum: sql<string>`COALESCE(MAX(NULLIF(REGEXP_REPLACE(${receipts.number}, '^RCP-', '', 'g'), '')::int), 0)` }).from(receipts).where(eq(receipts.companyId, companyId));
    const nextNum = (Number(result[0]?.maxNum ?? 0) + 1).toString().padStart(6, "0");
    return `RCP-${nextNum}`;
  }


}
