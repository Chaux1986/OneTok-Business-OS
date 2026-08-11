import { db, overtime, employees } from "@onetok/db";
import { eq, and, sql } from "drizzle-orm";

export class OvertimeRepository {
  async findByEmployeeId(employeeId: string, companyId: string) {
    return db
      .select()
      .from(overtime)
      .innerJoin(employees, eq(overtime.employeeId, employees.id))
      .where(
        and(
          eq(overtime.employeeId, employeeId),
          eq(employees.companyId, companyId),
        ),
      )
      .orderBy(sql`${overtime.date} desc`);
  }

  async findByCompanyId(companyId: string) {
    return db
      .select()
      .from(overtime)
      .innerJoin(employees, eq(overtime.employeeId, employees.id))
      .where(eq(employees.companyId, companyId))
      .orderBy(sql`${overtime.date} desc`);
  }

  async findById(id: string) {
    return db
      .select()
      .from(overtime)
      .where(eq(overtime.id, id))
      .then((r) => r[0] ?? null);
  }

  async findByIdInCompany(id: string, companyId: string) {
    return db
      .select()
      .from(overtime)
      .innerJoin(employees, eq(overtime.employeeId, employees.id))
      .where(
        and(
          eq(overtime.id, id),
          eq(employees.companyId, companyId),
        ),
      )
      .then((r) => r[0] ?? null);
  }

  async create(data: typeof overtime.$inferInsert) {
    return db
      .insert(overtime)
      .values(data)
      .returning()
      .then((r) => r[0]);
  }

  async update(id: string, data: Partial<typeof overtime.$inferInsert>) {
    return db
      .update(overtime)
      .set(data)
      .where(eq(overtime.id, id))
      .returning()
      .then((r) => r[0]);
  }

  async delete(id: string) {
    return db
      .delete(overtime)
      .where(eq(overtime.id, id));
  }

  async findByEmployeeAndPeriod(employeeId: string, startDate: string, endDate: string) {
    return db
      .select()
      .from(overtime)
      .where(
        and(
          eq(overtime.employeeId, employeeId),
          sql`${overtime.date} >= ${startDate}`,
          sql`${overtime.date} <= ${endDate}`,
          eq(overtime.status, "approved"),
        ),
      );
  }
}
