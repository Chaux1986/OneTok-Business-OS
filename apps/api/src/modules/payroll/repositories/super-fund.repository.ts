import { db, superFunds, employeeSuperFunds } from "@onetok/db";
import { eq, and } from "drizzle-orm";

export class SuperFundRepository {
  async findByCompanyId(companyId: string) {
    return db
      .select()
      .from(superFunds)
      .where(and(eq(superFunds.companyId, companyId), eq(superFunds.isActive, true)))
      .orderBy(superFunds.name);
  }

  async findById(id: string) {
    return db.select().from(superFunds).where(eq(superFunds.id, id)).then((r) => r[0] ?? null);
  }

  async create(data: typeof superFunds.$inferInsert) {
    return db.insert(superFunds).values(data).returning().then((r) => r[0]);
  }

  async update(id: string, data: Partial<typeof superFunds.$inferInsert>) {
    return db.update(superFunds).set(data).where(eq(superFunds.id, id)).returning().then((r) => r[0]);
  }

  async delete(id: string) {
    return db.delete(superFunds).where(eq(superFunds.id, id));
  }
}

export class EmployeeSuperFundRepository {
  async findByEmployeeId(employeeId: string) {
    return db
      .select()
      .from(employeeSuperFunds)
      .where(and(eq(employeeSuperFunds.employeeId, employeeId), eq(employeeSuperFunds.isActive, true)));
  }

  async findBySuperFundId(superFundId: string) {
    return db
      .select()
      .from(employeeSuperFunds)
      .where(eq(employeeSuperFunds.superFundId, superFundId));
  }

  async findById(id: string) {
    return db.select().from(employeeSuperFunds).where(eq(employeeSuperFunds.id, id)).then((r) => r[0] ?? null);
  }

  async upsert(data: typeof employeeSuperFunds.$inferInsert) {
    const existing = await db
      .select()
      .from(employeeSuperFunds)
      .where(
        and(
          eq(employeeSuperFunds.employeeId, data.employeeId),
          eq(employeeSuperFunds.superFundId, data.superFundId),
        ),
      )
      .then((r) => r[0] ?? null);
    if (existing) {
      return db
        .update(employeeSuperFunds)
        .set(data)
        .where(eq(employeeSuperFunds.id, existing.id))
        .returning()
        .then((r) => r[0]);
    }
    return db.insert(employeeSuperFunds).values(data).returning().then((r) => r[0]);
  }

  async delete(id: string) {
    return db.delete(employeeSuperFunds).where(eq(employeeSuperFunds.id, id));
  }
}
