import { NotFoundError } from "@onetok/shared";
import { db, consolidationMappings, accountBalances, accounts } from "@onetok/db";
import { eq, and } from "drizzle-orm";

export class ConsolidationService {
  async getMappings(parentCompanyId: string) {
    return db.select().from(consolidationMappings).where(eq(consolidationMappings.parentCompanyId, parentCompanyId));
  }

  async createMapping(data: {
    parentCompanyId: string; subsidiaryCompanyId: string;
    parentAccountId: string; subsidiaryAccountId: string;
    ownershipPercentage?: string; isIntercompany?: boolean;
  }) {
    const [mapping] = await db.insert(consolidationMappings).values({
      parentCompanyId: data.parentCompanyId, subsidiaryCompanyId: data.subsidiaryCompanyId,
      parentAccountId: data.parentAccountId, subsidiaryAccountId: data.subsidiaryAccountId,
      ownershipPercentage: data.ownershipPercentage || "100",
      isIntercompany: data.isIntercompany ?? false,
    }).returning();
    return mapping;
  }

  async deleteMapping(id: string, companyId: string) {
    const [mapping] = await db.select().from(consolidationMappings).where(and(eq(consolidationMappings.id, id), eq(consolidationMappings.parentCompanyId, companyId))).limit(1);
    if (!mapping) throw new NotFoundError("Consolidation mapping not found");
    await db.delete(consolidationMappings).where(eq(consolidationMappings.id, id));
  }

  async consolidate(parentCompanyId: string, periodId: string, reportingCurrency = "PGK") {
    const mappings = await this.getMappings(parentCompanyId);
    if (!mappings.length) throw new NotFoundError("No consolidation mappings found");

    const uniqueSubsidiaries = [...new Set(mappings.map((m) => m.subsidiaryCompanyId))];
    const consolidated: { accountId: string; code: string; name: string; amount: number; ownership: number }[] = [];

    for (const subId of uniqueSubsidiaries) {
      const subMappings = mappings.filter((m) => m.subsidiaryCompanyId === subId);
      const ownership = Number(subMappings[0].ownershipPercentage) / 100;
      const subBalances = await db.select({
        accountId: accountBalances.accountId,
        code: accounts.code,
        name: accounts.name,
        closingDebit: accountBalances.closingDebit,
        closingCredit: accountBalances.closingCredit,
      }).from(accountBalances)
        .innerJoin(accounts, eq(accountBalances.accountId, accounts.id))
        .where(and(eq(accountBalances.companyId, subId), eq(accountBalances.periodId, periodId)));

      for (const sb of subBalances) {
        const parentMapping = subMappings.find((m) => m.subsidiaryAccountId === sb.accountId);
        const parentAccountId = parentMapping?.parentAccountId ?? sb.accountId;
        const amount = (Number(sb.closingDebit) - Number(sb.closingCredit)) * ownership;
        const existing = consolidated.find((c) => c.accountId === parentAccountId);
        if (existing) {
          existing.amount += amount;
        } else {
          consolidated.push({ accountId: parentAccountId, code: sb.code, name: sb.name, amount, ownership });
        }
      }
    }

    const parentBalances = await db.select({
      accountId: accountBalances.accountId,
      code: accounts.code,
      name: accounts.name,
      closingDebit: accountBalances.closingDebit,
      closingCredit: accountBalances.closingCredit,
    }).from(accountBalances)
      .innerJoin(accounts, eq(accountBalances.accountId, accounts.id))
      .where(and(eq(accountBalances.companyId, parentCompanyId), eq(accountBalances.periodId, periodId)));

    for (const pb of parentBalances) {
      const existing = consolidated.find((c) => c.accountId === pb.accountId);
      const amount = Number(pb.closingDebit) - Number(pb.closingCredit);
      if (existing) {
        existing.amount += amount;
      } else {
        consolidated.push({ accountId: pb.accountId, code: pb.code, name: pb.name, amount, ownership: 1 });
      }
    }

    const intercompanyMappings = mappings.filter((m) => m.isIntercompany);
    for (const im of intercompanyMappings) {
      const parentEntry = consolidated.find((c) => c.accountId === im.parentAccountId);
      const subEntry = consolidated.find((c) => c.accountId === im.subsidiaryAccountId);
      if (parentEntry && subEntry) {
        const elimination = Math.min(Math.abs(parentEntry.amount), Math.abs(subEntry.amount));
        parentEntry.amount -= elimination * (parentEntry.amount >= 0 ? 1 : -1);
      }
    }

    let totalAssets = 0, totalLiabilities = 0, totalEquity = 0;
    for (const c of consolidated) {
      if (c.amount > 0) totalAssets += c.amount;
      else if (c.amount < 0) totalLiabilities += Math.abs(c.amount);
    }
    totalEquity = totalAssets - totalLiabilities;

    return { consolidated, totalAssets, totalLiabilities, totalEquity, subsidiaryCount: uniqueSubsidiaries.length };
  }
}
