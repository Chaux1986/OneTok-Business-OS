import type { FastifyInstance } from "fastify";

import {
  healthRoute,
} from "../routes/health.route.js";


import {
  authRoutes,
} from "../modules/auth/routes/auth.routes.js";


import {
  roleRoutes,
} from "../modules/auth/routes/role.routes.js";


import {
  permissionRoutes,
} from "../modules/auth/routes/permission.routes.js";


import {
  branchRoutes,
} from "../modules/auth/routes/branch.routes.js";


import {
  sessionRoutes,
} from "../modules/auth/routes/session.routes.js";


import {
  userRoutes,
} from "../modules/auth/routes/user.routes.js";


import {
  auditRoutes,
} from "../modules/auth/routes/audit.routes.js";


import {
  companyRoutes,
} from "../modules/auth/routes/company.routes.js";


import {
  invitationRoutes,
} from "../modules/auth/routes/invitation.routes.js";


import {
  accountRoutes,
} from "../modules/accounting/routes/account.routes.js";


import {
  journalRoutes,
} from "../modules/accounting/routes/journal.routes.js";


import {
  periodRoutes,
} from "../modules/accounting/routes/period.routes.js";


import {
  reportingRoutes,
} from "../modules/accounting/routes/reporting.routes.js";

import {
  budgetRoutes,
} from "../modules/accounting/routes/budget.routes.js";

import {
  recurringTemplateRoutes,
} from "../modules/accounting/routes/recurring-template.routes.js";


import {
  customerRoutes,
} from "../modules/sales/routes/customer.routes.js";


import {
  invoiceRoutes,
} from "../modules/sales/routes/invoice.routes.js";


import {
  quoteRoutes,
} from "../modules/sales/routes/quote.routes.js";


import {
  supplierRoutes,
} from "../modules/purchasing/routes/supplier.routes.js";


import {
  billRoutes,
} from "../modules/purchasing/routes/bill.routes.js";


import {
  bankAccountRoutes,
} from "../modules/banking/routes/bank-account.routes.js";


import {
  employeeRoutes,
} from "../modules/payroll/routes/employee.routes.js";


import {
  payRunRoutes,
} from "../modules/payroll/routes/pay-run.routes.js";


import {
  paySlipRoutes,
} from "../modules/payroll/routes/pay-slip.routes.js";


import {
  productCategoryRoutes,
  productRoutes,
} from "../modules/inventory/routes/product.routes.js";


import {
  salesOrderRoutes,
} from "../modules/sales/routes/sales-order.routes.js";


import {
  purchaseOrderRoutes,
} from "../modules/purchasing/routes/purchase-order.routes.js";


import {
  contactRoutes,
  leadRoutes,
  activityRoutes,
} from "../modules/crm/routes/crm.routes.js";

import {
  pipelineRoutes,
} from "../modules/crm/routes/pipeline.routes.js";


import {
  crmAccountRoutes,
} from "../modules/crm/routes/account.routes.js";


import {
  dealRoutes,
} from "../modules/crm/routes/deal.routes.js";


import {
  interactionRoutes,
} from "../modules/crm/routes/interaction.routes.js";


import {
  segmentRoutes,
} from "../modules/crm/routes/segment.routes.js";


import {
  campaignRoutes,
} from "../modules/crm/routes/campaign.routes.js";


import {
  fixedAssetRoutes,
} from "../modules/finance/routes/fixed-asset.routes.js";


import {
  assetCategoryRoutes,
} from "../modules/finance/routes/asset-category.routes.js";


import {
  assetTransferRoutes,
} from "../modules/finance/routes/asset-transfer.routes.js";


import {
  assetDisposalRoutes,
} from "../modules/finance/routes/asset-disposal.routes.js";


import {
  assetMaintenanceRoutes,
} from "../modules/finance/routes/asset-maintenance.routes.js";


