import {
  db,
  recurringTemplates,
} from "@onetok/db";

import {
  eq,
  and,
  asc,
  lte,
} from "drizzle-orm";

export class RecurringTemplateRepository {
  async findById(id: string) {
    const [row] = await db.select().from(recurringTemplates).where(eq(recurringTemplates.id, id)).limit(1);
    return row ?? null;
  }

  async findByIdInCompany(id: string, companyId: string) {
    const [row] = await db.select().from(recurringTemplates).where(and(eq(recurringTemplates.id, id), eq(recurringTemplates.companyId, companyId))).limit(1);
    return row ?? null;
  }

  async findByCompanyId(companyId: string) {
    return db.select().from(recurringTemplates)
      .where(eq(recurringTemplates.companyId, companyId))
      .orderBy(asc(recurringTemplates.name));
  }

  async findDueTemplates(asOfDate: string) {
    return db.select().from(recurringTemplates)
      .where(
        and(
          eq(recurringTemplates.status, "active"),
          lte(recurringTemplates.nextDate, asOfDate),
        ),
      );
  }

  async create(data: typeof recurringTemplates.$inferInsert) {
    const [row] = await db.insert(recurringTemplates).values(data).returning();
    return row;
  }

  async update(id: string, data: Partial<typeof recurringTemplates.$inferInsert>) {
    const [row] = await db.update(recurringTemplates).set(data).where(eq(recurringTemplates.id, id)).returning();
    return row ?? null;
  }

  async delete(id: string) {
    await db.delete(recurringTemplates).where(eq(recurringTemplates.id, id));
  }
}
