import {
  repositories,
} from "./repositories.js";

import {
  PasswordService,
} from "../modules/auth/services/password.service.js";

import {
  JwtService,
} from "../modules/auth/services/jwt.service.js";

import {
  AuthService,
} from "../modules/auth/services/auth.service.js";

import {
  RoleService,
} from "../modules/auth/services/role.service.js";

import {
  PermissionService,
} from "../modules/auth/services/permission.service.js";

import {
  BranchService,
} from "../modules/auth/services/branch.service.js";

import {
  SessionService,
} from "../modules/auth/services/session.service.js";

import {
  UserService,
} from "../modules/auth/services/user.service.js";

import {
  TwoFactorService,
} from "../modules/auth/services/two-factor.service.js";

import {
  AuditService,
} from "../modules/auth/services/audit.service.js";

import {
  CompanyService,
} from "../modules/auth/services/company.service.js";

import {
  InvitationService,
} from "../modules/auth/services/invitation.service.js";

import {
  AccountService,
} from "../modules/accounting/services/account.service.js";

import {
  JournalService,
} from "../modules/accounting/services/journal.service.js";

import {
  PeriodService,
} from "../modules/accounting/services/period.service.js";

import {
  ReportingService,
} from "../modules/accounting/services/reporting.service.js";

import {
  BudgetService,
} from "../modules/accounting/services/budget.service.js";

import {
  CustomerService,
} from "../modules/sales/services/customer.service.js";

import {
  InvoiceService,
} from "../modules/sales/services/invoice.service.js";

import {
  QuoteService,
} from "../modules/sales/services/quote.service.js";

import {
  SupplierService,
} from "../modules/purchasing/services/supplier.service.js";

import {
  BillService,
} from "../modules/purchasing/services/bill.service.js";

import {
  BankAccountService,
} from "../modules/banking/services/bank-account.service.js";

import {
  EmployeeService,
} from "../modules/payroll/services/employee.service.js";

import {
  PayRunService,
} from "../modules/payroll/services/pay-run.service.js";

import {
  ProductCategoryService,
  ProductService,
} from "../modules/inventory/services/product.service.js";

import {
  SalesOrderService,
} from "../modules/sales/services/sales-order.service.js";

import {
  PurchaseOrderService,
} from "../modules/purchasing/services/purchase-order.service.js";

import {
  ContactService,
  LeadService,
  ActivityService,
} from "../modules/crm/services/crm.service.js";

import {
  PipelineService,
} from "../modules/crm/services/pipeline.service.js";

import {
  CrmAccountService,
} from "../modules/crm/services/account.service.js";

import {
  DealService,
} from "../modules/crm/services/deal.service.js";

import {
  InteractionService,
} from "../modules/crm/services/interaction.service.js";

import {
  SegmentService,
} from "../modules/crm/services/segment.service.js";

import {
  CampaignService,
} from "../modules/crm/services/campaign.service.js";

import {
  FixedAssetService,
} from "../modules/finance/services/fixed-asset.service.js";

import {
  AssetCategoryService,
} from "../modules/finance/services/asset-category.service.js";

import {
  AssetTransferService,
} from "../modules/finance/services/asset-transfer.service.js";

import {
  AssetDisposalService,
} from "../modules/finance/services/asset-disposal.service.js";

import {
  AssetMaintenanceService,
} from "../modules/finance/services/asset-maintenance.service.js";

import {
  AssetValuationService,
} from "../modules/finance/services/asset-valuation.service.js";

import {
  TaxReturnService,
} from "../modules/finance/services/tax.service.js";

import {
  ExchangeRateService,
} from "../modules/finance/services/exchange-rate.service.js";

import {
  ReceiptService,
} from "../modules/sales/services/receipt.service.js";

import {
  CustomerGroupService,
} from "../modules/sales/services/customer-group.service.js";

import {
  DeliveryNoteService,
} from "../modules/sales/services/delivery-note.service.js";

import {
  CreditNoteService,
} from "../modules/sales/services/credit-note.service.js";

import {
  DebitNoteService,
} from "../modules/sales/services/debit-note.service.js";

import {
  CollectionService,
} from "../modules/sales/services/collection.service.js";

