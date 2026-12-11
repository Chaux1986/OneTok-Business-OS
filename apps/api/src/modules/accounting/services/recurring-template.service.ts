import { JournalEntryRepository } from "../repositories/journal-entry.repository.js";
import { RecurringTemplateRepository } from "../repositories/recurring-template.repository.js";
import { AccountingPeriodRepository } from "../repositories/accounting-period.repository.js";
import { sanitizeUpdate } from "../../common/sanitize.js";

function addMonths(date: Date, n: number): Date {
  const d = new Date(date);
  d.setMonth(d.getMonth() + n);
  return d;
}

function addYears(date: Date, n: number): Date {
  const d = new Date(date);
  d.setFullYear(d.getFullYear() + n);
  return d;
}

function toDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function computeNextDate(template: { frequency: string; interval: number; dayOfMonth?: number | null; dayOfWeek?: number | null; month?: number | null; startDate: string; nextDate: string }): string {
  const current = new Date(template.nextDate);

  let next: Date;
  switch (template.frequency) {
    case "daily":
      next = new Date(current);
      next.setDate(next.getDate() + template.interval);
      break;
    case "weekly":
      next = new Date(current);
      next.setDate(next.getDate() + 7 * template.interval);
      break;
    case "monthly":
      next = addMonths(current, template.interval);
      if (template.dayOfMonth) {
        next.setDate(template.dayOfMonth);
      }
      break;
    case "quarterly":
      next = addMonths(current, 3 * template.interval);
      break;
    case "yearly":
      next = addYears(current, template.interval);
      if (template.month) {
        next.setMonth(template.month - 1);
      }
      if (template.dayOfMonth) {
        next.setDate(template.dayOfMonth);
      }
      break;
    default:
      next = addMonths(current, 1);
  }

  return toDateString(next);
}

export class RecurringTemplateService {
  constructor(
    private readonly repo: RecurringTemplateRepository,
    private readonly journalRepo: JournalEntryRepository,
    private readonly periodRepo?: AccountingPeriodRepository,
  ) {}

  async list(companyId: string) {
    return this.repo.findByCompanyId(companyId);
  }

  async getById(id: string, companyId: string) {
    const template = await this.repo.findByIdInCompany(id, companyId);
    if (!template) return null;
    return template;
  }

  async create(data: {
    name: string;
    description?: string;
    type?: string;
    frequency: string;
    interval?: number;
    dayOfMonth?: number;
    dayOfWeek?: number;
    month?: number;
    startDate: string;
    endDate?: string;
    reference?: string;
    lines: { accountId: string; description?: string; debit: string; credit: string }[];
    companyId: string;
  }) {
    const template = await this.repo.create({
      name: data.name,
      description: data.description || null,
      type: data.type || "general",
      frequency: data.frequency,
      interval: data.interval ?? 1,
      dayOfMonth: data.dayOfMonth || null,
      dayOfWeek: data.dayOfWeek || null,
      month: data.month || null,
      startDate: data.startDate,
      endDate: data.endDate || null,
      nextDate: data.startDate,
      reference: data.reference || null,
      lines: data.lines as any,
      companyId: data.companyId,
    });

    return template;
  }

  async update(id: string, data: {
    name?: string;
    description?: string;
    type?: string;
    frequency?: string;
    interval?: number;
    dayOfMonth?: number;
    dayOfWeek?: number;
    month?: number;
    startDate?: string;
    endDate?: string;
    nextDate?: string;
    status?: string;
    reference?: string;
    lines?: { accountId: string; description?: string; debit: string; credit: string }[];
    companyId: string;
  }) {
    const template = await this.repo.findByIdInCompany(id, data.companyId);
    if (!template) return null;

    const clean = sanitizeUpdate(data, { nullEmpty: ["description", "reference"], dropEmpty: ["startDate", "endDate", "nextDate"] });
    const updated = await this.repo.update(id, {
      name: clean.name,
      description: clean.description,
      type: clean.type,
      frequency: clean.frequency,
      interval: clean.interval,
      dayOfMonth: clean.dayOfMonth,
      dayOfWeek: clean.dayOfWeek,
      month: clean.month,
      startDate: clean.startDate,
      endDate: clean.endDate,
      nextDate: clean.nextDate,
      status: clean.status,
      reference: clean.reference,
      lines: clean.lines as any,
    });

    return updated;
  }

  async delete(id: string, companyId: string) {
    const template = await this.repo.findByIdInCompany(id, companyId);
    if (!template) return false;
    await this.repo.delete(id);
    return true;
  }

  async processDue(asOfDate: string) {
    const due = await this.repo.findDueTemplates(asOfDate);
    const created: Array<{ templateId: string; journalEntryId: string; name: string }> = [];

    for (const template of due) {
      const lines = template.lines as { accountId: string; description?: string; debit: string; credit: string }[];

      if (!lines || lines.length < 2) continue;

      const periodId = this.periodRepo
        ? (await this.periodRepo.findOpenPeriodForDate(template.companyId, asOfDate))?.id ?? null
        : null;

      const number = await this.journalRepo.getNextNumber(template.companyId, "recurring");

      const entry = await this.journalRepo.create({
        companyId: template.companyId,
        periodId,
        number,
        date: asOfDate,
        type: "recurring",
        status: "draft",
        description: `Recurring: ${template.name}`,
        reference: template.reference || null,
        createdBy: template.companyId,
        isRecurring: true,
        recurringRule: {
          templateId: template.id,
          frequency: template.frequency,
          interval: template.interval,
        } as any,
      });

      await this.journalRepo.createLines(
        lines.map((line) => ({
          journalEntryId: entry.id,
          accountId: line.accountId,
          debit: line.debit,
          credit: line.credit,
          description: line.description || null,
        })),
      );

      const nextDate = computeNextDate(template);

      const updates: any = {
        lastDate: asOfDate,
        nextDate,
      };

      if (template.endDate && nextDate > template.endDate) {
        updates.status = "completed";
      }

      await this.repo.update(template.id, updates);

      created.push({ templateId: template.id, journalEntryId: entry.id, name: template.name });
    }

    return created;
  }
}
