import { BadRequestError, NotFoundError } from "@onetok/shared";
import type { IrcRepository } from "../repositories/irc.repository.js";
import type { CreateIrcRecordDtoType } from "../dto/irc.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class IrcService {
  constructor(private readonly repo: IrcRepository) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async create(data: CreateIrcRecordDtoType & { companyId: string }) {
    return this.repo.create({
      companyId: data.companyId,
      filingPeriod: data.filingPeriod,
      filingYear: data.filingYear,
      taxType: data.taxType,
      totalTaxable: data.totalTaxable,
      totalTaxPaid: data.totalTaxPaid,
      totalPenalties: data.totalPenalties || null,
      filingDate: data.filingDate || null,
      dueDate: data.dueDate || null,
      notes: data.notes || null,
    });
  }

  async file(id: string, companyId: string, userId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("IRC record not found");
    if (existing.status === "filed") throw new BadRequestError("IRC record is already filed");
    return this.repo.update(id, { status: "filed", filingDate: new Date().toISOString().split("T")[0], submittedBy: userId });
  }

  async getById(id: string, companyId: string) {
    const item = await this.repo.findById(id);
    if (!item || item.companyId !== companyId) throw new NotFoundError("IRC record not found");
    return item;
  }

  async update(id: string, companyId: string, data: Partial<CreateIrcRecordDtoType>) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("IRC record not found");
    if (existing.status === "filed") throw new BadRequestError("Cannot update a filed IRC record");
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["notes"], dropEmpty: ["totalTaxable", "totalTaxPaid", "totalPenalties", "filingDate", "dueDate"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("IRC record not found");
    if (existing.status === "filed") throw new BadRequestError("Cannot delete a filed IRC record");
    return this.repo.delete(id);
  }
}