import {
  CustomerCreditLimitService,
} from "../modules/sales/services/customer-credit-limit.service.js";

import {
  SalesTargetService,
} from "../modules/sales/services/sales-target.service.js";

import {
  PromotionService,
} from "../modules/sales/services/promotion.service.js";

import {
  DiscountService,
} from "../modules/sales/services/discount.service.js";

import {
  CustomerPricingService,
} from "../modules/sales/services/customer-pricing.service.js";

import {
  SalesPerformanceService,
} from "../modules/sales/services/sales-performance.service.js";

import {
  StockLevelService,
} from "../modules/inventory/services/stock-level.service.js";

import {
  WarehouseService,
} from "../modules/inventory/services/warehouse.service.js";

import {
  ProductBatchService,
  SerialNumberService,
  StockCountService,
} from "../modules/inventory/services/inventory-extras.service.js";

import {
  BankTransferService,
} from "../modules/banking/services/bank-transfer.service.js";

import {
  ReconciliationService,
} from "../modules/banking/services/reconciliation.service.js";

import {
  PettyCashService,
} from "../modules/banking/services/petty-cash.service.js";

import {
  PaymentScheduleService,
} from "../modules/banking/services/payment-schedule.service.js";

import {
  BankStatementService,
} from "../modules/banking/services/bank-statement.service.js";

import {
  BankRuleService,
} from "../modules/banking/services/bank-rule.service.js";

import {
  EftPaymentService,
} from "../modules/banking/services/eft-payment.service.js";

import {
  CashbookService,
} from "../modules/banking/services/cashbook.service.js";

import {
  SupplierPaymentService,
} from "../modules/purchasing/services/supplier-payment.service.js";

import {
  VendorCreditService,
} from "../modules/purchasing/services/vendor-credit.service.js";

import {
  ApprovalWorkflowService,
} from "../modules/purchasing/services/approval-workflow.service.js";

import {
  PurchaseRequestService,
} from "../modules/purchasing/services/purchase-request.service.js";

import {
  RfqService,
} from "../modules/purchasing/services/rfq.service.js";

import {
  GoodsReceivedNoteService,
} from "../modules/purchasing/services/goods-received-note.service.js";

import {
  SupplierEvaluationService,
} from "../modules/purchasing/services/supplier-evaluation.service.js";

import {
  LeaveRequestService,
} from "../modules/payroll/services/leave-request.service.js";

import {
  TimesheetService,
} from "../modules/payroll/services/timesheet.service.js";

import {
  OvertimeService,
} from "../modules/payroll/services/overtime.service.js";

import {
  AllowanceService,
} from "../modules/payroll/services/allowance.service.js";

import {
  DeductionService,
} from "../modules/payroll/services/deduction.service.js";

import {
  LoanService,
} from "../modules/payroll/services/loan.service.js";

import {
  AdvanceService,
} from "../modules/payroll/services/advance.service.js";

import {
  PayrollJournalService,
} from "../modules/payroll/services/payroll-journal.service.js";

import {
  AttendanceService,
} from "../modules/payroll/services/attendance.service.js";

import {
  PerformanceReviewService,
} from "../modules/payroll/services/performance-review.service.js";

import {
  JobPostingService,
  CandidateService,
} from "../modules/payroll/services/recruitment.service.js";

import {
  TrainingCourseService,
  EmployeeTrainingService,
} from "../modules/payroll/services/training.service.js";

import {
  EmployeeContractService,
} from "../modules/payroll/services/employee-contract.service.js";

import {
  EmployeeAssetService,
} from "../modules/payroll/services/employee-asset.service.js";

import {
  HrReportService,
} from "../modules/payroll/services/hr-report.service.js";

import {
  SwtBracketService,
} from "../modules/payroll/services/swt-bracket.service.js";

import {
  SuperFundService,
} from "../modules/payroll/services/super-fund.service.js";

import {
  IrcService,
} from "../modules/compliance/services/irc.service.js";

import {
  WhtService,
} from "../modules/compliance/services/wht.service.js";

import {
  AnnualReturnService,
} from "../modules/compliance/services/annual-return.service.js";

