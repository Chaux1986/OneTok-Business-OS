import {
  db,
  customers,
} from "@onetok/db";

import {
  eq,
  and,
  asc,
  sql,
} from "drizzle-orm";

import type {
  PaginationQuery,
} from "../../common/pagination.js";


export class CustomerRepository {


  async findById(id: string) {
    const [row] = await db.select().from(customers).where(eq(customers.id, id)).limit(1);
    return row ?? null;
  }


  async findByIdInCompany(id: string, companyId: string) {
    const [row] = await db.select().from(customers).where(and(eq(customers.id, id), eq(customers.companyId, companyId))).limit(1);
    return row ?? null;
  }


  async findByCompanyId(companyId: string, pagination?: PaginationQuery) {
    const query = db.select().from(customers).where(eq(customers.companyId, companyId));
    if (pagination?.limit) {
      const limit = pagination.limit;
      const offset = ((pagination.page || 1) - 1) * limit;
      return query.limit(limit).offset(offset).orderBy(asc(customers.code));
    }
    return query.orderBy(asc(customers.code));
  }


  async countByCompanyId(companyId: string) {
    const [result] = await db.select({ count: sql<number>`count(*)` }).from(customers).where(eq(customers.companyId, companyId));
    return Number(result?.count ?? 0);
  }


  async findByCodeAndCompany(code: string, companyId: string) {
    const [row] = await db.select().from(customers).where(and(eq(customers.code, code), eq(customers.companyId, companyId))).limit(1);
    return row ?? null;
  }


  async create(data: typeof customers.$inferInsert) {
    const [row] = await db.insert(customers).values(data).returning();
    return row;
  }


  async update(id: string, data: Partial<typeof customers.$inferInsert>) {
    const [row] = await db.update(customers).set(data).where(eq(customers.id, id)).returning();
    return row ?? null;
  }


  async delete(id: string) {
    await db.delete(customers).where(eq(customers.id, id));
  }


}
