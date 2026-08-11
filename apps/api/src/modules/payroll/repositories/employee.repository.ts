import { db, employees, leaveBalances } from "@onetok/db";
import { eq, and, asc, sql } from "drizzle-orm";
import type { PaginationQuery } from "../../common/pagination.js";

export class EmployeeRepository {
  async findById(id: string) {
    const [row] = await db.select().from(employees).where(eq(employees.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string, pagination?: PaginationQuery) {
    const query = db.select().from(employees).where(eq(employees.companyId, companyId));
    if (pagination?.limit) {
      const limit = pagination.limit;
      const offset = ((pagination.page || 1) - 1) * limit;
      return query.limit(limit).offset(offset).orderBy(asc(employees.employeeNumber));
    }
    return query.orderBy(asc(employees.employeeNumber));
  }
  async countByCompanyId(companyId: string) {
    const [result] = await db.select({ count: sql<number>`count(*)` }).from(employees).where(eq(employees.companyId, companyId));
    return Number(result?.count ?? 0);
  }


  async create(data: typeof employees.$inferInsert) {
    const [row] = await db.insert(employees).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof employees.$inferInsert>) {
    const [row] = await db.update(employees).set(data).where(eq(employees.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    await db.delete(employees).where(eq(employees.id, id));
  }
  async countActive(companyId: string) {
    const [result] = await db
      .select({ count: sql<number>`count(*)` })
      .from(employees)
      .where(and(eq(employees.companyId, companyId), eq(employees.isActive, true)));
    return Number(result?.count ?? 0);
  }

  async findLeaveBalances(employeeId: string) {
    return db.select().from(leaveBalances).where(eq(leaveBalances.employeeId, employeeId)).orderBy(leaveBalances.year, leaveBalances.leaveType);
  }

  async upsertLeaveBalance(data: typeof leaveBalances.$inferInsert) {
    const existing = await db.select().from(leaveBalances)
      .where(and(eq(leaveBalances.employeeId, data.employeeId), eq(leaveBalances.year, data.year), eq(leaveBalances.leaveType, data.leaveType)))
      .limit(1);
    if (existing[0]) {
      const [row] = await db.update(leaveBalances).set({ totalEntitlement: data.totalEntitlement, used: data.used }).where(eq(leaveBalances.id, existing[0].id)).returning();
      return row;
    }
    const [row] = await db.insert(leaveBalances).values(data).returning();
    return row;
  }
}