import {
  PayrollExportService,
} from "../modules/compliance/services/payroll-export.service.js";

import {
  ComplianceReportService,
} from "../modules/compliance/services/compliance-report.service.js";

import {
  WorkOrderService,
} from "../modules/manufacturing/services/work-order.service.js";

import {
  RecurringTemplateService,
} from "../modules/accounting/services/recurring-template.service.js";

import {
  DepartmentService,
} from "../modules/org/index.js";

import {
  ApiKeyService,
} from "../modules/apikeys/index.js";

import {
  DashboardService,
} from "../modules/dashboard/index.js";

import {
  PostingEngineService,
} from "../modules/accounting/services/posting-engine.service.js";

import {
  GeneralLedgerService,
} from "../modules/accounting/services/general-ledger.service.js";

import {
  JournalReconciliationService,
} from "../modules/accounting/services/journal-reconciliation.service.js";

import {
  OutstandingAccountService,
} from "../modules/accounting/services/outstanding-account.service.js";

import {
  FinancialRatiosService,
} from "../modules/accounting/services/financial-ratios.service.js";

import {
  ForecastService,
} from "../modules/accounting/services/forecast.service.js";

import {
  CostCenterService,
} from "../modules/accounting/services/cost-center.service.js";

import {
  ProfitCenterService,
} from "../modules/accounting/services/profit-center.service.js";

import {
  MultiCurrencyService,
} from "../modules/accounting/services/multi-currency.service.js";

import {
  ConsolidationService,
} from "../modules/accounting/services/consolidation.service.js";

import {
  ProjectService,
} from "../modules/projects/services/project.service.js";

import {
  MilestoneService,
} from "../modules/projects/services/milestone.service.js";

import {
  AssignmentService,
} from "../modules/projects/services/assignment.service.js";

import {
  ProjectBudgetService,
} from "../modules/projects/services/budget.service.js";

import {
  RiskService,
} from "../modules/projects/services/risk.service.js";

import {
  ProjectTimesheetService,
} from "../modules/projects/services/timesheet.service.js";

import {
  DocumentFolderService,
} from "../modules/documents/services/folder.service.js";

import {
  DocumentTagService,
} from "../modules/documents/services/tag.service.js";

import {
  DocumentService,
} from "../modules/documents/services/document.service.js";

import {
  DocumentVersionService,
} from "../modules/documents/services/version.service.js";

import {
  DocumentShareService,
} from "../modules/documents/services/share.service.js";

import {
  WorkflowService,
} from "../modules/workflow/services/workflow.service.js";

import {
  WorkflowStepService,
} from "../modules/workflow/services/step.service.js";

import {
  WorkflowTransitionService,
} from "../modules/workflow/services/transition.service.js";

import {
  WorkflowTriggerService,
} from "../modules/workflow/services/trigger.service.js";

import {
  WorkflowApprovalService,
} from "../modules/workflow/services/approval.service.js";

import {
  WorkflowEngineService,
} from "../modules/workflow/services/workflow-engine.service.js";

import {
  EmailService,
} from "../modules/communications/services/email.service.js";

import {
  SmsMessageService,
} from "../modules/communications/services/sms.service.js";

import {
  AnnouncementService,
} from "../modules/communications/services/announcement.service.js";

import {
  ChatMessageService,
} from "../modules/communications/services/chat.service.js";

import {
  FeedbackService,
} from "../modules/communications/services/feedback.service.js";

import {
  SecurityPolicyService,
} from "../modules/security/services/policy.service.js";

import {
  AccessRequestService,
} from "../modules/security/services/access-request.service.js";

import {
  SecurityEventService,
} from "../modules/security/services/event.service.js";

import {
  LoginSessionService,
} from "../modules/security/services/session.service.js";

import {
  SecurityIncidentService,
} from "../modules/security/services/incident.service.js";

import {
  IntegrationProviderService,
} from "../modules/integrations/services/provider.service.js";

import {
  IntegrationService,
} from "../modules/integrations/services/connection.service.js";

import {
  IntegrationLogService,
} from "../modules/integrations/services/log.service.js";

import {
  WebhookEndpointService,
} from "../modules/integrations/services/webhook.service.js";