import {
  assetValuationRoutes,
} from "../modules/finance/routes/asset-valuation.routes.js";


import {
  taxReturnRoutes,
} from "../modules/finance/routes/tax.routes.js";


import {
  leaveRequestRoutes,
} from "../modules/payroll/routes/leave-request.routes.js";

import {
  timesheetRoutes,
} from "../modules/payroll/routes/timesheet.routes.js";

import {
  payrollReportRoutes,
} from "../modules/payroll/routes/payroll-report.routes.js";


import {
  overtimeRoutes,
} from "../modules/payroll/routes/overtime.routes.js";


import {
  allowanceRoutes,
} from "../modules/payroll/routes/allowance.routes.js";


import {
  deductionRoutes,
} from "../modules/payroll/routes/deduction.routes.js";


import {
  loanRoutes,
} from "../modules/payroll/routes/loan.routes.js";


import {
  advanceRoutes,
} from "../modules/payroll/routes/advance.routes.js";


import {
  payrollJournalRoutes,
} from "../modules/payroll/routes/payroll-journal.routes.js";


import {
  swtBracketRoutes,
} from "../modules/payroll/routes/swt-bracket.routes.js";


import {
  superFundRoutes,
} from "../modules/payroll/routes/super-fund.routes.js";


import {
  ircRoutes,
} from "../modules/compliance/routes/irc.routes.js";


import {
  whtRoutes,
} from "../modules/compliance/routes/wht.routes.js";


import {
  annualReturnRoutes,
} from "../modules/compliance/routes/annual-return.routes.js";


import {
  payrollExportRoutes,
} from "../modules/compliance/routes/payroll-export.routes.js";


import {
  complianceReportRoutes,
} from "../modules/compliance/routes/compliance-report.routes.js";


import {
  attendanceRoutes,
} from "../modules/payroll/routes/attendance.routes.js";


import {
  performanceReviewRoutes,
} from "../modules/payroll/routes/performance-review.routes.js";


import {
  jobPostingRoutes,
  candidateRoutes,
} from "../modules/payroll/routes/recruitment.routes.js";


import {
  trainingCourseRoutes,
  employeeTrainingRoutes,
} from "../modules/payroll/routes/training.routes.js";


import {
  employeeContractRoutes,
} from "../modules/payroll/routes/employee-contract.routes.js";


import {
  employeeAssetRoutes,
} from "../modules/payroll/routes/employee-asset.routes.js";


import {
  hrReportRoutes,
} from "../modules/payroll/routes/hr-report.routes.js";


import {
  workOrderRoutes,
} from "../modules/manufacturing/routes/work-order.routes.js";


import {
  projectRoutes,
} from "../modules/projects/routes/project.routes.js";


import {
  milestoneRoutes,
} from "../modules/projects/routes/milestone.routes.js";


import {
  assignmentRoutes,
} from "../modules/projects/routes/assignment.routes.js";


import {
  budgetRoutes as projectBudgetRoutes,
} from "../modules/projects/routes/budget.routes.js";


import {
  riskRoutes,
} from "../modules/projects/routes/risk.routes.js";


import {
  timesheetRoutes as projectTimesheetRoutes,
} from "../modules/projects/routes/timesheet.routes.js";


import {
  notificationRoutes,
} from "../modules/notifications/index.js";


import {
  importRoutes,
} from "../modules/import/index.js";


import {
  receiptRoutes,
} from "../modules/sales/routes/receipt.routes.js";

import {
  customerGroupRoutes,
} from "../modules/sales/routes/customer-group.routes.js";

import {
  deliveryNoteRoutes,
} from "../modules/sales/routes/delivery-note.routes.js";

import {
  creditNoteRoutes,
} from "../modules/sales/routes/credit-note.routes.js";

import {
  debitNoteRoutes,
} from "../modules/sales/routes/debit-note.routes.js";

import {
  collectionRoutes,
} from "../modules/sales/routes/collection.routes.js";

