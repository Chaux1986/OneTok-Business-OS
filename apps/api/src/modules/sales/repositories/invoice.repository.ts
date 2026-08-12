import {
  db,
  invoices,
  invoiceLines,
} from "@onetok/db";

import {
  eq,
  and,
  ne,
  asc,
  desc,
  sql,
} from "drizzle-orm";

import type {
  PaginationQuery,
} from "../../common/pagination.js";


type Tx =
  Parameters<
    Parameters<typeof db.transaction>[0]
  >[0];


export class InvoiceRepository {


  async withTransaction<T>(
    fn: (tx: Tx) => Promise<T>,
  ): Promise<T> {

    return db.transaction(fn);

  }


  async findById(id: string, tx?: Tx) {
    const client = tx ?? db;
    const [row] = await client.select().from(invoices).where(eq(invoices.id, id)).limit(1);
    return row ?? null;
  }

  async findByIdInCompany(id: string, companyId: string) {
    const [row] = await db.select().from(invoices).where(and(eq(invoices.id, id), eq(invoices.companyId, companyId))).limit(1);
    return row ?? null;
  }


  async findLinesByInvoiceId(invoiceId: string) {
    return db.select().from(invoiceLines).where(eq(invoiceLines.invoiceId, invoiceId));
  }


  async findByCompanyId(companyId: string, pagination?: PaginationQuery) {
    const conditions = [eq(invoices.companyId, companyId)];
    if (pagination?.status) conditions.push(eq(invoices.status, pagination.status));
    const query = db.select().from(invoices).where(and(...conditions));
    if (pagination?.limit) {
      const limit = pagination.limit;
      const offset = ((pagination.page || 1) - 1) * limit;
      return query.limit(limit).offset(offset).orderBy(desc(invoices.date));
    }
    return query.orderBy(desc(invoices.date));
  }


  async findOutstandingByCompanyId(companyId: string) {
    return db.select().from(invoices).where(
      and(
        eq(invoices.companyId, companyId),
        eq(invoices.status, "posted"),
        sql`${invoices.amountPaid}::numeric < ${invoices.total}::numeric`,
      ),
    ).orderBy(asc(invoices.dueDate));
  }

  async findByCustomerId(customerId: string, companyId: string) {
    return db.select().from(invoices).where(and(eq(invoices.customerId, customerId), eq(invoices.companyId, companyId))).orderBy(desc(invoices.date));
  }

  async countByCompanyId(companyId: string, options?: { status?: string }) {
    const conditions = [eq(invoices.companyId, companyId)];
    if (options?.status) conditions.push(eq(invoices.status, options.status));
    const [result] = await db.select({ count: sql<number>`count(*)` }).from(invoices).where(and(...conditions));
    return Number(result?.count ?? 0);
  }


  async create(data: typeof invoices.$inferInsert) {
    const [row] = await db.insert(invoices).values(data).returning();
    return row;
  }


  async update(id: string, data: Partial<typeof invoices.$inferInsert>, tx?: Tx) {
    const client = tx ?? db;
    const [row] = await client.update(invoices).set(data).where(eq(invoices.id, id)).returning();
    return row ?? null;
  }

  async updateStatusIf(id: string, fromStatus: string, toStatus: string, tx?: Tx) {
    const client = tx ?? db;
    const [row] = await client.update(invoices)
      .set({ status: toStatus })
      .where(and(eq(invoices.id, id), eq(invoices.status, fromStatus)))
      .returning();
    return row ?? null;
  }

  async markVoided(id: string, data: { voidedBy: string; voidReason: string | null }, tx?: Tx) {
    const client = tx ?? db;
    const [row] = await client.update(invoices)
      .set({
        status: "voided",
        voidedAt: new Date(),
        voidedBy: data.voidedBy,
        voidReason: data.voidReason,
      })
      .where(and(eq(invoices.id, id), ne(invoices.status, "voided")))
      .returning();
    return row ?? null;
  }

  async applyPayment(id: string, companyId: string, amount: string, tx?: Tx) {
    const client = tx ?? db;
    const [row] = await client.update(invoices)
      .set({
        amountPaid: sql`${invoices.amountPaid}::numeric + ${amount}::numeric`,
        status: sql`CASE WHEN ${invoices.amountPaid}::numeric + ${amount}::numeric >= ${invoices.total}::numeric THEN 'paid' ELSE ${invoices.status} END`,
      })
      .where(and(eq(invoices.id, id), eq(invoices.companyId, companyId)))
      .returning();
    return row ?? null;
  }

  async reversePayment(id: string, companyId: string, amount: string, tx?: Tx) {
    const client = tx ?? db;
    const [row] = await client.update(invoices)
      .set({
        amountPaid: sql`GREATEST(${invoices.amountPaid}::numeric - ${amount}::numeric, 0)`,
        status: sql`CASE WHEN ${invoices.amountPaid}::numeric - ${amount}::numeric <= 0 THEN 'posted' WHEN ${invoices.amountPaid}::numeric - ${amount}::numeric >= ${invoices.total}::numeric THEN 'paid' ELSE 'posted' END`,
      })
      .where(and(eq(invoices.id, id), eq(invoices.companyId, companyId)))
      .returning();
    return row ?? null;
  }


  async createLines(lines: typeof invoiceLines.$inferInsert[]) {
    return db.insert(invoiceLines).values(lines).returning();
  }


  async getNextNumber(companyId: string) {
    const result = await db.select({ maxNum: sql<string>`COALESCE(MAX(NULLIF(REGEXP_REPLACE(${invoices.number}, '^INV-', '', 'g'), '')::int), 0)` }).from(invoices).where(eq(invoices.companyId, companyId));
    const nextNum = (Number(result[0]?.maxNum ?? 0) + 1).toString().padStart(6, "0");
    return `INV-${nextNum}`;
  }


}
