import { NotFoundError, ConflictError } from "@onetok/shared";
import { db, profitCenters } from "@onetok/db";
import { eq, and } from "drizzle-orm";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class ProfitCenterService {
  async list(companyId: string) {
    return db.select().from(profitCenters).where(eq(profitCenters.companyId, companyId));
  }

  async getById(id: string, companyId: string) {
    const [center] = await db.select().from(profitCenters).where(and(eq(profitCenters.id, id), eq(profitCenters.companyId, companyId))).limit(1);
    if (!center) throw new NotFoundError("Profit center not found");
    return center;
  }

  async create(data: { companyId: string; code: string; name: string; description?: string }) {
    const existing = await db.select().from(profitCenters).where(and(eq(profitCenters.companyId, data.companyId), eq(profitCenters.code, data.code))).limit(1);
    if (existing.length) throw new ConflictError("Profit center code already exists");
    const [center] = await db.insert(profitCenters).values(data).returning();
    return center;
  }

  async update(id: string, companyId: string, data: { name?: string; description?: string; isActive?: boolean }) {
    await this.getById(id, companyId);
    const [center] = await db.update(profitCenters).set(sanitizeUpdate(data, { nullEmpty: ["description"], dropEmpty: ["name"] })).where(eq(profitCenters.id, id)).returning();
    return center;
  }

  async delete(id: string, companyId: string) {
    await this.getById(id, companyId);
    await db.delete(profitCenters).where(eq(profitCenters.id, id));
  }
}
