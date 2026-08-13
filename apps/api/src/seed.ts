import { db, companies, users, branches, permissions, roles, rolePermissions, userRoles, accountingPeriods } from "@onetok/db";
import { eq, and, inArray } from "drizzle-orm";
import { randomBytes } from "node:crypto";
import { PasswordService } from "./modules/auth/services/password.service.js";

const passwordService = new PasswordService();

const SEED_ADMIN_PASSWORD =
  process.env.SEED_ADMIN_PASSWORD ||
  randomBytes(16).toString("base64url");

const allPermissions = [
  "accounts.create", "accounts.update", "accounts.delete",
  "customers.create", "customers.update", "customers.delete",
  "sales_orders.create", "sales_orders.confirm", "sales_orders.cancel",
  "quotes.create", "quotes.accept", "quotes.void",
  "invoices.create", "invoices.post", "invoices.void",
  "bank_accounts.create", "bank_accounts.update", "bank_accounts.delete", "bank_accounts.reconcile",
  "bank_transactions.create", "bank_transactions.void",
  "tax_returns.create", "tax_returns.calculate", "tax_returns.file",
  "exchange_rates.create",
  "fixed_assets.create", "fixed_assets.update", "fixed_assets.depreciate",
  "suppliers.create", "suppliers.update", "suppliers.delete",
  "purchase_orders.create", "purchase_orders.confirm", "purchase_orders.cancel",
  "bills.create", "bills.post", "bills.void",
  "vendor_credits.create", "vendor_credits.update", "vendor_credits.delete", "vendor_credits.post", "vendor_credits.void",
  "projects.create", "projects.update", "projects.add_task", "projects.update_task", "projects.add_expense",
  "contacts.create", "contacts.update", "contacts.delete",
  "leads.create", "leads.update",
  "activities.create", "activities.update",
  "work_orders.create", "work_orders.start", "work_orders.complete",
  "users.update", "users.assign_role", "users.remove_role", "users.invite",
  "product_categories.create", "product_categories.update", "product_categories.delete",
  "products.create", "products.update", "products.adjust_stock",
  "pay_runs.create", "pay_runs.approve", "pay_runs.process", "pay_runs.void",
  "leave_requests.create", "leave_requests.approve", "leave_requests.reject",
  "roles.create", "roles.update", "roles.delete", "roles.assign_permission", "roles.remove_permission",
  "permissions.create", "permissions.delete",
  "company.update",
  "branches.create", "branches.update", "branches.delete",
  "employees.create", "employees.update", "employees.terminate", "employees.delete",
  "receipts.create", "receipts.void",
  "stock_levels.create",
  "bank_transfers.create", "bank_transfers.delete",
  "supplier_payments.create", "supplier_payments.void",
  "recurring_templates.view", "recurring_templates.create", "recurring_templates.update", "recurring_templates.delete", "recurring_templates.process",
  "sales_targets.create", "sales_targets.update", "sales_targets.delete",
  "promotions.create", "promotions.update", "promotions.delete",
  "discounts.create", "discounts.update", "discounts.delete",
  "customer_pricing.create", "customer_pricing.update", "customer_pricing.delete",
  "sales_performance.create", "sales_performance.update", "sales_performance.delete",
  "purchase_requests.create", "purchase_requests.approve", "purchase_requests.reject", "purchase_requests.delete",
  "rfqs.create", "rfqs.send", "rfqs.award", "rfqs.respond", "rfqs.delete",
  "goods_received_notes.create", "goods_received_notes.complete", "goods_received_notes.delete",
  "supplier_evaluations.create", "supplier_evaluations.delete",
  "overtime.create", "overtime.approve", "overtime.delete",
  "allowances.create", "allowances.update", "allowances.delete",
  "deductions.create", "deductions.update", "deductions.delete", "deductions.manage_types",
  "loans.create", "loans.update", "loans.delete",
  "advances.create", "advances.approve", "advances.delete",
  "payroll_journal.post", "payroll_journal.view",
  "swt_brackets.manage",
  "super_funds.manage",
  "irc_tax.create", "irc_tax.file", "irc_tax.delete",
  "wht.create", "wht.delete",
  "annual_returns.create", "annual_returns.file", "annual_returns.delete",
  "payroll_exports.create",
  "attendance.create", "attendance.update", "attendance.delete",
  "performance_reviews.create", "performance_reviews.update", "performance_reviews.delete",
  "recruitment.create", "recruitment.update", "recruitment.delete",
  "training.create", "training.update", "training.delete", "training.enroll",
  "contracts.create", "contracts.update", "contracts.delete",
  "assets_assigned.create", "assets_assigned.update", "assets_assigned.delete",
  "asset_categories.create", "asset_categories.update", "asset_categories.delete",
  "asset_transfers.create", "asset_transfers.delete",
  "asset_disposals.create", "asset_disposals.delete",
  "asset_maintenance.create", "asset_maintenance.delete",
  "asset_valuations.create", "asset_valuations.delete",
  "milestones.create", "milestones.update", "milestones.delete",
  "assignments.create", "assignments.delete",
  "budgets.create", "budgets.update", "budgets.delete",
  "risks.create", "risks.delete",
  "timesheets.create", "timesheets.update", "timesheets.delete",
  "crm_accounts.create", "crm_accounts.update", "crm_accounts.delete",
  "deals.create", "deals.update", "deals.delete",
  "interactions.create", "interactions.delete",
  "segments.create", "segments.update", "segments.delete",
  "campaigns.create", "campaigns.update", "campaigns.delete",
  "document_folders.create", "document_folders.update", "document_folders.delete",
  "document_tags.create", "document_tags.update", "document_tags.delete",
  "documents.create", "documents.update", "documents.delete",
  "document_versions.create", "document_versions.delete",
  "document_shares.create", "document_shares.delete",
  "workflows.create", "workflows.update", "workflows.delete", "workflows.execute",
  "workflow_steps.create", "workflow_steps.update", "workflow_steps.delete",
  "workflow_transitions.create", "workflow_transitions.delete",
  "workflow_triggers.create", "workflow_triggers.update", "workflow_triggers.delete",
  "workflow_approvals.create", "workflow_approvals.delete", "workflow_approvals.approve",
  "emails.create", "emails.delete",
  "sms_messages.create", "sms_messages.delete",
  "announcements.create", "announcements.update", "announcements.delete",
  "chat_messages.create", "chat_messages.delete",
  "feedback.create", "feedback.update", "feedback.delete",
  "security_policies.create", "security_policies.update", "security_policies.delete",
  "access_requests.create", "access_requests.update", "access_requests.delete",
  "security_events.create", "security_events.delete",
  "login_sessions.create", "login_sessions.delete",
  "security_incidents.create", "security_incidents.update", "security_incidents.delete",
  "integration_providers.create", "integration_providers.update", "integration_providers.delete",
  "integrations.create", "integrations.update", "integrations.delete",
  "integration_logs.create", "integration_logs.delete",
  "webhook_endpoints.create", "webhook_endpoints.update", "webhook_endpoints.delete",
  "integration_credentials.create", "integration_credentials.delete",
  "subscription_plans.create", "subscription_plans.update", "subscription_plans.delete",
  "subscriptions.create", "subscriptions.update", "subscriptions.delete",
  "billing_invoices.create", "billing_invoices.delete",
  "billing.renewals.process",
  "payments.create", "payments.delete",
  "usage_records.create", "usage_records.delete",
  "scheduled_tasks.create", "scheduled_tasks.update", "scheduled_tasks.delete",
  "maintenance_logs.create", "maintenance_logs.update", "maintenance_logs.delete",
  "system_settings.create", "system_settings.update", "system_settings.delete",
  "backup_jobs.create", "backup_jobs.update", "backup_jobs.delete",
  "user_activity_logs.create", "user_activity_logs.delete",
  "reports.create", "reports.update", "reports.delete",
  "dashboards.create", "dashboards.update", "dashboards.delete",
  "queries.create", "queries.update", "queries.delete",
  "data_sources.create", "data_sources.update", "data_sources.delete",
  "insights.create", "insights.delete",
  "activities.delete",
  "api_keys.create",
  "api_keys.delete",
  "api_keys.update",
  "asset_disposals.update",
  "asset_maintenance.update",
  "asset_transfers.update",
  "asset_valuations.update",
  "assignments.update",
  "bank_rules.create",
  "bank_rules.delete",
  "bank_rules.update",
  "bank_statements.create",
  "bank_statements.delete",
  "bank_statements.update",
  "billing_invoices.update",
  "cashbook.create",
  "cashbook.delete",
  "cashbook.update",
  "chat_messages.update",
  "collections.create",
  "collections.delete",
  "collections.update",
  "consolidation.create",
  "consolidation.delete",
  "cost_centers.create",
  "cost_centers.delete",
  "cost_centers.update",
  "credit_notes.create", "credit_notes.post", "credit_notes.delete", "credit_notes.update", "credit_notes.void",
  "customer_groups.create",
  "customer_groups.delete",
  "customer_groups.update",
  "debit_notes.create", "debit_notes.post", "debit_notes.delete", "debit_notes.update", "debit_notes.void",
  "delivery_notes.create",
  "delivery_notes.delete",
  "delivery_notes.update",
  "document_shares.update",
  "document_versions.update",
  "eft_payments.create",
  "eft_payments.delete",
  "eft_payments.generate",
  "eft_payments.update",
  "emails.update",
  "forecasts.create",
  "forecasts.delete",
  "forecasts.update",
  "insights.update",
  "integration_credentials.update",
  "integration_logs.update",
  "interactions.update",
  "journal_entries.create",
  "journal_entries.post",
  "journal_entries.void",
  "reconciliation.view",
  "leads.delete",
  "login_sessions.update",
  "payment_schedules.create",
  "payment_schedules.delete",
  "payment_schedules.update",
  "payments.update",
  "petty_cash.create",
  "petty_cash.delete",
  "petty_cash.update",
  "pipelines.create",
  "products.delete",
  "profit_centers.create",
  "profit_centers.delete",
  "profit_centers.update",
  "projects.delete",
  "risks.update",
  "security_events.update",
  "settings.update",
  "sms_messages.update",
  "timesheets.approve",
  "usage_records.update",
  "user_activity_logs.update",
  "reconciliations.delete",
  "warehouses.create",
  "warehouses.delete",
  "warehouses.update",
  "workflow_approvals.update",
  "workflow_transitions.update",
];

