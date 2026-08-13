import { db, suppliers } from "@onetok/db";
import { eq, and, asc, sql } from "drizzle-orm";
import type { PaginationQuery } from "../../common/pagination.js";


export class SupplierRepository {
  async findById(id: string) {
    const [row] = await db.select().from(suppliers).where(eq(suppliers.id, id)).limit(1);
    return row ?? null;
  }

  async findByIdInCompany(id: string, companyId: string) {
    const [row] = await db.select().from(suppliers).where(and(eq(suppliers.id, id), eq(suppliers.companyId, companyId))).limit(1);
    return row ?? null;
  }

  async findByCompanyId(companyId: string, pagination?: PaginationQuery) {
    const query = db.select().from(suppliers).where(eq(suppliers.companyId, companyId));
    if (pagination?.limit) {
      const limit = pagination.limit;
      const offset = ((pagination.page || 1) - 1) * limit;
      return query.limit(limit).offset(offset).orderBy(asc(suppliers.code));
    }
    return query.orderBy(asc(suppliers.code));
  }

  async countByCompanyId(companyId: string) {
    const [result] = await db.select({ count: sql<number>`count(*)` }).from(suppliers).where(eq(suppliers.companyId, companyId));
    return Number(result?.count ?? 0);
  }

  async findByCodeAndCompany(code: string, companyId: string) {
    const [row] = await db.select().from(suppliers).where(and(eq(suppliers.code, code), eq(suppliers.companyId, companyId))).limit(1);
    return row ?? null;
  }

  async create(data: typeof suppliers.$inferInsert) {
    const [row] = await db.insert(suppliers).values(data).returning();
    return row;
  }

  async update(id: string, data: Partial<typeof suppliers.$inferInsert>) {
    const [row] = await db.update(suppliers).set(data).where(eq(suppliers.id, id)).returning();
    return row ?? null;
  }

  async delete(id: string) {
    await db.delete(suppliers).where(eq(suppliers.id, id));
  }
}
