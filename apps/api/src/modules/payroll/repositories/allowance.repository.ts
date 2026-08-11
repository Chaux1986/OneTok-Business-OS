import { db, allowances, employees } from "@onetok/db";
import { eq, and, sql } from "drizzle-orm";

export class AllowanceRepository {
  async findByEmployeeId(employeeId: string, companyId: string) {
    return db
      .select()
      .from(allowances)
      .innerJoin(employees, eq(allowances.employeeId, employees.id))
      .where(
        and(
          eq(allowances.employeeId, employeeId),
          eq(employees.companyId, companyId),
          eq(allowances.isActive, true),
        ),
      )
      .orderBy(allowances.name);
  }

  async findByCompanyId(companyId: string) {
    return db
      .select()
      .from(allowances)
      .innerJoin(employees, eq(allowances.employeeId, employees.id))
      .where(
        and(
          eq(employees.companyId, companyId),
          eq(allowances.isActive, true),
        ),
      )
      .orderBy(allowances.name);
  }

  async findById(id: string) {
    return db
      .select()
      .from(allowances)
      .where(eq(allowances.id, id))
      .then((r) => r[0] ?? null);
  }

  async findByIdInCompany(id: string, companyId: string) {
    return db
      .select()
      .from(allowances)
      .innerJoin(employees, eq(allowances.employeeId, employees.id))
      .where(
        and(
          eq(allowances.id, id),
          eq(employees.companyId, companyId),
        ),
      )
      .then((r) => r[0] ?? null);
  }

  async create(data: typeof allowances.$inferInsert) {
    return db
      .insert(allowances)
      .values(data)
      .returning()
      .then((r) => r[0]);
  }

  async update(id: string, data: Partial<typeof allowances.$inferInsert>) {
    return db
      .update(allowances)
      .set(data)
      .where(eq(allowances.id, id))
      .returning()
      .then((r) => r[0]);
  }

  async delete(id: string) {
    return db
      .delete(allowances)
      .where(eq(allowances.id, id));
  }
}
