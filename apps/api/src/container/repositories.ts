import {
  UserRepository,
} from "../modules/auth/repositories/user.repository.js";

import {
  BranchRepository,
} from "../modules/auth/repositories/branch.repository.js";

import {
  CompanyRepository,
} from "../modules/auth/repositories/company.repository.js";

import {
  RoleRepository,
} from "../modules/auth/repositories/role.repository.js";

import {
  PermissionRepository,
} from "../modules/auth/repositories/permission.repository.js";

import {
  UserRoleRepository,
} from "../modules/auth/repositories/user-role.repository.js";

import {
  RolePermissionRepository,
} from "../modules/auth/repositories/role-permission.repository.js";

import {
  SessionRepository,
} from "../modules/auth/repositories/session.repository.js";

import {
  LoginAttemptRepository,
} from "../modules/auth/repositories/login-attempt.repository.js";

import {
  AuditLogRepository,
} from "../modules/auth/repositories/audit-log.repository.js";

import {
  AccountRepository,
} from "../modules/accounting/repositories/account.repository.js";

import {
  JournalEntryRepository,
} from "../modules/accounting/repositories/journal-entry.repository.js";

import {
  AccountBalanceRepository,
} from "../modules/accounting/repositories/account-balance.repository.js";

import {
  AccountingPeriodRepository,
} from "../modules/accounting/repositories/accounting-period.repository.js";

import {
  JournalReconciliationRepository,
} from "../modules/accounting/repositories/journal-reconciliation.repository.js";

import {
  OutstandingAccountRepository,
} from "../modules/accounting/repositories/outstanding-account.repository.js";

import {
  BudgetRepository,
  BudgetLineRepository,
} from "../modules/accounting/repositories/budget.repository.js";

import {
  CustomerRepository,
} from "../modules/sales/repositories/customer.repository.js";

import {
  InvoiceRepository,
} from "../modules/sales/repositories/invoice.repository.js";

import {
  QuoteRepository,
} from "../modules/sales/repositories/quote.repository.js";

import {
  ReceiptRepository,
} from "../modules/sales/repositories/receipt.repository.js";

import {
  SupplierRepository,
} from "../modules/purchasing/repositories/supplier.repository.js";

import {
  BillRepository,
} from "../modules/purchasing/repositories/bill.repository.js";

import {
  SupplierPaymentRepository,
} from "../modules/purchasing/repositories/supplier-payment.repository.js";

import {
  BankAccountRepository,
} from "../modules/banking/repositories/bank-account.repository.js";

import {
  BankTransactionRepository,
} from "../modules/banking/repositories/bank-transaction.repository.js";

import {
  BankTransferRepository,
} from "../modules/banking/repositories/bank-transfer.repository.js";

import {
  ReconciliationRepository,
} from "../modules/banking/repositories/reconciliation.repository.js";

import {
  PettyCashRepository,
} from "../modules/banking/repositories/petty-cash.repository.js";

import {
  PaymentScheduleRepository,
} from "../modules/banking/repositories/payment-schedule.repository.js";

import {
  BankStatementRepository,
} from "../modules/banking/repositories/bank-statement.repository.js";

import {
  BankRuleRepository,
} from "../modules/banking/repositories/bank-rule.repository.js";

import {
  EftPaymentRepository,
} from "../modules/banking/repositories/eft-payment.repository.js";

import {
  CashbookRepository,
} from "../modules/banking/repositories/cashbook.repository.js";

import {
  EmployeeRepository,
} from "../modules/payroll/repositories/employee.repository.js";

import {
  PayRunRepository,
  PaySlipRepository,
} from "../modules/payroll/repositories/pay-run.repository.js";

import {
  ProductCategoryRepository,
  ProductRepository,
  StockLevelRepository,
  StockMovementRepository,
  WarehouseRepository,
  ProductBatchRepository,
  SerialNumberRepository,
  StockCountRepository,
} from "../modules/inventory/repositories/product.repository.js";

import {
  SalesOrderRepository,
} from "../modules/sales/repositories/sales-order.repository.js";

import {
  CustomerGroupRepository,
} from "../modules/sales/repositories/customer-group.repository.js";

import {
  DeliveryNoteRepository,
} from "../modules/sales/repositories/delivery-note.repository.js";

import {
  CreditNoteRepository,
} from "../modules/sales/repositories/credit-note.repository.js";

import {
  DebitNoteRepository,
} from "../modules/sales/repositories/debit-note.repository.js";

import {
  CollectionRepository,
} from "../modules/sales/repositories/collection.repository.js";

