import { db, contacts, leads, activities } from "@onetok/db";
import { eq, and, desc } from "drizzle-orm";

export class ContactRepository {
  async findById(id: string) {
    const [row] = await db.select().from(contacts).where(eq(contacts.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(contacts).where(eq(contacts.companyId, companyId)).orderBy(desc(contacts.createdAt));
  }
  async create(data: typeof contacts.$inferInsert) {
    const [row] = await db.insert(contacts).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof contacts.$inferInsert>) {
    const [row] = await db.update(contacts).set(data).where(eq(contacts.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    await db.delete(contacts).where(eq(contacts.id, id));
  }
}

export class LeadRepository {
  async findById(id: string) {
    const [row] = await db.select().from(leads).where(eq(leads.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(leads).where(eq(leads.companyId, companyId)).orderBy(desc(leads.createdAt));
  }
  async create(data: typeof leads.$inferInsert) {
    const [row] = await db.insert(leads).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof leads.$inferInsert>) {
    const [row] = await db.update(leads).set(data).where(eq(leads.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    await db.delete(leads).where(eq(leads.id, id));
  }
}

export class ActivityRepository {
  async findById(id: string) {
    const [row] = await db.select().from(activities).where(eq(activities.id, id)).limit(1);
    return row ?? null;
  }
  async findByCompanyId(companyId: string) {
    return db.select().from(activities).where(eq(activities.companyId, companyId)).orderBy(desc(activities.createdAt));
  }

  async findByContactId(contactId: string, companyId: string) {
    return db.select().from(activities)
      .where(and(eq(activities.contactId, contactId), eq(activities.companyId, companyId)))
      .orderBy(desc(activities.createdAt));
  }
  async create(data: typeof activities.$inferInsert) {
    const [row] = await db.insert(activities).values(data).returning();
    return row;
  }
  async update(id: string, data: Partial<typeof activities.$inferInsert>) {
    const [row] = await db.update(activities).set(data).where(eq(activities.id, id)).returning();
    return row ?? null;
  }
  async delete(id: string) {
    await db.delete(activities).where(eq(activities.id, id));
  }
}
