import {
  db,
  customerGroups,
} from "@onetok/db";

import {
  eq,
  asc,
} from "drizzle-orm";

export class CustomerGroupRepository {

  async findById(id: string) {
    const [row] = await db.select().from(customerGroups).where(eq(customerGroups.id, id)).limit(1);
    return row ?? null;
  }

  async findByCompanyId(companyId: string) {
    return db.select().from(customerGroups).where(eq(customerGroups.companyId, companyId)).orderBy(asc(customerGroups.name));
  }

  async create(data: typeof customerGroups.$inferInsert) {
    const [row] = await db.insert(customerGroups).values(data).returning();
    return row;
  }

  async update(id: string, data: Partial<typeof customerGroups.$inferInsert>) {
    const [row] = await db.update(customerGroups).set(data).where(eq(customerGroups.id, id)).returning();
    return row ?? null;
  }

  async delete(id: string) {
    await db.delete(customerGroups).where(eq(customerGroups.id, id));
  }
}
