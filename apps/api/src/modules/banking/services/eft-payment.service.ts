import { NotFoundError } from "@onetok/shared";
import type { EftPaymentRepository } from "../repositories/eft-payment.repository.js";
import type { BankAccountRepository } from "../repositories/bank-account.repository.js";
import type { CreateEftPaymentDtoType, UpdateEftPaymentDtoType } from "../dto/eft-payment.dto.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

export class EftPaymentService {
  constructor(
    private readonly repo: EftPaymentRepository,
    private readonly accountRepo: BankAccountRepository,
  ) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const item = await this.repo.findById(id);
    if (!item || item.companyId !== companyId) throw new NotFoundError("EFT payment not found");
    return item;
  }

  async create(data: CreateEftPaymentDtoType & { companyId: string }) {
    const account = await this.accountRepo.findById(data.bankAccountId);
    if (!account || account.companyId !== data.companyId) throw new NotFoundError("Bank account not found");

    return this.repo.create({
      companyId: data.companyId,
      bankAccountId: data.bankAccountId,
      payeeName: data.payeeName,
      payeeBankCode: data.payeeBankCode || null,
      payeeAccountNumber: data.payeeAccountNumber,
      payeeBsb: data.payeeBsb || null,
      amount: data.amount,
      reference: data.reference || null,
      paymentDate: data.paymentDate ? new Date(data.paymentDate) : null,
    });
  }

  async update(id: string, data: UpdateEftPaymentDtoType & { companyId: string }) {
    const item = await this.repo.findById(id);
    if (!item || item.companyId !== data.companyId) throw new NotFoundError("EFT payment not found");
    if (data.bankAccountId !== undefined) {
      const account = await this.accountRepo.findById(data.bankAccountId);
      if (!account || account.companyId !== data.companyId) throw new NotFoundError("Bank account not found");
    }

    const clean = sanitizeUpdate(data, { nullEmpty: ["payeeName", "payeeBankCode", "payeeAccountNumber", "payeeBsb", "reference"], dropEmpty: ["amount", "paymentDate"] });
    const updateData = {
      ...(clean.bankAccountId !== undefined && { bankAccountId: clean.bankAccountId }),
      ...(clean.payeeName !== undefined && { payeeName: clean.payeeName }),
      ...(clean.payeeBankCode !== undefined && { payeeBankCode: clean.payeeBankCode }),
      ...(clean.payeeAccountNumber !== undefined && { payeeAccountNumber: clean.payeeAccountNumber }),
      ...(clean.payeeBsb !== undefined && { payeeBsb: clean.payeeBsb }),
      ...(clean.amount !== undefined && { amount: clean.amount }),
      ...(clean.reference !== undefined && { reference: clean.reference }),
      ...(clean.paymentDate !== undefined && { paymentDate: clean.paymentDate ? new Date(clean.paymentDate as string) : null }),
    };
    return this.repo.update(id, updateData);
  }

  async delete(id: string, companyId: string) {
    const item = await this.repo.findById(id);
    if (!item || item.companyId !== companyId) throw new NotFoundError("EFT payment not found");
    return this.repo.delete(id);
  }

  async generateFile(id: string, companyId: string) {
    const item = await this.repo.findById(id);
    if (!item || item.companyId !== companyId) throw new NotFoundError("EFT payment not found");

    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10).replace(/-/g, "");
    const fileName = `EFT_${item.payeeName.replace(/\s+/g, "_")}_${dateStr}.txt`;

    const content = [
      `File Generated: ${now.toISOString()}`,
      `Payee: ${item.payeeName}`,
      `Bank Code: ${item.payeeBankCode || "N/A"}`,
      `BSB: ${item.payeeBsb || "N/A"}`,
      `Account: ${item.payeeAccountNumber}`,
      `Amount: ${item.amount}`,
      `Reference: ${item.reference || ""}`,
      `---`,
    ].join("\n");

    await this.repo.update(id, {
      status: "file_generated",
      fileGenerated: true,
      fileName,
    });

    return { fileName, content };
  }
}
