import { db, salaryAdvances, employees } from "@onetok/db";
import { eq, and, sql } from "drizzle-orm";

export class AdvanceRepository {
  async findByEmployeeId(employeeId: string, companyId: string) {
    return db
      .select()
      .from(salaryAdvances)
      .innerJoin(employees, eq(salaryAdvances.employeeId, employees.id))
      .where(
        and(
          eq(salaryAdvances.employeeId, employeeId),
          eq(employees.companyId, companyId),
        ),
      )
      .orderBy(sql`${salaryAdvances.createdAt} desc`);
  }

  async findByCompanyId(companyId: string) {
    return db
      .select()
      .from(salaryAdvances)
      .innerJoin(employees, eq(salaryAdvances.employeeId, employees.id))
      .where(eq(employees.companyId, companyId))
      .orderBy(sql`${salaryAdvances.createdAt} desc`);
  }

  async findById(id: string) {
    return db
      .select()
      .from(salaryAdvances)
      .where(eq(salaryAdvances.id, id))
      .then((r) => r[0] ?? null);
  }

  async findByIdInCompany(id: string, companyId: string) {
    return db
      .select()
      .from(salaryAdvances)
      .innerJoin(employees, eq(salaryAdvances.employeeId, employees.id))
      .where(
        and(
          eq(salaryAdvances.id, id),
          eq(employees.companyId, companyId),
        ),
      )
      .then((r) => r[0] ?? null);
  }

  async create(data: typeof salaryAdvances.$inferInsert) {
    return db
      .insert(salaryAdvances)
      .values(data)
      .returning()
      .then((r) => r[0]);
  }

  async update(id: string, data: Partial<typeof salaryAdvances.$inferInsert>) {
    return db
      .update(salaryAdvances)
      .set(data)
      .where(eq(salaryAdvances.id, id))
      .returning()
      .then((r) => r[0]);
  }

  async delete(id: string) {
    return db
      .delete(salaryAdvances)
      .where(eq(salaryAdvances.id, id));
  }
}
