import { db, employeeLoans, employees } from "@onetok/db";
import { eq, and, sql } from "drizzle-orm";

export class LoanRepository {
  async findByEmployeeId(employeeId: string, companyId: string) {
    return db
      .select()
      .from(employeeLoans)
      .innerJoin(employees, eq(employeeLoans.employeeId, employees.id))
      .where(
        and(
          eq(employeeLoans.employeeId, employeeId),
          eq(employees.companyId, companyId),
        ),
      )
      .orderBy(sql`${employeeLoans.createdAt} desc`);
  }

  async findByCompanyId(companyId: string) {
    return db
      .select()
      .from(employeeLoans)
      .innerJoin(employees, eq(employeeLoans.employeeId, employees.id))
      .where(eq(employees.companyId, companyId))
      .orderBy(sql`${employeeLoans.createdAt} desc`);
  }

  async findById(id: string) {
    return db
      .select()
      .from(employeeLoans)
      .where(eq(employeeLoans.id, id))
      .then((r) => r[0] ?? null);
  }

  async findByIdInCompany(id: string, companyId: string) {
    return db
      .select()
      .from(employeeLoans)
      .innerJoin(employees, eq(employeeLoans.employeeId, employees.id))
      .where(
        and(
          eq(employeeLoans.id, id),
          eq(employees.companyId, companyId),
        ),
      )
      .then((r) => r[0] ?? null);
  }

  async create(data: typeof employeeLoans.$inferInsert) {
    return db
      .insert(employeeLoans)
      .values(data)
      .returning()
      .then((r) => r[0]);
  }

  async update(id: string, data: Partial<typeof employeeLoans.$inferInsert>) {
    return db
      .update(employeeLoans)
      .set(data)
      .where(eq(employeeLoans.id, id))
      .returning()
      .then((r) => r[0]);
  }

  async delete(id: string) {
    return db
      .delete(employeeLoans)
      .where(eq(employeeLoans.id, id));
  }
}