import {
  CustomerCreditLimitRepository,
} from "../modules/sales/repositories/customer-credit-limit.repository.js";

import {
  SalesTargetRepository,
} from "../modules/sales/repositories/sales-target.repository.js";

import {
  PromotionRepository,
} from "../modules/sales/repositories/promotion.repository.js";

import {
  DiscountRepository,
} from "../modules/sales/repositories/discount.repository.js";

import {
  CustomerPricingRepository,
} from "../modules/sales/repositories/customer-pricing.repository.js";

import {
  SalesPerformanceRepository,
} from "../modules/sales/repositories/sales-performance.repository.js";

import {
  PurchaseOrderRepository,
} from "../modules/purchasing/repositories/purchase-order.repository.js";

import {
  VendorCreditRepository,
} from "../modules/purchasing/repositories/vendor-credit.repository.js";

import {
  ApprovalWorkflowRepository,
} from "../modules/purchasing/repositories/approval-workflow.repository.js";

import {
  PurchaseRequestRepository,
} from "../modules/purchasing/repositories/purchase-request.repository.js";

import {
  RfqRepository,
} from "../modules/purchasing/repositories/rfq.repository.js";

import {
  GoodsReceivedNoteRepository,
} from "../modules/purchasing/repositories/goods-received-note.repository.js";

import {
  SupplierEvaluationRepository,
} from "../modules/purchasing/repositories/supplier-evaluation.repository.js";

import {
  ContactRepository,
  LeadRepository,
  ActivityRepository,
} from "../modules/crm/repositories/crm.repository.js";

import {
  PipelineRepository,
  PipelineStageRepository,
  PipelineLeadRepository,
} from "../modules/crm/repositories/pipeline.repository.js";

import {
  CrmAccountRepository,
} from "../modules/crm/repositories/account.repository.js";

import {
  DealRepository,
} from "../modules/crm/repositories/deal.repository.js";

import {
  InteractionRepository,
} from "../modules/crm/repositories/interaction.repository.js";

import {
  SegmentRepository,
} from "../modules/crm/repositories/segment.repository.js";

import {
  CampaignRepository,
} from "../modules/crm/repositories/campaign.repository.js";

import {
  FixedAssetRepository,
} from "../modules/finance/repositories/fixed-asset.repository.js";

import {
  DepreciationScheduleRepository,
} from "../modules/finance/repositories/depreciation-schedule.repository.js";

import {
  TaxReturnRepository,
} from "../modules/finance/repositories/tax.repository.js";

import {
  AssetCategoryRepository,
} from "../modules/finance/repositories/asset-category.repository.js";

import {
  AssetTransferRepository,
} from "../modules/finance/repositories/asset-transfer.repository.js";

import {
  AssetDisposalRepository,
} from "../modules/finance/repositories/asset-disposal.repository.js";

import {
  AssetMaintenanceRepository,
} from "../modules/finance/repositories/asset-maintenance.repository.js";

import {
  AssetValuationRepository,
} from "../modules/finance/repositories/asset-valuation.repository.js";

import {
  IrcRepository,
} from "../modules/compliance/repositories/irc.repository.js";

import {
  WhtRepository,
} from "../modules/compliance/repositories/wht.repository.js";

import {
  AnnualReturnRepository,
} from "../modules/compliance/repositories/annual-return.repository.js";

import {
  SwtBracketRepository,
} from "../modules/payroll/repositories/swt-bracket.repository.js";

import {
  SuperFundRepository,
  EmployeeSuperFundRepository,
} from "../modules/payroll/repositories/super-fund.repository.js";

import {
  ExchangeRateRepository,
} from "../modules/finance/repositories/exchange-rate.repository.js";

import {
  LeaveRequestRepository,
} from "../modules/payroll/repositories/leave-request.repository.js";

import {
  TimesheetRepository,
} from "../modules/payroll/repositories/timesheet.repository.js";

import {
  OvertimeRepository,
} from "../modules/payroll/repositories/overtime.repository.js";

import {
  AllowanceRepository,
} from "../modules/payroll/repositories/allowance.repository.js";

import {
  DeductionRepository,
} from "../modules/payroll/repositories/deduction.repository.js";

import {
  LoanRepository,
} from "../modules/payroll/repositories/loan.repository.js";

import {
  AdvanceRepository,
} from "../modules/payroll/repositories/advance.repository.js";

import {
  AttendanceRepository,
} from "../modules/payroll/repositories/attendance.repository.js";

import {
  PerformanceReviewRepository,
} from "../modules/payroll/repositories/performance-review.repository.js";