import {
  customerCreditLimitRoutes,
} from "../modules/sales/routes/customer-credit-limit.routes.js";

import {
  salesTargetRoutes,
} from "../modules/sales/routes/sales-target.routes.js";

import {
  promotionRoutes,
} from "../modules/sales/routes/promotion.routes.js";

import {
  discountRoutes,
} from "../modules/sales/routes/discount.routes.js";

import {
  customerPricingRoutes,
} from "../modules/sales/routes/customer-pricing.routes.js";

import {
  salesPerformanceRoutes,
} from "../modules/sales/routes/sales-performance.routes.js";


import {
  stockLevelRoutes,
} from "../modules/inventory/routes/stock-level.routes.js";

import {
  warehouseRoutes,
} from "../modules/inventory/routes/warehouse.routes.js";

import {
  productBatchRoutes,
  serialNumberRoutes,
  stockCountRoutes,
} from "../modules/inventory/routes/inventory-extras.routes.js";

import {
  transferRoutes,
} from "../modules/inventory/routes/transfer.routes.js";

import {
  bankTransferRoutes,
} from "../modules/banking/routes/bank-transfer.routes.js";


import {
  bankTransactionRoutes,
} from "../modules/banking/routes/bank-transaction.routes.js";


import {
  reconciliationRoutes,
} from "../modules/banking/routes/reconciliation.routes.js";

import {
  pettyCashRoutes,
} from "../modules/banking/routes/petty-cash.routes.js";

import {
  paymentScheduleRoutes,
} from "../modules/banking/routes/payment-schedule.routes.js";

import {
  bankStatementRoutes,
} from "../modules/banking/routes/bank-statement.routes.js";

import {
  bankRuleRoutes,
} from "../modules/banking/routes/bank-rule.routes.js";

import {
  eftPaymentRoutes,
} from "../modules/banking/routes/eft-payment.routes.js";

import {
  cashbookRoutes,
} from "../modules/banking/routes/cashbook.routes.js";


import {
  exchangeRateRoutes,
} from "../modules/finance/routes/exchange-rate.routes.js";


import {
  supplierPaymentRoutes,
} from "../modules/purchasing/routes/supplier-payment.routes.js";

import {
  vendorCreditRoutes,
} from "../modules/purchasing/routes/vendor-credit.routes.js";

import {
  approvalWorkflowRoutes,
} from "../modules/purchasing/routes/approval-workflow.routes.js";

import {
  purchaseRequestRoutes,
} from "../modules/purchasing/routes/purchase-request.routes.js";

import {
  rfqRoutes,
} from "../modules/purchasing/routes/rfq.routes.js";

import {
  goodsReceivedNoteRoutes,
} from "../modules/purchasing/routes/goods-received-note.routes.js";

import {
  supplierEvaluationRoutes,
} from "../modules/purchasing/routes/supplier-evaluation.routes.js";


import {
  settingsRoutes,
} from "../modules/settings/routes/settings.routes.js";

import {
  dashboardRoutes,
} from "../modules/dashboard/index.js";

import {
  departmentRoutes,
} from "../modules/org/index.js";

import {
  apiKeyRoutes,
} from "../modules/apikeys/index.js";

import {
  postingEngineRoutes,
} from "../modules/accounting/routes/posting-engine.routes.js";

import {
  generalLedgerRoutes,
} from "../modules/accounting/routes/general-ledger.routes.js";
import {
  journalReconciliationRoutes,
} from "../modules/accounting/routes/journal-reconciliation.routes.js";
import {
  outstandingAccountRoutes,
} from "../modules/accounting/routes/outstanding-account.routes.js";
import {
  financialRatiosRoutes,
} from "../modules/accounting/routes/financial-ratios.routes.js";

import {
  forecastRoutes,
} from "../modules/accounting/routes/forecast.routes.js";

import {
  costCenterRoutes,
} from "../modules/accounting/routes/cost-center.routes.js";

