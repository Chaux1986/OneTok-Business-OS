import { db, leaveRequests, employees } from "@onetok/db";
import { eq, and, desc } from "drizzle-orm";

export class LeaveRequestRepository {
  async findById(id: string) {
    const [row] = await db.select().from(leaveRequests).where(eq(leaveRequests.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(leaveRequests).where(eq(leaveRequests.companyId, companyId)).orderBy(desc(leaveRequests.createdAt));
  }
  async findByEmployeeId(employeeId: string, companyId: string) {
    return db.select().from(leaveRequests).where(and(eq(leaveRequests.employeeId, employeeId), eq(leaveRequests.companyId, companyId))).orderBy(desc(leaveRequests.createdAt));
  }
  async create(data: typeof leaveRequests.$inferInsert) {
    const [row] = await db.insert(leaveRequests).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof leaveRequests.$inferInsert>) {
    const [row] = await db.update(leaveRequests).set(data).where(eq(leaveRequests.id, id)).returning();
    return row ?? null;
  }
}