import {
  JobPostingRepository,
  CandidateRepository,
} from "../modules/payroll/repositories/recruitment.repository.js";

import {
  TrainingCourseRepository,
  EmployeeTrainingRepository,
} from "../modules/payroll/repositories/training.repository.js";

import {
  EmployeeContractRepository,
} from "../modules/payroll/repositories/employee-contract.repository.js";

import {
  EmployeeAssetRepository,
} from "../modules/payroll/repositories/employee-asset.repository.js";

import {
  DocumentFolderRepository,
} from "../modules/documents/repositories/folder.repository.js";

import {
  DocumentTagRepository,
} from "../modules/documents/repositories/tag.repository.js";

import {
  DocumentRepository,
} from "../modules/documents/repositories/document.repository.js";

import {
  DocumentVersionRepository,
} from "../modules/documents/repositories/version.repository.js";

import {
  DocumentShareRepository,
} from "../modules/documents/repositories/share.repository.js";

import {
  WorkflowRepository,
} from "../modules/workflow/repositories/workflow.repository.js";

import {
  WorkflowStepRepository,
} from "../modules/workflow/repositories/step.repository.js";

import {
  WorkflowTransitionRepository,
} from "../modules/workflow/repositories/transition.repository.js";

import {
  WorkflowTriggerRepository,
} from "../modules/workflow/repositories/trigger.repository.js";

import {
  WorkflowApprovalRepository,
} from "../modules/workflow/repositories/approval.repository.js";

import {
  WorkflowRunRepository,
} from "../modules/workflow/repositories/workflow-run.repository.js";

import {
  EmailRepository,
} from "../modules/communications/repositories/email.repository.js";

import {
  SmsMessageRepository,
} from "../modules/communications/repositories/sms.repository.js";

import {
  AnnouncementRepository,
} from "../modules/communications/repositories/announcement.repository.js";

import {
  ChatMessageRepository,
} from "../modules/communications/repositories/chat.repository.js";

import {
  FeedbackRepository,
} from "../modules/communications/repositories/feedback.repository.js";

import {
  SecurityPolicyRepository,
} from "../modules/security/repositories/policy.repository.js";

import {
  AccessRequestRepository,
} from "../modules/security/repositories/access-request.repository.js";

import {
  SecurityEventRepository,
} from "../modules/security/repositories/event.repository.js";

import {
  LoginSessionRepository,
} from "../modules/security/repositories/session.repository.js";

import {
  SecurityIncidentRepository,
} from "../modules/security/repositories/incident.repository.js";

import {
  IntegrationProviderRepository,
} from "../modules/integrations/repositories/provider.repository.js";

import {
  IntegrationRepository,
} from "../modules/integrations/repositories/connection.repository.js";

import {
  IntegrationLogRepository,
} from "../modules/integrations/repositories/log.repository.js";

import {
  WebhookEndpointRepository,
} from "../modules/integrations/repositories/webhook.repository.js";

import {
  IntegrationCredentialRepository,
} from "../modules/integrations/repositories/credential.repository.js";

import {
  SubscriptionPlanRepository,
} from "../modules/subscriptions/repositories/plan.repository.js";

import {
  SubscriptionRepository,
} from "../modules/subscriptions/repositories/subscription.repository.js";

import {
  BillingInvoiceRepository,
} from "../modules/subscriptions/repositories/invoice.repository.js";

import {
  BillingInvoiceLineRepository,
} from "../modules/subscriptions/repositories/invoice-line.repository.js";

import {
  PaymentRepository,
} from "../modules/subscriptions/repositories/payment.repository.js";

import {
  UsageRecordRepository,
} from "../modules/subscriptions/repositories/usage.repository.js";

import {
  ScheduledTaskRepository,
} from "../modules/administration/repositories/scheduled-task.repository.js";

import {
  MaintenanceLogRepository,
} from "../modules/administration/repositories/maintenance.repository.js";

import {
  SystemSettingRepository,
} from "../modules/administration/repositories/setting.repository.js";

import {
  BackupJobRepository,
} from "../modules/administration/repositories/backup.repository.js";

import {
  UserActivityLogRepository,
} from "../modules/administration/repositories/activity.repository.js";

import {
  ReportRepository,
} from "../modules/aibi/repositories/report.repository.js";

import {
  BiDashboardRepository,
} from "../modules/aibi/repositories/dashboard.repository.js";

import {
  QueryRepository,
} from "../modules/aibi/repositories/query.repository.js";

import {
  DataSourceRepository,
} from "../modules/aibi/repositories/data-source.repository.js";