import {
  profitCenterRoutes,
} from "../modules/accounting/routes/profit-center.routes.js";

import {
  multiCurrencyRoutes,
} from "../modules/accounting/routes/multi-currency.routes.js";

import {
  consolidationRoutes,
} from "../modules/accounting/routes/consolidation.routes.js";


import {
  documentFolderRoutes,
} from "../modules/documents/routes/folder.routes.js";

import {
  documentTagRoutes,
} from "../modules/documents/routes/tag.routes.js";

import {
  documentRoutes,
} from "../modules/documents/routes/document.routes.js";

import {
  documentVersionRoutes,
} from "../modules/documents/routes/version.routes.js";

import {
  documentShareRoutes,
} from "../modules/documents/routes/share.routes.js";

import {
  workflowRoutes,
} from "../modules/workflow/routes/workflow.routes.js";

import {
  workflowStepRoutes,
} from "../modules/workflow/routes/step.routes.js";

import {
  workflowTransitionRoutes,
} from "../modules/workflow/routes/transition.routes.js";

import {
  workflowTriggerRoutes,
} from "../modules/workflow/routes/trigger.routes.js";

import {
  workflowApprovalRoutes,
} from "../modules/workflow/routes/approval.routes.js";

import {
  workflowRunRoutes,
} from "../modules/workflow/routes/workflow-run.routes.js";

import {
  emailRoutes,
} from "../modules/communications/routes/email.routes.js";

import {
  smsMessageRoutes,
} from "../modules/communications/routes/sms.routes.js";

import {
  announcementRoutes,
} from "../modules/communications/routes/announcement.routes.js";

import {
  chatMessageRoutes,
} from "../modules/communications/routes/chat.routes.js";

import {
  feedbackRoutes,
} from "../modules/communications/routes/feedback.routes.js";

import {
  securityPolicyRoutes,
} from "../modules/security/routes/policy.routes.js";

import {
  accessRequestRoutes,
} from "../modules/security/routes/access-request.routes.js";

import {
  securityEventRoutes,
} from "../modules/security/routes/event.routes.js";

import {
  loginSessionRoutes,
} from "../modules/security/routes/session.routes.js";

import {
  securityIncidentRoutes,
} from "../modules/security/routes/incident.routes.js";

import {
  integrationProviderRoutes,
} from "../modules/integrations/routes/provider.routes.js";

import {
  integrationRoutes,
} from "../modules/integrations/routes/connection.routes.js";

import {
  integrationLogRoutes,
} from "../modules/integrations/routes/log.routes.js";

import {
  webhookEndpointRoutes,
} from "../modules/integrations/routes/webhook.routes.js";

import {
  integrationCredentialRoutes,
} from "../modules/integrations/routes/credential.routes.js";

import {
  subscriptionPlanRoutes,
} from "../modules/subscriptions/routes/plan.routes.js";

import {
  subscriptionRoutes,
} from "../modules/subscriptions/routes/subscription.routes.js";

import {
  billingInvoiceRoutes,
} from "../modules/subscriptions/routes/invoice.routes.js";

import {
  paymentRoutes,
} from "../modules/subscriptions/routes/payment.routes.js";

import {
  usageRecordRoutes,
} from "../modules/subscriptions/routes/usage.routes.js";

import {
  scheduledTaskRoutes,
} from "../modules/administration/routes/scheduled-task.routes.js";

import {
  maintenanceLogRoutes,
} from "../modules/administration/routes/maintenance.routes.js";

import {
  systemSettingRoutes,
} from "../modules/administration/routes/setting.routes.js";

import {
  backupJobRoutes,
} from "../modules/administration/routes/backup.routes.js";

import {
  userActivityLogRoutes,
} from "../modules/administration/routes/activity.routes.js";

import {
  reportRoutes,
} from "../modules/aibi/routes/report.routes.js";

