import { NotFoundError, ConflictError } from "@onetok/shared";
import { db, costCenters } from "@onetok/db";
import { eq, and } from "drizzle-orm";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class CostCenterService {
  async list(companyId: string) {
    return db.select().from(costCenters).where(eq(costCenters.companyId, companyId));
  }

  async getById(id: string, companyId: string) {
    const [center] = await db.select().from(costCenters).where(and(eq(costCenters.id, id), eq(costCenters.companyId, companyId))).limit(1);
    if (!center) throw new NotFoundError("Cost center not found");
    return center;
  }

  async create(data: { companyId: string; code: string; name: string; description?: string }) {
    const existing = await db.select().from(costCenters).where(and(eq(costCenters.companyId, data.companyId), eq(costCenters.code, data.code))).limit(1);
    if (existing.length) throw new ConflictError("Cost center code already exists");
    const [center] = await db.insert(costCenters).values(data).returning();
    return center;
  }

  async update(id: string, companyId: string, data: { name?: string; description?: string; isActive?: boolean }) {
    await this.getById(id, companyId);
    const [center] = await db.update(costCenters).set(sanitizeUpdate(data, { nullEmpty: ["description"], dropEmpty: ["name"] })).where(eq(costCenters.id, id)).returning();
    return center;
  }

  async delete(id: string, companyId: string) {
    await this.getById(id, companyId);
    await db.delete(costCenters).where(eq(costCenters.id, id));
  }
}