import {
  IntegrationCredentialService,
} from "../modules/integrations/services/credential.service.js";

import {
  SubscriptionPlanService,
} from "../modules/subscriptions/services/plan.service.js";

import {
  SubscriptionService,
} from "../modules/subscriptions/services/subscription.service.js";

import {
  BillingInvoiceService,
} from "../modules/subscriptions/services/invoice.service.js";

import {
  PaymentService,
} from "../modules/subscriptions/services/payment.service.js";

import {
  UsageRecordService,
} from "../modules/subscriptions/services/usage.service.js";

import {
  BillingEngineService,
} from "../modules/subscriptions/services/billing-engine.service.js";

import {
  ScheduledTaskService,
} from "../modules/administration/services/scheduled-task.service.js";

import {
  MaintenanceLogService,
} from "../modules/administration/services/maintenance.service.js";

import {
  SystemSettingService,
} from "../modules/administration/services/setting.service.js";

import {
  BackupJobService,
} from "../modules/administration/services/backup.service.js";

import {
  UserActivityLogService,
} from "../modules/administration/services/activity.service.js";

import {
  ReportService,
} from "../modules/aibi/services/report.service.js";

import {
  BiDashboardService,
} from "../modules/aibi/services/dashboard.service.js";

import {
  QueryService,
} from "../modules/aibi/services/query.service.js";

import {
  DataSourceService,
} from "../modules/aibi/services/data-source.service.js";

import {
  InsightService,
} from "../modules/aibi/services/insight.service.js";

import {
  NotificationService,
} from "../modules/notifications/services/notification.service.js";

import {
  SSEService,
} from "../modules/notifications/services/sse.service.js";

import {
  OutboundEmailService,
} from "../modules/notifications/services/outbound-email.service.js";

import {
  ConsoleEmailTransport,
} from "../modules/notifications/services/console-email-transport.js";

import {
  SmtpEmailTransport,
} from "../modules/notifications/services/smtp-email-transport.js";

import {
  env,
} from "../config/env.js";

const sse =
  new SSEService();

const emailTransport =
  env.SMTP_HOST
    ? new SmtpEmailTransport({
        host: env.SMTP_HOST,
        port: env.SMTP_PORT,
        user: env.SMTP_USER,
        pass: env.SMTP_PASS,
        from: env.SMTP_FROM,
      })
    : new ConsoleEmailTransport();

if (!env.SMTP_HOST && env.NODE_ENV === "production") {
  console.warn(
    "[email] SMTP_HOST is not configured; emails will be logged to the console instead of delivered",
  );
}

const outboundEmail =
  new OutboundEmailService(
    emailTransport,
  );

const notificationService =
  new NotificationService(
    repositories.notifications,
    sse,
  );

const password =
  new PasswordService();

const jwt =
  new JwtService();

const audit =
  new AuditService(
    repositories.auditLogs,
  );

const session =
  new SessionService(
    repositories.sessions,
    repositories.loginAttempts,
    repositories.users,
    password,
  );

const role =
  new RoleService(
    repositories.roles,
    repositories.rolePermissions,
    repositories.permissions,
  );

const user =
  new UserService(
    repositories.users,
    repositories.userRoles,
    repositories.roles,
  );

const twoFactor =
  new TwoFactorService(
    repositories.users,
    password,
    jwt,
  );

const auth =
  new AuthService(
    repositories.users,
    password,
    jwt,
    session,
    audit,
    user,
    twoFactor,
    outboundEmail,
  );

const journalService =
  new JournalService(
    repositories.journalEntries,
    repositories.accounts,
    repositories.accountingPeriods,
    repositories.accountBalances,
  );

const postingEngineService =
  new PostingEngineService(
    journalService,
  );