import {
  biDashboardRoutes,
} from "../modules/aibi/routes/dashboard.routes.js";

import {
  queryRoutes,
} from "../modules/aibi/routes/query.routes.js";

import {
  dataSourceRoutes,
} from "../modules/aibi/routes/data-source.routes.js";

import {
  insightRoutes,
} from "../modules/aibi/routes/insight.routes.js";


export async function registerRoutes(
  app: FastifyInstance,
) {


  await app.register(
    healthRoute,
  );


  await app.register(authRoutes, {
  prefix: "/api/auth",
});


  await app.register(roleRoutes, {
  prefix: "/api/roles",
});


  await app.register(permissionRoutes, {
  prefix: "/api/permissions",
});


  await app.register(branchRoutes, {
  prefix: "/api/branches",
});


  await app.register(sessionRoutes, {
  prefix: "/api/sessions",
});


  await app.register(userRoutes, {
  prefix: "/api/users",
});


  await app.register(auditRoutes, {
  prefix: "/api/audit-logs",
});


  await app.register(companyRoutes, {
  prefix: "/api/company",
});


  await app.register(invitationRoutes, {
  prefix: "/api/users",
});


  await app.register(accountRoutes, {
  prefix: "/api/accounts",
});


  await app.register(journalRoutes, {
  prefix: "/api/journal-entries",
});


  await app.register(periodRoutes, {
  prefix: "/api/periods",
});


  await app.register(reportingRoutes, {
  prefix: "/api/reports",
});


  await app.register(budgetRoutes, {
  prefix: "/api/budgets",
});


  await app.register(customerRoutes, {
  prefix: "/api/customers",
});


  await app.register(invoiceRoutes, {
  prefix: "/api/invoices",
});


  await app.register(quoteRoutes, {
  prefix: "/api/quotes",
});


  await app.register(supplierRoutes, {
  prefix: "/api/suppliers",
});


  await app.register(billRoutes, {
  prefix: "/api/bills",
});


  await app.register(bankAccountRoutes, {
  prefix: "/api/bank-accounts",
});


  await app.register(employeeRoutes, {
  prefix: "/api/employees",
});


  await app.register(payRunRoutes, {
  prefix: "/api/pay-runs",
});


  await app.register(paySlipRoutes, {
  prefix: "/api/pay-slips",
});


  await app.register(productCategoryRoutes, {
  prefix: "/api/product-categories",
});


  await app.register(productRoutes, {
  prefix: "/api/products",
});


  await app.register(salesOrderRoutes, {
  prefix: "/api/sales-orders",
});


  await app.register(purchaseOrderRoutes, {
  prefix: "/api/purchase-orders",
});


  await app.register(contactRoutes, {
  prefix: "/api/contacts",
});


  await app.register(leadRoutes, {
  prefix: "/api/leads",
});


  await app.register(activityRoutes, {
  prefix: "/api/activities",
});


  await app.register(pipelineRoutes, {
  prefix: "/api/pipelines",
});


  await app.register(crmAccountRoutes, {
  prefix: "/api/crm-accounts",
});


  await app.register(dealRoutes, {
  prefix: "/api/deals",
});


  await app.register(interactionRoutes, {
  prefix: "/api/interactions",
});


  await app.register(segmentRoutes, {
  prefix: "/api/segments",
});


  await app.register(campaignRoutes, {
  prefix: "/api/campaigns",
});


  await app.register(fixedAssetRoutes, {
  prefix: "/api/fixed-assets",
});


  await app.register(assetCategoryRoutes, {
  prefix: "/api/asset-categories",
});


  await app.register(assetTransferRoutes, {
  prefix: "/api/asset-transfers",
});


  await app.register(assetDisposalRoutes, {
  prefix: "/api/asset-disposals",
});


  await app.register(assetMaintenanceRoutes, {
  prefix: "/api/asset-maintenance",
});


  await app.register(assetValuationRoutes, {
  prefix: "/api/asset-valuations",
});


  await app.register(taxReturnRoutes, {
  prefix: "/api/tax-returns",
});


  await app.register(leaveRequestRoutes, {
  prefix: "/api/leave-requests",
});


  await app.register(timesheetRoutes, {
  prefix: "/api/timesheets",
});


  await app.register(payrollReportRoutes, {
  prefix: "/api/payroll-reports",
  });


  await app.register(overtimeRoutes, {
  prefix: "/api/overtime",
  });


  await app.register(allowanceRoutes, {
  prefix: "/api/allowances",
  });


  await app.register(deductionRoutes, {
  prefix: "/api/deductions",
  });


  await app.register(loanRoutes, {
  prefix: "/api/loans",
  });


  await app.register(advanceRoutes, {
  prefix: "/api/advances",
  });


  await app.register(payrollJournalRoutes, {
  prefix: "/api/payroll-journal",
  });


  await app.register(swtBracketRoutes, {
  prefix: "/api/swt-brackets",
  });


  await app.register(superFundRoutes, {
  prefix: "/api/super-funds",
  });


  await app.register(ircRoutes, {
  prefix: "/api/irc-tax",
  });


  await app.register(whtRoutes, {
  prefix: "/api/withholding-tax",
  });


  await app.register(annualReturnRoutes, {
  prefix: "/api/annual-returns",
  });


  await app.register(payrollExportRoutes, {
  prefix: "/api/payroll-exports",
  });


  await app.register(complianceReportRoutes, {
  prefix: "/api/compliance-reports",
  });


  await app.register(attendanceRoutes, {
  prefix: "/api/attendance",
  });


  await app.register(performanceReviewRoutes, {
  prefix: "/api/performance-reviews",
  });


  await app.register(jobPostingRoutes, {
  prefix: "/api/job-postings",
  });


  await app.register(candidateRoutes, {
  prefix: "/api/candidates",
  });


  await app.register(trainingCourseRoutes, {
  prefix: "/api/training-courses",
  });


  await app.register(employeeTrainingRoutes, {
  prefix: "/api/employee-training",
  });


  await app.register(employeeContractRoutes, {
  prefix: "/api/employee-contracts",
  });


  await app.register(employeeAssetRoutes, {
  prefix: "/api/employee-assets",
  });


  await app.register(hrReportRoutes, {
  prefix: "/api/hr-reports",
  });


  await app.register(workOrderRoutes, {
  prefix: "/api/work-orders",
});


  await app.register(projectRoutes, {
  prefix: "/api/projects",
});


  await app.register(milestoneRoutes, {
  prefix: "/api/project-milestones",
});


  await app.register(assignmentRoutes, {
  prefix: "/api/project-assignments",
});


  await app.register(projectBudgetRoutes, {
  prefix: "/api/project-budgets",
});


  await app.register(riskRoutes, {
  prefix: "/api/project-risks",
});


  await app.register(projectTimesheetRoutes, {
  prefix: "/api/project-timesheets",
});


  await app.register(notificationRoutes, {
  prefix: "/api/notifications",
});


  await app.register(importRoutes, {
  prefix: "/api/import",
});


  await app.register(receiptRoutes, {
  prefix: "/api/receipts",
  });


  await app.register(customerGroupRoutes, {
  prefix: "/api/customer-groups",
  });


  await app.register(deliveryNoteRoutes, {
  prefix: "/api/delivery-notes",
  });


  await app.register(creditNoteRoutes, {
  prefix: "/api/credit-notes",
  });


  await app.register(debitNoteRoutes, {
  prefix: "/api/debit-notes",
  });


  await app.register(collectionRoutes, {
  prefix: "/api/collections",
  });


  await app.register(customerCreditLimitRoutes, {
  prefix: "/api/customer-credit-limits",
  });


  await app.register(salesTargetRoutes, {
  prefix: "/api/sales-targets",
  });


  await app.register(promotionRoutes, {
  prefix: "/api/promotions",
  });


  await app.register(discountRoutes, {
  prefix: "/api/discounts",
  });


  await app.register(customerPricingRoutes, {
  prefix: "/api/customer-pricing",
  });


  await app.register(salesPerformanceRoutes, {
  prefix: "/api/sales-performance",
  });


  await app.register(stockLevelRoutes, {
  prefix: "/api/stock-levels",
});


  await app.register(warehouseRoutes, {
  prefix: "/api/warehouses",
});


  await app.register(transferRoutes, {
  prefix: "/api/stock-transfers",
  });


  await app.register(productBatchRoutes, {
  prefix: "/api/product-batches",
  });


  await app.register(serialNumberRoutes, {
  prefix: "/api/serial-numbers",
  });


  await app.register(stockCountRoutes, {
  prefix: "/api/stock-counts",
  });


  await app.register(bankTransferRoutes, {
  prefix: "/api/bank-transfers",
});


  await app.register(bankTransactionRoutes, {
  prefix: "/api/bank-transactions",
});


  await app.register(reconciliationRoutes, {
  prefix: "/api/reconciliations",
});


  await app.register(pettyCashRoutes, {
  prefix: "/api/petty-cash",
});


  await app.register(paymentScheduleRoutes, {
  prefix: "/api/payment-schedules",
});


  await app.register(bankStatementRoutes, {
  prefix: "/api/bank-statements",
});


  await app.register(bankRuleRoutes, {
  prefix: "/api/bank-rules",
});


  await app.register(eftPaymentRoutes, {
  prefix: "/api/eft-payments",
});


  await app.register(cashbookRoutes, {
  prefix: "/api/cashbook",
});


  await app.register(exchangeRateRoutes, {
  prefix: "/api/exchange-rates",
});


  await app.register(supplierPaymentRoutes, {
  prefix: "/api/supplier-payments",
  });


  await app.register(vendorCreditRoutes, {
  prefix: "/api/vendor-credits",
  });


  await app.register(approvalWorkflowRoutes, {
  prefix: "/api/approval-workflows",
  });


  await app.register(purchaseRequestRoutes, {
  prefix: "/api/purchase-requests",
  });


  await app.register(rfqRoutes, {
  prefix: "/api/rfqs",
  });


  await app.register(goodsReceivedNoteRoutes, {
  prefix: "/api/goods-received-notes",
  });


  await app.register(supplierEvaluationRoutes, {
  prefix: "/api/supplier-evaluations",
  });


  await app.register(settingsRoutes, {
  prefix: "/api/settings",
  });


  await app.register(recurringTemplateRoutes, {
  prefix: "/api/recurring-templates",
  });


  await app.register(dashboardRoutes, {
  prefix: "/api/dashboard",
  });

  await app.register(departmentRoutes, {
  prefix: "/api/departments",
  });


  await app.register(apiKeyRoutes, {
  prefix: "/api/api-keys",
  });


  await app.register(postingEngineRoutes, {
  prefix: "/api/posting-engine",
  });


  await app.register(generalLedgerRoutes, {
  prefix: "/api/general-ledger",
  });


  await app.register(journalReconciliationRoutes, {
  prefix: "/api/accounting/reconciliation",
  });


  await app.register(outstandingAccountRoutes, {
  prefix: "/api/accounting/reconciliation/outstanding",
  });


  await app.register(financialRatiosRoutes, {
  prefix: "/api/financial-ratios",
  });


  await app.register(forecastRoutes, {
  prefix: "/api/forecasts",
  });


  await app.register(costCenterRoutes, {
  prefix: "/api/cost-centers",
  });


  await app.register(profitCenterRoutes, {
  prefix: "/api/profit-centers",
  });


  await app.register(multiCurrencyRoutes, {
  prefix: "/api/multi-currency",
  });


  await app.register(consolidationRoutes, {
  prefix: "/api/consolidation",
  });


  await app.register(documentFolderRoutes, {
  prefix: "/api/document-folders",
  });

  await app.register(documentTagRoutes, {
  prefix: "/api/document-tags",
  });

  await app.register(documentRoutes, {
  prefix: "/api/documents",
  });

  await app.register(documentVersionRoutes, {
  prefix: "/api/document-versions",
  });

  await app.register(documentShareRoutes, {
  prefix: "/api/document-shares",
  });

  await app.register(workflowRoutes, {
  prefix: "/api/workflows",
  });

  await app.register(workflowStepRoutes, {
  prefix: "/api/workflow-steps",
  });

  await app.register(workflowTransitionRoutes, {
  prefix: "/api/workflow-transitions",
  });

  await app.register(workflowTriggerRoutes, {
  prefix: "/api/workflow-triggers",
  });

  await app.register(workflowApprovalRoutes, {
  prefix: "/api/workflow-approvals",
  });

  await app.register(workflowRunRoutes, {
  prefix: "/api/workflow-runs",
  });

  await app.register(emailRoutes, {
  prefix: "/api/emails",
  });

  await app.register(smsMessageRoutes, {
  prefix: "/api/sms-messages",
  });

  await app.register(announcementRoutes, {
  prefix: "/api/announcements",
  });

  await app.register(chatMessageRoutes, {
  prefix: "/api/chat-messages",
  });

  await app.register(feedbackRoutes, {
  prefix: "/api/feedback",
  });

  await app.register(securityPolicyRoutes, {
  prefix: "/api/security-policies",
  });

  await app.register(accessRequestRoutes, {
  prefix: "/api/access-requests",
  });

  await app.register(securityEventRoutes, {
  prefix: "/api/security-events",
  });

  await app.register(loginSessionRoutes, {
  prefix: "/api/login-sessions",
  });

  await app.register(securityIncidentRoutes, {
  prefix: "/api/security-incidents",
  });

  await app.register(integrationProviderRoutes, {
  prefix: "/api/integration-providers",
  });

  await app.register(integrationRoutes, {
  prefix: "/api/integrations",
  });

  await app.register(integrationLogRoutes, {
  prefix: "/api/integration-logs",
  });

  await app.register(webhookEndpointRoutes, {
  prefix: "/api/webhook-endpoints",
  });

  await app.register(integrationCredentialRoutes, {
  prefix: "/api/integration-credentials",
  });

  await app.register(subscriptionPlanRoutes, {
  prefix: "/api/subscription-plans",
  });

  await app.register(subscriptionRoutes, {
  prefix: "/api/subscriptions",
  });

  await app.register(billingInvoiceRoutes, {
  prefix: "/api/billing-invoices",
  });

  await app.register(paymentRoutes, {
  prefix: "/api/payments",
  });

  await app.register(usageRecordRoutes, {
  prefix: "/api/usage-records",
  });

  await app.register(scheduledTaskRoutes, {
  prefix: "/api/scheduled-tasks",
  });

  await app.register(maintenanceLogRoutes, {
  prefix: "/api/maintenance-logs",
  });

  await app.register(systemSettingRoutes, {
  prefix: "/api/system-settings",
  });

  await app.register(backupJobRoutes, {
  prefix: "/api/backup-jobs",
  });

  await app.register(userActivityLogRoutes, {
  prefix: "/api/user-activity-logs",
  });

  await app.register(reportRoutes, {
  prefix: "/api/reports",
  });

  await app.register(biDashboardRoutes, {
  prefix: "/api/bi-dashboards",
  });

  await app.register(queryRoutes, {
  prefix: "/api/queries",
  });

  await app.register(dataSourceRoutes, {
  prefix: "/api/data-sources",
  });

  await app.register(insightRoutes, {
  prefix: "/api/insights",
  });


  app.log.info(
    "Routes registered",
  );

}
