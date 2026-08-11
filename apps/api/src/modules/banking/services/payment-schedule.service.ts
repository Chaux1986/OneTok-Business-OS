import { NotFoundError } from "@onetok/shared";
import { addDecimal } from "../../accounting/money.js";
import type { PaymentScheduleRepository } from "../repositories/payment-schedule.repository.js";
import type { BankAccountRepository } from "../repositories/bank-account.repository.js";
import type { CreatePaymentScheduleDtoType, UpdatePaymentScheduleDtoType } from "../dto/payment-schedule.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class PaymentScheduleService {
  constructor(
    private readonly repo: PaymentScheduleRepository,
    private readonly accountRepo: BankAccountRepository,
  ) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const schedule = await this.repo.findById(id);
    if (!schedule || schedule.companyId !== companyId) throw new NotFoundError("Payment schedule not found");
    return schedule;
  }

  async create(data: CreatePaymentScheduleDtoType & { companyId: string }) {
    if (data.bankAccountId) {
      const account = await this.accountRepo.findById(data.bankAccountId);
      if (!account || account.companyId !== data.companyId) throw new NotFoundError("Bank account not found");
    }
    return this.repo.create({
      companyId: data.companyId,
      payeeType: data.payeeType,
      payeeId: data.payeeId || null,
      payeeName: data.payeeName,
      bankAccountId: data.bankAccountId || null,
      amount: data.amount,
      reference: data.reference || null,
      frequency: data.frequency,
      nextDate: data.nextDate,
      endDate: data.endDate || null,
      notes: data.notes || null,
      status: "active",
      totalPaid: "0",
    });
  }

  async update(id: string, data: UpdatePaymentScheduleDtoType, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Payment schedule not found");
    if (data.bankAccountId) {
      const account = await this.accountRepo.findById(data.bankAccountId);
      if (!account || account.companyId !== companyId) throw new NotFoundError("Bank account not found");
    }
    return this.repo.update(id, sanitizeUpdate(data, { nullEmpty: ["reference", "notes", "endDate"], dropEmpty: ["amount", "nextDate"] }));
  }

  async delete(id: string, companyId: string) {
    const existing = await this.repo.findById(id);
    if (!existing || existing.companyId !== companyId) throw new NotFoundError("Payment schedule not found");
    await this.repo.delete(id);
  }

  async markPaid(id: string, companyId: string) {
    const schedule = await this.repo.findById(id);
    if (!schedule || schedule.companyId !== companyId) throw new NotFoundError("Payment schedule not found");

    const totalPaid = addDecimal(schedule.totalPaid || "0", schedule.amount);
    const nextDate = this.calculateNextDate(schedule.nextDate, schedule.frequency);

    return this.repo.update(id, {
      totalPaid,
      lastPaidDate: new Date(),
      nextDate,
    });
  }

  private calculateNextDate(currentDate: string, frequency: string): string {
    const date = new Date(currentDate);
    switch (frequency) {
      case "weekly": date.setDate(date.getDate() + 7); break;
      case "fortnightly": date.setDate(date.getDate() + 14); break;
      case "monthly": date.setMonth(date.getMonth() + 1); break;
      case "quarterly": date.setMonth(date.getMonth() + 3); break;
      case "yearly": date.setFullYear(date.getFullYear() + 1); break;
    }
    return date.toISOString().split("T")[0];
  }
}