export const services = {

  sse,

  password,

  jwt,

  auth,

  session,

  role,

  permission: new PermissionService(
    repositories.permissions,
  ),

  branch: new BranchService(
    repositories.branches,
  ),

  user,

  audit,

  company: new CompanyService(
    repositories.companies,
  ),

  invitation: new InvitationService(
    repositories.users,
    password,
    jwt,
    outboundEmail,
  ),

  account: new AccountService(
    repositories.accounts,
  ),

  journal: journalService,

  postingEngine: postingEngineService,

  period: new PeriodService(
    repositories.accountingPeriods,
    repositories.accounts,
    repositories.accountBalances,
    repositories.journalEntries,
    new PostingEngineService(
      journalService,
    ),
  ),

  generalLedger: new GeneralLedgerService(
    repositories.journalEntries,
    repositories.accounts,
    repositories.accountBalances,
  ),

  journalReconciliation: new JournalReconciliationService(
    repositories.journalReconciliation,
  ),

  outstandingAccount: new OutstandingAccountService(
    repositories.outstandingAccount,
  ),

  financialRatios: new FinancialRatiosService(
    repositories.accountBalances,
    repositories.accounts,
    repositories.accountingPeriods,
  ),

  forecast: new ForecastService(
    repositories.accounts,
  ),

  costCenter: new CostCenterService(),

  profitCenter: new ProfitCenterService(),

  multiCurrency: new MultiCurrencyService(
    repositories.journalEntries,
  ),

  consolidation: new ConsolidationService(),

  budget: new BudgetService(
    repositories.budgets,
    repositories.budgetLines,
    repositories.accounts,
  ),

  reporting: new ReportingService(
    repositories.journalEntries,
    repositories.accountBalances,
    repositories.accounts,
    repositories.accountingPeriods,
    repositories.invoices,
    repositories.bills,
    repositories.receipts,
    repositories.customers,
    repositories.suppliers,
    repositories.supplierPayments,
    repositories.budgets,
    repositories.budgetLines,
  ),

  customer: new CustomerService(
    repositories.customers,
  ),

  invoice: new InvoiceService(
    repositories.invoices,
    repositories.customers,
    repositories.accounts,
    postingEngineService,
    repositories.journalEntries,
  ),

  quote: new QuoteService(
    repositories.quotes,
    repositories.customers,
  ),

  supplier: new SupplierService(
    repositories.suppliers,
  ),

  bill: new BillService(
    repositories.bills,
    repositories.suppliers,
    repositories.accounts,
    postingEngineService,
    repositories.journalEntries,
  ),

  bankAccount: new BankAccountService(
    repositories.bankAccounts,
    repositories.bankTransactions,
    repositories.bankTransfers,
    postingEngineService,
    repositories.journalEntries,
  ),

  employee: new EmployeeService(
    repositories.employees,
  ),

  payRun: new PayRunService(
    repositories.payRuns,
    repositories.paySlips,
    repositories.employees,
    repositories.accounts,
    postingEngineService,
    repositories.journalEntries,
  ),

  productCategory: new ProductCategoryService(
    repositories.productCategories,
  ),

  product: new ProductService(
    repositories.products,
    repositories.stockLevels,
    repositories.stockMovements,
  ),

  receipt: new ReceiptService(
    repositories.receipts,
    repositories.customers,
    repositories.invoices,
    repositories.accounts,
    postingEngineService,
    repositories.journalEntries,
  ),

  customerGroup: new CustomerGroupService(
    repositories.customerGroups,
  ),

  deliveryNote: new DeliveryNoteService(
    repositories.deliveryNotes,
    repositories.customers,
  ),

  creditNote: new CreditNoteService(
    repositories.creditNotes,
    repositories.customers,
    repositories.accounts,
    postingEngineService,
    repositories.journalEntries,
    repositories.invoices,
  ),

  debitNote: new DebitNoteService(
    repositories.debitNotes,
    repositories.customers,
    repositories.accounts,
    postingEngineService,
    repositories.journalEntries,
  ),

  collection: new CollectionService(
    repositories.collections,
    repositories.customers,
    repositories.invoices,
    repositories.users,
  ),

  customerCreditLimit: new CustomerCreditLimitService(
    repositories.customerCreditLimits,
    repositories.customers,
  ),

  stockLevel: new StockLevelService(
    repositories.stockLevels,
    repositories.stockMovements,
    repositories.products,
    repositories.branches,
  ),

  warehouse: new WarehouseService(
    repositories.warehouses,
  ),

  productBatch: new ProductBatchService(
    repositories.productBatches,
    repositories.products,
    repositories.warehouses,
  ),

  serialNumber: new SerialNumberService(
    repositories.serialNumbers,
    repositories.products,
  ),

  stockCount: new StockCountService(
    repositories.stockCounts,
    repositories.products,
    repositories.stockLevels,
    repositories.stockMovements,
    repositories.warehouses,
    repositories.branches,
  ),

  bankTransfer: new BankTransferService(
    repositories.bankTransfers,
    repositories.bankAccounts,
  ),

  reconciliation: new ReconciliationService(
    repositories.reconciliations,
    repositories.bankAccounts,
    repositories.bankTransactions,
    repositories.bankStatements,
  ),

  pettyCash: new PettyCashService(
    repositories.pettyCash,
  ),

  paymentSchedule: new PaymentScheduleService(
    repositories.paymentSchedules,
    repositories.bankAccounts,
  ),

  bankStatement: new BankStatementService(
    repositories.bankStatements,
    repositories.bankAccounts,
  ),

  bankRule: new BankRuleService(
    repositories.bankRules,
  ),

  eftPayment: new EftPaymentService(
    repositories.eftPayments,
    repositories.bankAccounts,
  ),

  cashbook: new CashbookService(
    repositories.cashbookEntries,
  ),

  supplierPayment: new SupplierPaymentService(
    repositories.supplierPayments,
    repositories.suppliers,
    repositories.bills,
    repositories.accounts,
    postingEngineService,
    repositories.journalEntries,
  ),

  vendorCredit: new VendorCreditService(
    repositories.vendorCredits,
    repositories.suppliers,
    repositories.bills,
    repositories.accounts,
    postingEngineService,
    repositories.journalEntries,
  ),

  approvalWorkflow: new ApprovalWorkflowService(
    repositories.approvalWorkflows,
  ),

  purchaseRequest: new PurchaseRequestService(
    repositories.purchaseRequests,
    repositories.users,
  ),

  rfq: new RfqService(
    repositories.rfqs,
    repositories.suppliers,
  ),

  goodsReceivedNote: new GoodsReceivedNoteService(
    repositories.goodsReceivedNotes,
    repositories.suppliers,
    repositories.purchaseOrders,
    repositories.users,
  ),

  supplierEvaluation: new SupplierEvaluationService(
    repositories.supplierEvaluations,
    repositories.suppliers,
    repositories.users,
  ),

  salesOrder: new SalesOrderService(
    repositories.salesOrders,
    repositories.customers,
    repositories.products,
  ),

  purchaseOrder: new PurchaseOrderService(
    repositories.purchaseOrders,
    repositories.suppliers,
    repositories.products,
  ),

  contact: new ContactService(
    repositories.contacts,
  ),

  lead: new LeadService(
    repositories.leads,
  ),

  activity: new ActivityService(
    repositories.activities,
  ),

  pipeline: new PipelineService(
    repositories.pipelines,
    repositories.pipelineStages,
    repositories.pipelineLeads,
  ),

  crmAccount: new CrmAccountService(
    repositories.crmAccounts,
  ),

  deal: new DealService(
    repositories.deals,
  ),

  interaction: new InteractionService(
    repositories.interactions,
  ),

  segment: new SegmentService(
    repositories.segments,
  ),

  campaign: new CampaignService(
    repositories.campaigns,
  ),

  fixedAsset: new FixedAssetService(
    repositories.fixedAssets,
    repositories.depreciationSchedules,
  ),

  assetCategory: new AssetCategoryService(
    repositories.assetCategories,
  ),

  assetTransfer: new AssetTransferService(
    repositories.assetTransfers,
    repositories.fixedAssets,
  ),

  assetDisposal: new AssetDisposalService(
    repositories.assetDisposals,
    repositories.fixedAssets,
  ),

  assetMaintenance: new AssetMaintenanceService(
    repositories.assetMaintenanceRecords,
    repositories.fixedAssets,
  ),

  assetValuation: new AssetValuationService(
    repositories.assetValuations,
    repositories.fixedAssets,
  ),

  taxReturn: new TaxReturnService(
    repositories.taxReturns,
  ),

  exchangeRate: new ExchangeRateService(
    repositories.exchangeRates,
  ),

  leaveRequest: new LeaveRequestService(
    repositories.leaveRequests,
  ),

  timesheet: new TimesheetService(
    repositories.timesheets,
  ),

  overtime: new OvertimeService(
    repositories.overtime,
    repositories.employees,
  ),

  allowance: new AllowanceService(
    repositories.allowances,
    repositories.employees,
  ),

  deduction: new DeductionService(
    repositories.deductions,
    repositories.employees,
  ),

  loan: new LoanService(
    repositories.loans,
    repositories.employees,
  ),

  advance: new AdvanceService(
    repositories.advances,
    repositories.employees,
  ),

  payrollJournal: new PayrollJournalService(
    repositories.payRuns,
    repositories.paySlips,
    repositories.accounts,
    new PostingEngineService(
      journalService,
    ),
    repositories.journalEntries,
  ),

  workOrder: new WorkOrderService(
    repositories.workOrders,
  ),

  project: new ProjectService(
    repositories.projects,
    repositories.projectTasks,
  ),

  milestone: new MilestoneService(
    repositories.milestones,
    repositories.projects,
  ),

  assignment: new AssignmentService(
    repositories.assignments,
    repositories.projects,
  ),

  projectBudget: new ProjectBudgetService(
    repositories.projectBudgets,
    repositories.projects,
  ),

  risk: new RiskService(
    repositories.risks,
    repositories.projects,
  ),

  projectTimesheet: new ProjectTimesheetService(
    repositories.projectTimesheets,
    repositories.projects,
  ),

  notification: notificationService,

  outboundEmail,

  recurringTemplate: new RecurringTemplateService(
    repositories.recurringTemplates,
    repositories.journalEntries,
    repositories.accountingPeriods,
  ),

  department: new DepartmentService(
    repositories.departments,
  ),

  apiKey: new ApiKeyService(
    repositories.apiKeys,
  ),

  dashboard: new DashboardService(),

  twoFactor,

  salesTarget: new SalesTargetService(
    repositories.salesTargets,
    repositories.users,
  ),

  promotion: new PromotionService(
    repositories.promotions,
  ),

  discount: new DiscountService(
    repositories.discounts,
    repositories.customerGroups,
    repositories.products,
  ),

  customerPricing: new CustomerPricingService(
    repositories.customerPrices,
    repositories.customers,
    repositories.products,
  ),

  salesPerformance: new SalesPerformanceService(
    repositories.salesPerformance,
    repositories.users,
  ),

  attendance: new AttendanceService(
    repositories.attendanceRecords,
    repositories.employees,
  ),

  performanceReview: new PerformanceReviewService(
    repositories.performanceReviews,
  ),

  jobPosting: new JobPostingService(
    repositories.jobPostings,
  ),

  candidate: new CandidateService(
    repositories.candidates,
  ),

  trainingCourse: new TrainingCourseService(
    repositories.trainingCourses,
  ),

  employeeTraining: new EmployeeTrainingService(
    repositories.employeeTrainings,
    repositories.employees,
  ),

  employeeContract: new EmployeeContractService(
    repositories.employeeContracts,
    repositories.employees,
  ),

  employeeAsset: new EmployeeAssetService(
    repositories.employeeAssets,
    repositories.employees,
  ),

  hrReport: new HrReportService(
    repositories.employees,
    repositories.attendanceRecords,
    repositories.leaveRequests,
    repositories.performanceReviews,
    repositories.trainingCourses,
    repositories.employeeTrainings,
  ),

  swtBracket: new SwtBracketService(
    repositories.swtBrackets,
  ),

  superFund: new SuperFundService(
    repositories.superFunds,
    repositories.employeeSuperFunds,
    repositories.employees,
  ),

  irc: new IrcService(
    repositories.ircTaxRecords,
  ),

  wht: new WhtService(
    repositories.whtRecords,
  ),

  annualReturn: new AnnualReturnService(
    repositories.annualReturns,
  ),

  payrollExport: new PayrollExportService(
    repositories.payRuns,
    repositories.paySlips,
  ),

  complianceReport: new ComplianceReportService(
    repositories.ircTaxRecords,
    repositories.whtRecords,
    repositories.annualReturns,
    repositories.payRuns,
  ),

  documentFolder: new DocumentFolderService(
    repositories.documentFolders,
  ),

  documentTag: new DocumentTagService(
    repositories.documentTags,
  ),

  document: new DocumentService(
    repositories.documents,
  ),

  documentVersion: new DocumentVersionService(
    repositories.documentVersions,
    repositories.documents,
  ),

  documentShare: new DocumentShareService(
    repositories.documentShares,
    repositories.documents,
    repositories.documentFolders,
  ),

  workflow: new WorkflowService(
    repositories.workflows,
  ),

  workflowStep: new WorkflowStepService(
    repositories.workflowSteps,
    repositories.workflows,
  ),

  workflowTransition: new WorkflowTransitionService(
    repositories.workflowTransitions,
  ),

  workflowTrigger: new WorkflowTriggerService(
    repositories.workflowTriggers,
  ),

  workflowApproval: new WorkflowApprovalService(
    repositories.workflowApprovals,
  ),

  workflowEngine: new WorkflowEngineService({
    runs: repositories.workflowRuns,
    workflows: repositories.workflows,
    steps: repositories.workflowSteps,
    transitions: repositories.workflowTransitions,
    approvals: repositories.workflowApprovals,
    notifications: notificationService,
  }),

  email: new EmailService(
    repositories.emails,
  ),

  smsMessage: new SmsMessageService(
    repositories.smsMessages,
  ),

  announcement: new AnnouncementService(
    repositories.announcements,
  ),

  chatMessage: new ChatMessageService(
    repositories.chatMessages,
  ),

  feedback: new FeedbackService(
    repositories.feedback,
  ),

  securityPolicy: new SecurityPolicyService(
    repositories.securityPolicies,
  ),

  accessRequest: new AccessRequestService(
    repositories.accessRequests,
  ),

  securityEvent: new SecurityEventService(
    repositories.securityEvents,
  ),

  loginSession: new LoginSessionService(
    repositories.loginSessions,
  ),

  securityIncident: new SecurityIncidentService(
    repositories.securityIncidents,
  ),

  integrationProvider: new IntegrationProviderService(
    repositories.integrationProviders,
  ),

  integration: new IntegrationService(
    repositories.integrations,
  ),

  integrationLog: new IntegrationLogService(
    repositories.integrationLogs,
  ),

  webhookEndpoint: new WebhookEndpointService(
    repositories.webhookEndpoints,
  ),

  integrationCredential: new IntegrationCredentialService(
    repositories.integrationCredentials,
  ),

  subscriptionPlan: new SubscriptionPlanService(
    repositories.subscriptionPlans,
  ),

  subscription: new SubscriptionService(
    repositories.subscriptions,
  ),

  billingInvoice: new BillingInvoiceService(
    repositories.billingInvoices,
  ),

  payment: new PaymentService(
    repositories.payments,
  ),

  usageRecord: new UsageRecordService(
    repositories.usageRecords,
  ),

  billingEngine: new BillingEngineService({
    subscriptions: repositories.subscriptions,
    plans: repositories.subscriptionPlans,
    invoices: repositories.billingInvoices,
    invoiceLines: repositories.billingInvoiceLines,
    payments: repositories.payments,
    usage: repositories.usageRecords,
    notifications: notificationService,
    accounts: repositories.accounts,
    postingEngine: postingEngineService,
  }),

  scheduledTask: new ScheduledTaskService(
    repositories.scheduledTasks,
  ),

  maintenanceLog: new MaintenanceLogService(
    repositories.maintenanceLogs,
  ),

  systemSetting: new SystemSettingService(
    repositories.systemSettings,
  ),

  backupJob: new BackupJobService(
    repositories.backupJobs,
  ),

  userActivityLog: new UserActivityLogService(
    repositories.userActivityLogs,
  ),

  report: new ReportService(
    repositories.reports,
  ),

  biDashboard: new BiDashboardService(
    repositories.biDashboards,
  ),

  query: new QueryService(
    repositories.queries,
  ),

  dataSource: new DataSourceService(
    repositories.dataSources,
  ),

  insight: new InsightService(
    repositories.insights,
  ),

};