async function seed() {
  const passwordHash = await passwordService.hash(SEED_ADMIN_PASSWORD);

  const [existingCompany] = await db
    .select()
    .from(companies)
    .where(eq(companies.email, "admin@onetok.com"))
    .limit(1);

  const company = existingCompany ?? (
    await db.insert(companies).values({
      name: "OneTok Business OS",
      legalName: "OneTok Business OS Ltd",
      email: "admin@onetok.com",
      country: "Papua New Guinea",
      isActive: true,
    }).returning()
  )[0];

  const [existingBranch] = await db
    .select()
    .from(branches)
    .where(and(eq(branches.companyId, company.id), eq(branches.code, "HQ")))
    .limit(1);

  const branch = existingBranch ?? (
    await db.insert(branches).values({
      companyId: company.id,
      name: "Head Office",
      code: "HQ",
      isHeadOffice: true,
      isActive: true,
    }).returning()
  )[0];

  const [existingPeriod] = await db
    .select()
    .from(accountingPeriods)
    .where(eq(accountingPeriods.companyId, company.id))
    .limit(1);

  if (!existingPeriod) {
    const startDate = `${new Date().getFullYear()}-01-01`;
    const endDate = `${new Date().getFullYear()}-12-31`;
    await db.insert(accountingPeriods).values({
      companyId: company.id,
      name: `Period ${new Date().getFullYear()}`,
      startDate,
      endDate,
      isFiscalYear: true,
      status: "open",
    });
  }

  const [existingUser] = await db
    .select()
    .from(users)
    .where(eq(users.email, "admin@onetok.com"))
    .limit(1);

  const user = existingUser ?? (
    await db.insert(users).values({
      companyId: company.id,
      branchId: branch.id,
      email: "admin@onetok.com",
      passwordHash,
      firstName: "Admin",
      lastName: "User",
      isActive: true,
    }).returning()
  )[0];

  await db.insert(permissions).values(
    allPermissions.map((name) => ({ name }))
  ).onConflictDoNothing({ target: permissions.name });

  const permissionRecords = await db
    .select({ id: permissions.id, name: permissions.name })
    .from(permissions)
    .where(inArray(permissions.name, allPermissions));

  const [existingRole] = await db
    .select()
    .from(roles)
    .where(and(eq(roles.companyId, company.id), eq(roles.name, "Admin")))
    .limit(1);

  const adminRole = existingRole ?? (
    await db.insert(roles).values({
      companyId: company.id,
      name: "Admin",
      description: "Full system access",
    }).returning()
  )[0];

  await db.insert(rolePermissions).values(
    permissionRecords.map((p) => ({ roleId: adminRole.id, permissionId: p.id }))
  ).onConflictDoNothing();

  await db.insert(userRoles).values({
    userId: user.id,
    roleId: adminRole.id,
  }).onConflictDoNothing();

  console.log("Company:", company.id);
  console.log("Branch:", branch.id);
  console.log("User:", user.email, "(password from SEED_ADMIN_PASSWORD env)");
  if (!process.env.SEED_ADMIN_PASSWORD) {
    console.log("Generated admin password:", SEED_ADMIN_PASSWORD);
  }
  console.log("Role:", adminRole.name);
  console.log("Permissions:", allPermissions.length);
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
