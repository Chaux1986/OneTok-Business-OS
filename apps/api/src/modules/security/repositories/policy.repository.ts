import { db, securityPolicies } from "@onetok/db";
import { eq, desc } from "drizzle-orm";

export class SecurityPolicyRepository {
  async findById(id: string) {
    const [row] = await db.select().from(securityPolicies).where(eq(securityPolicies.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(securityPolicies).where(eq(securityPolicies.companyId, companyId)).orderBy(desc(securityPolicies.createdAt));
  }
  async create(data: typeof securityPolicies.$inferInsert) {
    const [row] = await db.insert(securityPolicies).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof securityPolicies.$inferInsert>) {
    const [row] = await db.update(securityPolicies).set(data).where(eq(securityPolicies.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    const [row] = await db.delete(securityPolicies).where(eq(securityPolicies.id, id)).returning();
    return row ?? null;
  }
}