import {
  InsightRepository,
} from "../modules/aibi/repositories/insight.repository.js";

import {
  WorkOrderRepository,
} from "../modules/manufacturing/repositories/work-order.repository.js";

import {
  ProjectRepository,
  ProjectTaskRepository,
} from "../modules/projects/repositories/project.repository.js";

import {
  MilestoneRepository,
} from "../modules/projects/repositories/milestone.repository.js";

import {
  AssignmentRepository,
} from "../modules/projects/repositories/assignment.repository.js";

import {
  BudgetRepository as ProjectBudgetRepository,
} from "../modules/projects/repositories/budget.repository.js";

import {
  RiskRepository,
} from "../modules/projects/repositories/risk.repository.js";

import {
  TimesheetRepository as ProjectTimesheetRepository,
} from "../modules/projects/repositories/timesheet.repository.js";

import {
  NotificationRepository,
} from "../modules/notifications/repositories/notification.repository.js";

import {
  RecurringTemplateRepository,
} from "../modules/accounting/repositories/recurring-template.repository.js";

import {
  DepartmentRepository,
} from "../modules/org/index.js";

import {
  ApiKeyRepository,
} from "../modules/apikeys/index.js";

export const repositories = {

  budgets: new BudgetRepository(),

  budgetLines: new BudgetLineRepository(),

  users: new UserRepository(),

  branches: new BranchRepository(),

  companies: new CompanyRepository(),

  roles: new RoleRepository(),

  permissions: new PermissionRepository(),

  userRoles: new UserRoleRepository(),

  rolePermissions: new RolePermissionRepository(),

  sessions: new SessionRepository(),

  loginAttempts: new LoginAttemptRepository(),

  auditLogs: new AuditLogRepository(),

  accounts: new AccountRepository(),

  journalEntries: new JournalEntryRepository(),

  accountBalances: new AccountBalanceRepository(),

  accountingPeriods: new AccountingPeriodRepository(),

  journalReconciliation: new JournalReconciliationRepository(),

  outstandingAccount: new OutstandingAccountRepository(),

  customers: new CustomerRepository(),

  invoices: new InvoiceRepository(),

  quotes: new QuoteRepository(),

  receipts: new ReceiptRepository(),

  suppliers: new SupplierRepository(),

  bills: new BillRepository(),

  supplierPayments: new SupplierPaymentRepository(),

  bankAccounts: new BankAccountRepository(),

  bankTransactions: new BankTransactionRepository(),

  bankTransfers: new BankTransferRepository(),

  reconciliations: new ReconciliationRepository(),

  pettyCash: new PettyCashRepository(),

  paymentSchedules: new PaymentScheduleRepository(),

  bankStatements: new BankStatementRepository(),

  bankRules: new BankRuleRepository(),

  eftPayments: new EftPaymentRepository(),

  cashbookEntries: new CashbookRepository(),

  employees: new EmployeeRepository(),

  payRuns: new PayRunRepository(),

  paySlips: new PaySlipRepository(),

  productCategories: new ProductCategoryRepository(),

  products: new ProductRepository(),

  stockLevels: new StockLevelRepository(),

  stockMovements: new StockMovementRepository(),

  warehouses: new WarehouseRepository(),

  productBatches: new ProductBatchRepository(),

  serialNumbers: new SerialNumberRepository(),

  stockCounts: new StockCountRepository(),

  salesOrders: new SalesOrderRepository(),

  purchaseOrders: new PurchaseOrderRepository(),

  vendorCredits: new VendorCreditRepository(),

  contacts: new ContactRepository(),

  leads: new LeadRepository(),

  activities: new ActivityRepository(),

  fixedAssets: new FixedAssetRepository(),

  assetCategories: new AssetCategoryRepository(),

  assetTransfers: new AssetTransferRepository(),

  assetDisposals: new AssetDisposalRepository(),

  assetMaintenanceRecords: new AssetMaintenanceRepository(),

  assetValuations: new AssetValuationRepository(),

  taxReturns: new TaxReturnRepository(),

  exchangeRates: new ExchangeRateRepository(),

  leaveRequests: new LeaveRequestRepository(),

  timesheets: new TimesheetRepository(),

  overtime: new OvertimeRepository(),

  allowances: new AllowanceRepository(),

  deductions: new DeductionRepository(),

  loans: new LoanRepository(),

  advances: new AdvanceRepository(),

  workOrders: new WorkOrderRepository(),

  projects: new ProjectRepository(),

  projectTasks: new ProjectTaskRepository(),

  milestones: new MilestoneRepository(),

  assignments: new AssignmentRepository(),

  projectBudgets: new ProjectBudgetRepository(),

  risks: new RiskRepository(),

  projectTimesheets: new ProjectTimesheetRepository(),

  notifications: new NotificationRepository(),

  recurringTemplates: new RecurringTemplateRepository(),

  depreciationSchedules: new DepreciationScheduleRepository(),

  departments: new DepartmentRepository(),

  apiKeys: new ApiKeyRepository(),

  pipelines: new PipelineRepository(),
  pipelineStages: new PipelineStageRepository(),
  pipelineLeads: new PipelineLeadRepository(),

  crmAccounts: new CrmAccountRepository(),

  deals: new DealRepository(),

  interactions: new InteractionRepository(),

  segments: new SegmentRepository(),

  campaigns: new CampaignRepository(),

  customerGroups: new CustomerGroupRepository(),

  deliveryNotes: new DeliveryNoteRepository(),

  creditNotes: new CreditNoteRepository(),

  debitNotes: new DebitNoteRepository(),

  collections: new CollectionRepository(),

  customerCreditLimits: new CustomerCreditLimitRepository(),

  approvalWorkflows: new ApprovalWorkflowRepository(),

  salesTargets: new SalesTargetRepository(),

  promotions: new PromotionRepository(),

  discounts: new DiscountRepository(),

  customerPrices: new CustomerPricingRepository(),

  salesPerformance: new SalesPerformanceRepository(),

  purchaseRequests: new PurchaseRequestRepository(),

  rfqs: new RfqRepository(),

  goodsReceivedNotes: new GoodsReceivedNoteRepository(),

  supplierEvaluations: new SupplierEvaluationRepository(),

  ircTaxRecords: new IrcRepository(),

  whtRecords: new WhtRepository(),

  annualReturns: new AnnualReturnRepository(),

  swtBrackets: new SwtBracketRepository(),

  superFunds: new SuperFundRepository(),
  employeeSuperFunds: new EmployeeSuperFundRepository(),

  attendanceRecords: new AttendanceRepository(),

  performanceReviews: new PerformanceReviewRepository(),

  jobPostings: new JobPostingRepository(),
  candidates: new CandidateRepository(),

  trainingCourses: new TrainingCourseRepository(),
  employeeTrainings: new EmployeeTrainingRepository(),

  employeeContracts: new EmployeeContractRepository(),

  employeeAssets: new EmployeeAssetRepository(),

  documentFolders: new DocumentFolderRepository(),
  documentTags: new DocumentTagRepository(),
  documents: new DocumentRepository(),
  documentVersions: new DocumentVersionRepository(),
  documentShares: new DocumentShareRepository(),

  workflows: new WorkflowRepository(),
  workflowSteps: new WorkflowStepRepository(),
  workflowTransitions: new WorkflowTransitionRepository(),
  workflowTriggers: new WorkflowTriggerRepository(),
  workflowApprovals: new WorkflowApprovalRepository(),
  workflowRuns: new WorkflowRunRepository(),

  emails: new EmailRepository(),
  smsMessages: new SmsMessageRepository(),
  announcements: new AnnouncementRepository(),
  chatMessages: new ChatMessageRepository(),
  feedback: new FeedbackRepository(),

  securityPolicies: new SecurityPolicyRepository(),
  accessRequests: new AccessRequestRepository(),
  securityEvents: new SecurityEventRepository(),
  loginSessions: new LoginSessionRepository(),
  securityIncidents: new SecurityIncidentRepository(),

  integrationProviders: new IntegrationProviderRepository(),
  integrations: new IntegrationRepository(),
  integrationLogs: new IntegrationLogRepository(),
  webhookEndpoints: new WebhookEndpointRepository(),
  integrationCredentials: new IntegrationCredentialRepository(),

  subscriptionPlans: new SubscriptionPlanRepository(),
  subscriptions: new SubscriptionRepository(),
  billingInvoices: new BillingInvoiceRepository(),
  billingInvoiceLines: new BillingInvoiceLineRepository(),
  payments: new PaymentRepository(),
  usageRecords: new UsageRecordRepository(),

  scheduledTasks: new ScheduledTaskRepository(),
  maintenanceLogs: new MaintenanceLogRepository(),
  systemSettings: new SystemSettingRepository(),
  backupJobs: new BackupJobRepository(),
  userActivityLogs: new UserActivityLogRepository(),

  reports: new ReportRepository(),
  biDashboards: new BiDashboardRepository(),
  queries: new QueryRepository(),
  dataSources: new DataSourceRepository(),
  insights: new InsightRepository(),

};
