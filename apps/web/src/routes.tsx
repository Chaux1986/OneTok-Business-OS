import { lazy, Suspense } from "react";
import { Routes, Route, Navigate, Outlet } from "react-router-dom";
import { useAuth } from "./contexts/auth-context.js";
import { ErrorBoundary } from "./components/error-boundary.js";

const LoginPage = lazy(() => import("./pages/login.js").then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() => import("./pages/register.js").then((m) => ({ default: m.RegisterPage })));
const ForgotPasswordPage = lazy(() => import("./pages/forgot-password.js").then((m) => ({ default: m.ForgotPasswordPage })));
const ResetPasswordPage = lazy(() => import("./pages/reset-password.js").then((m) => ({ default: m.ResetPasswordPage })));
const AcceptInvitePage = lazy(() => import("./pages/accept-invite.js").then((m) => ({ default: m.AcceptInvitePage })));
const DashboardLayout = lazy(() => import("./layouts/dashboard-layout.js").then((m) => ({ default: m.DashboardLayout })));
const DashboardPage = lazy(() => import("./pages/dashboard.js").then((m) => ({ default: m.DashboardPage })));
const ExecutiveDashboardPage = lazy(() => import("./pages/executive-dashboard.js").then((m) => ({ default: m.ExecutiveDashboardPage })));
const FinancialDashboardPage = lazy(() => import("./pages/financial-dashboard.js").then((m) => ({ default: m.FinancialDashboardPage })));
const SalesDashboardPage = lazy(() => import("./pages/sales-dashboard.js").then((m) => ({ default: m.SalesDashboardPage })));
const ExpenseDashboardPage = lazy(() => import("./pages/expense-dashboard.js").then((m) => ({ default: m.ExpenseDashboardPage })));
const CashFlowDashboardPage = lazy(() => import("./pages/cash-flow-dashboard.js").then((m) => ({ default: m.CashFlowDashboardPage })));
const ComplianceDashboardPage = lazy(() => import("./pages/compliance-dashboard.js").then((m) => ({ default: m.ComplianceDashboardPage })));
const AiInsightsDashboardPage = lazy(() => import("./pages/ai-insights-dashboard.js").then((m) => ({ default: m.AiInsightsDashboardPage })));
const KpiDashboardPage = lazy(() => import("./pages/kpi-dashboard.js").then((m) => ({ default: m.KpiDashboardPage })));
const BusinessHealthScorePage = lazy(() => import("./pages/business-health-score.js").then((m) => ({ default: m.BusinessHealthScorePage })));
const BranchesPage = lazy(() => import("./pages/branches.js").then((m) => ({ default: m.BranchesPage })));
const UsersPage = lazy(() => import("./pages/users.js").then((m) => ({ default: m.UsersPage })));
const RolesPage = lazy(() => import("./pages/roles.js").then((m) => ({ default: m.RolesPage })));
const PermissionsPage = lazy(() => import("./pages/permissions.js").then((m) => ({ default: m.PermissionsPage })));
const SessionsPage = lazy(() => import("./pages/sessions.js").then((m) => ({ default: m.SessionsPage })));
const AuditPage = lazy(() => import("./pages/audit.js").then((m) => ({ default: m.AuditPage })));
const CompanyPage = lazy(() => import("./pages/company.js").then((m) => ({ default: m.CompanyPage })));
const InvitePage = lazy(() => import("./pages/invite.js").then((m) => ({ default: m.InvitePage })));
const ChartOfAccountsPage = lazy(() => import("./pages/chart-of-accounts.js").then((m) => ({ default: m.ChartOfAccountsPage })));
const JournalEntriesPage = lazy(() => import("./pages/journal-entries.js").then((m) => ({ default: m.JournalEntriesPage })));
const TrialBalancePage = lazy(() => import("./pages/trial-balance.js").then((m) => ({ default: m.TrialBalancePage })));
const ProfitAndLossPage = lazy(() => import("./pages/profit-and-loss.js").then((m) => ({ default: m.ProfitAndLossPage })));
const BalanceSheetPage = lazy(() => import("./pages/balance-sheet.js").then((m) => ({ default: m.BalanceSheetPage })));
const CustomersPage = lazy(() => import("./pages/customers.js").then((m) => ({ default: m.CustomersPage })));
const CustomerDetailPage = lazy(() => import("./pages/customer-detail.js").then((m) => ({ default: m.CustomerDetailPage })));
const InvoicesPage = lazy(() => import("./pages/invoices.js").then((m) => ({ default: m.InvoicesPage })));
const InvoiceDetailPage = lazy(() => import("./pages/invoice-detail.js").then((m) => ({ default: m.InvoiceDetailPage })));
const SuppliersPage = lazy(() => import("./pages/suppliers.js").then((m) => ({ default: m.SuppliersPage })));
const SupplierDetailPage = lazy(() => import("./pages/supplier-detail.js").then((m) => ({ default: m.SupplierDetailPage })));
const BillsPage = lazy(() => import("./pages/bills.js").then((m) => ({ default: m.BillsPage })));
const BankAccountsPage = lazy(() => import("./pages/bank-accounts.js").then((m) => ({ default: m.BankAccountsPage })));
const BankAccountDetailPage = lazy(() => import("./pages/bank-account-detail.js").then((m) => ({ default: m.BankAccountDetailPage })));
const EmployeesPage = lazy(() => import("./pages/employees.js").then((m) => ({ default: m.EmployeesPage })));
const EmployeeDetailPage = lazy(() => import("./pages/employee-detail.js").then((m) => ({ default: m.EmployeeDetailPage })));
const PayRunsPage = lazy(() => import("./pages/pay-runs.js").then((m) => ({ default: m.PayRunsPage })));
const PayRunDetailPage = lazy(() => import("./pages/pay-run-detail.js").then((m) => ({ default: m.PayRunDetailPage })));
const PaySlipDetailPage = lazy(() => import("./pages/pay-slip-detail.js").then((m) => ({ default: m.PaySlipDetailPage })));
const ProductsPage = lazy(() => import("./pages/products.js").then((m) => ({ default: m.ProductsPage })));
const ProductDetailPage = lazy(() => import("./pages/product-detail.js").then((m) => ({ default: m.ProductDetailPage })));
const QuotesPage = lazy(() => import("./pages/quotes.js").then((m) => ({ default: m.QuotesPage })));
const QuoteDetailPage = lazy(() => import("./pages/quote-detail.js").then((m) => ({ default: m.QuoteDetailPage })));
const ReceiptsPage = lazy(() => import("./pages/receipts.js").then((m) => ({ default: m.ReceiptsPage })));
const ReceiptDetailPage = lazy(() => import("./pages/receipt-detail.js").then((m) => ({ default: m.ReceiptDetailPage })));
const SalesOrdersPage = lazy(() => import("./pages/sales-orders.js").then((m) => ({ default: m.SalesOrdersPage })));
const SalesOrderDetailPage = lazy(() => import("./pages/sales-order-detail.js").then((m) => ({ default: m.SalesOrderDetailPage })));
const PurchaseOrdersPage = lazy(() => import("./pages/purchase-orders.js").then((m) => ({ default: m.PurchaseOrdersPage })));
const PurchaseOrderDetailPage = lazy(() => import("./pages/purchase-order-detail.js").then((m) => ({ default: m.PurchaseOrderDetailPage })));
const SupplierPaymentsPage = lazy(() => import("./pages/supplier-payments.js").then((m) => ({ default: m.SupplierPaymentsPage })));
const SupplierPaymentDetailPage = lazy(() => import("./pages/supplier-payment-detail.js").then((m) => ({ default: m.SupplierPaymentDetailPage })));
const ContactsPage = lazy(() => import("./pages/contacts.js").then((m) => ({ default: m.ContactsPage })));
const ContactDetailPage = lazy(() => import("./pages/contact-detail.js").then((m) => ({ default: m.ContactDetailPage })));
const CustomerGroupsPage = lazy(() => import("./pages/customer-groups.js").then((m) => ({ default: m.CustomerGroupsPage })));
const CollectionsPage = lazy(() => import("./pages/collections.js").then((m) => ({ default: m.CollectionsPage })));
const DeliveryNotesPage = lazy(() => import("./pages/delivery-notes.js").then((m) => ({ default: m.DeliveryNotesPage })));
const DeliveryNoteDetailPage = lazy(() => import("./pages/delivery-note-detail.js").then((m) => ({ default: m.DeliveryNoteDetailPage })));
const CreditNotesPage = lazy(() => import("./pages/credit-notes.js").then((m) => ({ default: m.CreditNotesPage })));
const DebitNotesPage = lazy(() => import("./pages/debit-notes.js").then((m) => ({ default: m.DebitNotesPage })));
const LeadsPage = lazy(() => import("./pages/leads.js").then((m) => ({ default: m.LeadsPage })));
const LeadDetailPage = lazy(() => import("./pages/lead-detail.js").then((m) => ({ default: m.LeadDetailPage })));
const FixedAssetsPage = lazy(() => import("./pages/fixed-assets.js").then((m) => ({ default: m.FixedAssetsPage })));
const FixedAssetDetailPage = lazy(() => import("./pages/fixed-asset-detail.js").then((m) => ({ default: m.FixedAssetDetailPage })));
const TaxReturnsPage = lazy(() => import("./pages/tax-returns.js").then((m) => ({ default: m.TaxReturnsPage })));
const TaxReturnDetailPage = lazy(() => import("./pages/tax-return-detail.js").then((m) => ({ default: m.TaxReturnDetailPage })));
const LeaveRequestsPage = lazy(() => import("./pages/leave-requests.js").then((m) => ({ default: m.LeaveRequestsPage })));
const WorkOrdersPage = lazy(() => import("./pages/work-orders.js").then((m) => ({ default: m.WorkOrdersPage })));
const WorkOrderDetailPage = lazy(() => import("./pages/work-order-detail.js").then((m) => ({ default: m.WorkOrderDetailPage })));
const ProjectsPage = lazy(() => import("./pages/projects.js").then((m) => ({ default: m.ProjectsPage })));
const ProjectDetailPage = lazy(() => import("./pages/project-detail.js").then((m) => ({ default: m.ProjectDetailPage })));
const ProjectMilestonesPage = lazy(() => import("./pages/project-milestones.js").then((m) => ({ default: m.ProjectMilestonesPage })));
const ProjectAssignmentsPage = lazy(() => import("./pages/project-assignments.js").then((m) => ({ default: m.ProjectAssignmentsPage })));
const ProjectBudgetsPage = lazy(() => import("./pages/project-budgets.js").then((m) => ({ default: m.ProjectBudgetsPage })));
const ProjectRisksPage = lazy(() => import("./pages/project-risks.js").then((m) => ({ default: m.ProjectRisksPage })));
const ProjectTimesheetsPage = lazy(() => import("./pages/project-timesheets.js").then((m) => ({ default: m.ProjectTimesheetsPage })));
const CrmAccountsPage = lazy(() => import("./pages/crm-accounts.js").then((m) => ({ default: m.CrmAccountsPage })));
const DealsPage = lazy(() => import("./pages/deals.js").then((m) => ({ default: m.DealsPage })));
const InteractionsPage = lazy(() => import("./pages/interactions.js").then((m) => ({ default: m.InteractionsPage })));
const SegmentsPage = lazy(() => import("./pages/segments.js").then((m) => ({ default: m.SegmentsPage })));
const CampaignsPage = lazy(() => import("./pages/campaigns.js").then((m) => ({ default: m.CampaignsPage })));
const DocumentFoldersPage = lazy(() => import("./pages/document-folders.js").then((m) => ({ default: m.DocumentFoldersPage })));
const DocumentTagsPage = lazy(() => import("./pages/document-tags.js").then((m) => ({ default: m.DocumentTagsPage })));
const DocumentsPage = lazy(() => import("./pages/documents.js").then((m) => ({ default: m.DocumentsPage })));
const DocumentVersionsPage = lazy(() => import("./pages/document-versions.js").then((m) => ({ default: m.DocumentVersionsPage })));
const DocumentSharesPage = lazy(() => import("./pages/document-shares.js").then((m) => ({ default: m.DocumentSharesPage })));
const WorkflowsPage = lazy(() => import("./pages/workflows.js").then((m) => ({ default: m.WorkflowsPage })));
const WorkflowStepsPage = lazy(() => import("./pages/workflow-steps.js").then((m) => ({ default: m.WorkflowStepsPage })));
const WorkflowTransitionsPage = lazy(() => import("./pages/workflow-transitions.js").then((m) => ({ default: m.WorkflowTransitionsPage })));
const WorkflowTriggersPage = lazy(() => import("./pages/workflow-triggers.js").then((m) => ({ default: m.WorkflowTriggersPage })));
const WorkflowApprovalsPage = lazy(() => import("./pages/workflow-approvals.js").then((m) => ({ default: m.WorkflowApprovalsPage })));
const EmailsPage = lazy(() => import("./pages/emails.js").then((m) => ({ default: m.EmailsPage })));
const SmsMessagesPage = lazy(() => import("./pages/sms-messages.js").then((m) => ({ default: m.SmsMessagesPage })));
const AnnouncementsPage = lazy(() => import("./pages/announcements.js").then((m) => ({ default: m.AnnouncementsPage })));
const ChatMessagesPage = lazy(() => import("./pages/chat-messages.js").then((m) => ({ default: m.ChatMessagesPage })));
const FeedbackPage = lazy(() => import("./pages/feedback.js").then((m) => ({ default: m.FeedbackPage })));
const SecurityPoliciesPage = lazy(() => import("./pages/security-policies.js").then((m) => ({ default: m.SecurityPoliciesPage })));
const AccessRequestsPage = lazy(() => import("./pages/access-requests.js").then((m) => ({ default: m.AccessRequestsPage })));
const SecurityEventsPage = lazy(() => import("./pages/security-events.js").then((m) => ({ default: m.SecurityEventsPage })));
const LoginSessionsPage = lazy(() => import("./pages/login-sessions.js").then((m) => ({ default: m.LoginSessionsPage })));
const SecurityIncidentsPage = lazy(() => import("./pages/security-incidents.js").then((m) => ({ default: m.SecurityIncidentsPage })));
const IntegrationProvidersPage = lazy(() => import("./pages/integration-providers.js").then((m) => ({ default: m.IntegrationProvidersPage })));
const IntegrationsPage = lazy(() => import("./pages/integrations.js").then((m) => ({ default: m.IntegrationsPage })));
const IntegrationLogsPage = lazy(() => import("./pages/integration-logs.js").then((m) => ({ default: m.IntegrationLogsPage })));
const WebhookEndpointsPage = lazy(() => import("./pages/webhook-endpoints.js").then((m) => ({ default: m.WebhookEndpointsPage })));
const IntegrationCredentialsPage = lazy(() => import("./pages/integration-credentials.js").then((m) => ({ default: m.IntegrationCredentialsPage })));
const SubscriptionPlansPage = lazy(() => import("./pages/subscription-plans.js").then((m) => ({ default: m.SubscriptionPlansPage })));
const SubscriptionsPage = lazy(() => import("./pages/subscriptions.js").then((m) => ({ default: m.SubscriptionsPage })));
const BillingInvoicesPage = lazy(() => import("./pages/billing-invoices.js").then((m) => ({ default: m.BillingInvoicesPage })));
const PaymentsPage = lazy(() => import("./pages/payments.js").then((m) => ({ default: m.PaymentsPage })));
const UsageRecordsPage = lazy(() => import("./pages/usage-records.js").then((m) => ({ default: m.UsageRecordsPage })));
const ScheduledTasksPage = lazy(() => import("./pages/scheduled-tasks.js").then((m) => ({ default: m.ScheduledTasksPage })));
const MaintenanceLogsPage = lazy(() => import("./pages/maintenance-logs.js").then((m) => ({ default: m.MaintenanceLogsPage })));
const SystemSettingsPage = lazy(() => import("./pages/system-settings.js").then((m) => ({ default: m.SystemSettingsPage })));
const BackupJobsPage = lazy(() => import("./pages/backup-jobs.js").then((m) => ({ default: m.BackupJobsPage })));
const UserActivityLogsPage = lazy(() => import("./pages/user-activity-logs.js").then((m) => ({ default: m.UserActivityLogsPage })));
const ReportsPage = lazy(() => import("./pages/reports.js").then((m) => ({ default: m.ReportsPage })));
const BiDashboardsPage = lazy(() => import("./pages/bi-dashboards.js").then((m) => ({ default: m.BiDashboardsPage })));
const QueriesPage = lazy(() => import("./pages/queries.js").then((m) => ({ default: m.QueriesPage })));
const DataSourcesPage = lazy(() => import("./pages/data-sources.js").then((m) => ({ default: m.DataSourcesPage })));
const InsightsPage = lazy(() => import("./pages/insights.js").then((m) => ({ default: m.InsightsPage })));
const SettingsPage = lazy(() => import("./pages/settings.js").then((m) => ({ default: m.SettingsPage })));
const ImportPage = lazy(() => import("./pages/import-page.js").then((m) => ({ default: m.ImportPage })));
const BillDetailPage = lazy(() => import("./pages/bill-detail.js").then((m) => ({ default: m.BillDetailPage })));
const AgedReceivablesPage = lazy(() => import("./pages/aged-receivables.js").then((m) => ({ default: m.AgedReceivablesPage })));
const AgedPayablesPage = lazy(() => import("./pages/aged-payables.js").then((m) => ({ default: m.AgedPayablesPage })));
const CustomerStatementsPage = lazy(() => import("./pages/customer-statements.js").then((m) => ({ default: m.CustomerStatementsPage })));
const SupplierStatementsPage = lazy(() => import("./pages/supplier-statements.js").then((m) => ({ default: m.SupplierStatementsPage })));
const BudgetsPage = lazy(() => import("./pages/budgets.js").then((m) => ({ default: m.BudgetsPage })));
const BudgetDetailPage = lazy(() => import("./pages/budget-detail.js").then((m) => ({ default: m.BudgetDetailPage })));
const GeneralLedgerPage = lazy(() => import("./pages/general-ledger.js").then((m) => ({ default: m.GeneralLedgerPage })));
const RetainedEarningsPage = lazy(() => import("./pages/retained-earnings.js").then((m) => ({ default: m.RetainedEarningsPage })));
const EquityReportsPage = lazy(() => import("./pages/equity-reports.js").then((m) => ({ default: m.EquityReportsPage })));
const FinancialRatiosPage = lazy(() => import("./pages/financial-ratios.js").then((m) => ({ default: m.FinancialRatiosPage })));
const ForecastsPage = lazy(() => import("./pages/forecasts.js").then((m) => ({ default: m.ForecastsPage })));
const CostCentersPage = lazy(() => import("./pages/cost-centers.js").then((m) => ({ default: m.CostCentersPage })));
const ProfitCentersPage = lazy(() => import("./pages/profit-centers.js").then((m) => ({ default: m.ProfitCentersPage })));
const ConsolidatedFinancialsPage = lazy(() => import("./pages/consolidated-financials.js").then((m) => ({ default: m.ConsolidatedFinancialsPage })));
const WarehousesPage = lazy(() => import("./pages/warehouses.js").then((m) => ({ default: m.WarehousesPage })));
const PipelinePage = lazy(() => import("./pages/pipeline.js").then((m) => ({ default: m.PipelinePage })));
const TimesheetsPage = lazy(() => import("./pages/timesheets.js").then((m) => ({ default: m.TimesheetsPage })));
const StockTransfersPage = lazy(() => import("./pages/stock-transfers.js").then((m) => ({ default: m.StockTransfersPage })));
const BudgetVsActualPage = lazy(() => import("./pages/budget-vs-actual.js").then((m) => ({ default: m.BudgetVsActualPage })));
const CashFlowPage = lazy(() => import("./pages/cash-flow.js").then((m) => ({ default: m.CashFlowPage })));
const RecurringTemplatesPage = lazy(() => import("./pages/recurring-templates.js").then((m) => ({ default: m.RecurringTemplatesPage })));
const RecurringTemplateDetailPage = lazy(() => import("./pages/recurring-template-detail.js").then((m) => ({ default: m.RecurringTemplateDetailPage })));
const ExchangeRatesPage = lazy(() => import("./pages/exchange-rates.js").then((m) => ({ default: m.ExchangeRatesPage })));
const ReconciliationsPage = lazy(() => import("./pages/reconciliations.js").then((m) => ({ default: m.ReconciliationsPage })));
const StockLevelsPage = lazy(() => import("./pages/stock-levels.js").then((m) => ({ default: m.StockLevelsPage })));
const ProductCategoriesPage = lazy(() => import("./pages/product-categories.js").then((m) => ({ default: m.ProductCategoriesPage })));
const ProductBatchesPage = lazy(() => import("./pages/product-batches.js").then((m) => ({ default: m.ProductBatchesPage })));
const SerialNumbersPage = lazy(() => import("./pages/serial-numbers.js").then((m) => ({ default: m.SerialNumbersPage })));
const StockCountsPage = lazy(() => import("./pages/stock-counts.js").then((m) => ({ default: m.StockCountsPage })));
const PeriodsPage = lazy(() => import("./pages/periods.js").then((m) => ({ default: m.PeriodsPage })));
const ActivitiesPage = lazy(() => import("./pages/activities.js").then((m) => ({ default: m.ActivitiesPage })));
const ReconciliationDetailPage = lazy(() => import("./pages/reconciliation-detail.js").then((m) => ({ default: m.ReconciliationDetailPage })));
const BankTransfersPage = lazy(() => import("./pages/bank-transfers.js").then((m) => ({ default: m.BankTransfersPage })));
const BankTransferDetailPage = lazy(() => import("./pages/bank-transfer-detail.js").then((m) => ({ default: m.BankTransferDetailPage })));
const LowStockReportPage = lazy(() => import("./pages/low-stock-report.js").then((m) => ({ default: m.LowStockReportPage })));
const InventoryValuationPage = lazy(() => import("./pages/inventory-valuation.js").then((m) => ({ default: m.InventoryValuationPage })));
const AccountDetailPage = lazy(() => import("./pages/account-detail.js").then((m) => ({ default: m.AccountDetailPage })));
const JournalEntryDetailPage = lazy(() => import("./pages/journal-entry-detail.js").then((m) => ({ default: m.JournalEntryDetailPage })));
const DepartmentsPage = lazy(() => import("./pages/departments.js").then((m) => ({ default: m.DepartmentsPage })));
const ApiKeysPage = lazy(() => import("./pages/api-keys.js").then((m) => ({ default: m.ApiKeysPage })));
const NotificationsPage = lazy(() => import("./pages/notifications-page.js").then((m) => ({ default: m.NotificationsPage })));
const BankStatementsPage = lazy(() => import("./pages/bank-statements.js").then((m) => ({ default: m.BankStatementsPage })));
const BankStatementDetailPage = lazy(() => import("./pages/bank-statement-detail.js").then((m) => ({ default: m.BankStatementDetailPage })));
const BankRulesPage = lazy(() => import("./pages/bank-rules.js").then((m) => ({ default: m.BankRulesPage })));
const EftPaymentsPage = lazy(() => import("./pages/eft-payments.js").then((m) => ({ default: m.EftPaymentsPage })));
const CashbookPage = lazy(() => import("./pages/cashbook.js").then((m) => ({ default: m.CashbookPage })));
const PettyCashPage = lazy(() => import("./pages/petty-cash.js").then((m) => ({ default: m.PettyCashPage })));
const PaymentSchedulesPage = lazy(() => import("./pages/payment-schedules.js").then((m) => ({ default: m.PaymentSchedulesPage })));
const CustomerCreditLimitsPage = lazy(() => import("./pages/customer-credit-limits.js").then((m) => ({ default: m.CustomerCreditLimitsPage })));
const VendorCreditsPage = lazy(() => import("./pages/vendor-credits.js").then((m) => ({ default: m.VendorCreditsPage })));
const ApprovalWorkflowsPage = lazy(() => import("./pages/approval-workflows.js").then((m) => ({ default: m.ApprovalWorkflowsPage })));
const SalesTargetsPage = lazy(() => import("./pages/sales-targets.js").then((m) => ({ default: m.SalesTargetsPage })));
const PromotionsPage = lazy(() => import("./pages/promotions.js").then((m) => ({ default: m.PromotionsPage })));
const DiscountsPage = lazy(() => import("./pages/discounts.js").then((m) => ({ default: m.DiscountsPage })));
const CustomerPricingPage = lazy(() => import("./pages/customer-pricing.js").then((m) => ({ default: m.CustomerPricingPage })));
const SalesPerformancePage = lazy(() => import("./pages/sales-performance.js").then((m) => ({ default: m.SalesPerformancePage })));
const PurchaseRequestsPage = lazy(() => import("./pages/purchase-requests.js").then((m) => ({ default: m.PurchaseRequestsPage })));
const RfqsPage = lazy(() => import("./pages/rfqs.js").then((m) => ({ default: m.RfqsPage })));
const GoodsReceivedNotesPage = lazy(() => import("./pages/goods-received-notes.js").then((m) => ({ default: m.GoodsReceivedNotesPage })));
const SupplierEvaluationsPage = lazy(() => import("./pages/supplier-evaluations.js").then((m) => ({ default: m.SupplierEvaluationsPage })));
const OvertimePage = lazy(() => import("./pages/overtime.js").then((m) => ({ default: m.OvertimePage })));
const AllowancesPage = lazy(() => import("./pages/allowances.js").then((m) => ({ default: m.AllowancesPage })));
const DeductionsPage = lazy(() => import("./pages/deductions.js").then((m) => ({ default: m.DeductionsPage })));
const LoansPage = lazy(() => import("./pages/loans.js").then((m) => ({ default: m.LoansPage })));
const AdvancesPage = lazy(() => import("./pages/advances.js").then((m) => ({ default: m.AdvancesPage })));
const PayrollJournalPage = lazy(() => import("./pages/payroll-journal.js").then((m) => ({ default: m.PayrollJournalPage })));
const PayrollReportsPage = lazy(() => import("./pages/payroll-reports.js").then((m) => ({ default: m.PayrollReportsPage })));

const SwtBracketsPage = lazy(() => import("./pages/swt-brackets.js").then((m) => ({ default: m.SwtBracketsPage })));

const SuperFundsPage = lazy(() => import("./pages/super-funds.js").then((m) => ({ default: m.SuperFundsPage })));

const IrcTaxPage = lazy(() => import("./pages/irc-tax.js").then((m) => ({ default: m.IrcTaxPage })));

const WithholdingTaxPage = lazy(() => import("./pages/withholding-tax.js").then((m) => ({ default: m.WithholdingTaxPage })));

const AnnualReturnsPage = lazy(() => import("./pages/annual-returns.js").then((m) => ({ default: m.AnnualReturnsPage })));

const PayrollExportsPage = lazy(() => import("./pages/payroll-exports.js").then((m) => ({ default: m.PayrollExportsPage })));

const ComplianceReportsPage = lazy(() => import("./pages/compliance-reports.js").then((m) => ({ default: m.ComplianceReportsPage })));

const AttendancePage = lazy(() => import("./pages/attendance.js").then((m) => ({ default: m.AttendancePage })));

const PerformanceReviewsPage = lazy(() => import("./pages/performance-reviews.js").then((m) => ({ default: m.PerformanceReviewsPage })));

const JobPostingsPage = lazy(() => import("./pages/job-postings.js").then((m) => ({ default: m.JobPostingsPage })));

const CandidatesPage = lazy(() => import("./pages/candidates.js").then((m) => ({ default: m.CandidatesPage })));

const TrainingPage = lazy(() => import("./pages/training.js").then((m) => ({ default: m.TrainingPage })));

const EmployeeContractsPage = lazy(() => import("./pages/employee-contracts.js").then((m) => ({ default: m.EmployeeContractsPage })));

const EmployeeAssetsPage = lazy(() => import("./pages/employee-assets.js").then((m) => ({ default: m.EmployeeAssetsPage })));

const HrReportsPage = lazy(() => import("./pages/hr-reports.js").then((m) => ({ default: m.HrReportsPage })));

const AssetCategoriesPage = lazy(() => import("./pages/asset-categories.js").then((m) => ({ default: m.AssetCategoriesPage })));

const AssetTransfersPage = lazy(() => import("./pages/asset-transfers.js").then((m) => ({ default: m.AssetTransfersPage })));

const AssetDisposalsPage = lazy(() => import("./pages/asset-disposals.js").then((m) => ({ default: m.AssetDisposalsPage })));

const AssetMaintenancePage = lazy(() => import("./pages/asset-maintenance.js").then((m) => ({ default: m.AssetMaintenancePage })));

const AssetValuationsPage = lazy(() => import("./pages/asset-valuations.js").then((m) => ({ default: m.AssetValuationsPage })));

function PageSkeleton() {
  return (
    <div className="p-6 space-y-4">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="h-8 rounded-lg animate-pulse" style={{ width: `${70 + Math.random() * 30}%`, backgroundColor: "var(--color-surface-hover)" }} />
      ))}
    </div>
  );
}

function ProtectedRoute() {
  const { token, isBootstrapping } = useAuth();
  if (isBootstrapping) return <PageSkeleton />;
  if (!token) return <Navigate to="/login" replace />;
  return (
    <ErrorBoundary>
      <Suspense fallback={<PageSkeleton />}>
        <DashboardLayout />
      </Suspense>
    </ErrorBoundary>
  );
}

export function AppRoutes() {
  return (
    <ErrorBoundary>
      <Suspense fallback={
        <div className="min-h-screen bg-[#F7F2EB] flex items-center justify-center">
          <div className="flex flex-col items-center gap-3">
            <div className="w-8 h-8 border-2 border-[#D39A29] border-t-transparent rounded-full animate-spin" />
            <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>Loading...</p>
          </div>
        </div>
      }>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/accept-invite" element={<AcceptInvitePage />} />

          <Route path="/" element={<ProtectedRoute />}>
            <Route index element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><DashboardPage /></Suspense></ErrorBoundary>
            } />
            <Route path="dashboard/executive" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><ExecutiveDashboardPage /></Suspense></ErrorBoundary>
            } />
            <Route path="dashboard/financial" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><FinancialDashboardPage /></Suspense></ErrorBoundary>
            } />
            <Route path="dashboard/sales" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><SalesDashboardPage /></Suspense></ErrorBoundary>
            } />
            <Route path="dashboard/expense" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><ExpenseDashboardPage /></Suspense></ErrorBoundary>
            } />
            <Route path="dashboard/cash-flow" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><CashFlowDashboardPage /></Suspense></ErrorBoundary>
            } />
            <Route path="dashboard/compliance" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><ComplianceDashboardPage /></Suspense></ErrorBoundary>
            } />
            <Route path="dashboard/ai-insights" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><AiInsightsDashboardPage /></Suspense></ErrorBoundary>
            } />
            <Route path="dashboard/kpi" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><KpiDashboardPage /></Suspense></ErrorBoundary>
            } />
            <Route path="dashboard/health-score" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><BusinessHealthScorePage /></Suspense></ErrorBoundary>
            } />
            <Route path="branches" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><BranchesPage /></Suspense></ErrorBoundary>
            } />
            <Route path="users" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><UsersPage /></Suspense></ErrorBoundary>
            } />
            <Route path="roles" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><RolesPage /></Suspense></ErrorBoundary>
            } />
            <Route path="permissions" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><PermissionsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="sessions" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><SessionsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="audit" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><AuditPage /></Suspense></ErrorBoundary>
            } />
            <Route path="company" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><CompanyPage /></Suspense></ErrorBoundary>
            } />
            <Route path="invite" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><InvitePage /></Suspense></ErrorBoundary>
            } />
            <Route path="accounts" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><ChartOfAccountsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="accounts/:id" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><AccountDetailPage /></Suspense></ErrorBoundary>
            } />
            <Route path="journal" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><JournalEntriesPage /></Suspense></ErrorBoundary>
            } />
            <Route path="journal/:id" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><JournalEntryDetailPage /></Suspense></ErrorBoundary>
            } />
            <Route path="trial-balance" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><TrialBalancePage /></Suspense></ErrorBoundary>
            } />
            <Route path="balance-sheet" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><BalanceSheetPage /></Suspense></ErrorBoundary>
            } />
            <Route path="profit-and-loss" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><ProfitAndLossPage /></Suspense></ErrorBoundary>
            } />
            <Route path="aged-receivables" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><AgedReceivablesPage /></Suspense></ErrorBoundary>
            } />
            <Route path="aged-payables" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><AgedPayablesPage /></Suspense></ErrorBoundary>
            } />
            <Route path="cash-flow" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><CashFlowPage /></Suspense></ErrorBoundary>
            } />
            <Route path="budgets" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><BudgetsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="budgets/:id" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><BudgetDetailPage /></Suspense></ErrorBoundary>
            } />
            <Route path="budget-vs-actual" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><BudgetVsActualPage /></Suspense></ErrorBoundary>
            } />
            <Route path="customer-statements" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><CustomerStatementsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="supplier-statements" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><SupplierStatementsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="recurring-templates" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><RecurringTemplatesPage /></Suspense></ErrorBoundary>
            } />
            <Route path="recurring-templates/:id" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><RecurringTemplateDetailPage /></Suspense></ErrorBoundary>
            } />
            <Route path="customers" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><CustomersPage /></Suspense></ErrorBoundary>
            } />
            <Route path="customers/:id" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><CustomerDetailPage /></Suspense></ErrorBoundary>
            } />
            <Route path="invoices" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><InvoicesPage /></Suspense></ErrorBoundary>
            } />
            <Route path="invoices/:id" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><InvoiceDetailPage /></Suspense></ErrorBoundary>
            } />
            <Route path="quotes" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><QuotesPage /></Suspense></ErrorBoundary>
            } />
            <Route path="quotes/:id" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><QuoteDetailPage /></Suspense></ErrorBoundary>
            } />
            <Route path="delivery-notes" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><DeliveryNotesPage /></Suspense></ErrorBoundary>
            } />
            <Route path="delivery-notes/:id" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><DeliveryNoteDetailPage /></Suspense></ErrorBoundary>
            } />
            <Route path="credit-notes" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><CreditNotesPage /></Suspense></ErrorBoundary>
            } />
            <Route path="debit-notes" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><DebitNotesPage /></Suspense></ErrorBoundary>
            } />
            <Route path="collections" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><CollectionsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="customer-groups" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><CustomerGroupsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="suppliers" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><SuppliersPage /></Suspense></ErrorBoundary>
            } />
            <Route path="suppliers/:id" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><SupplierDetailPage /></Suspense></ErrorBoundary>
            } />
            <Route path="bills" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><BillsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="bills/:id" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><BillDetailPage /></Suspense></ErrorBoundary>
            } />
            <Route path="exchange-rates" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><ExchangeRatesPage /></Suspense></ErrorBoundary>
            } />
            <Route path="bank-accounts" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><BankAccountsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="bank-accounts/:id" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><BankAccountDetailPage /></Suspense></ErrorBoundary>
            } />
            <Route path="reconciliations" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><ReconciliationsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="reconciliations/:id" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><ReconciliationDetailPage /></Suspense></ErrorBoundary>
            } />
            <Route path="bank-transfers" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><BankTransfersPage /></Suspense></ErrorBoundary>
            } />
            <Route path="bank-transfers/:id" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><BankTransferDetailPage /></Suspense></ErrorBoundary>
            } />
            <Route path="bank-statements" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><BankStatementsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="bank-statements/:id" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><BankStatementDetailPage /></Suspense></ErrorBoundary>
            } />
            <Route path="bank-rules" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><BankRulesPage /></Suspense></ErrorBoundary>
            } />
            <Route path="eft-payments" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><EftPaymentsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="cashbook" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><CashbookPage /></Suspense></ErrorBoundary>
            } />
            <Route path="petty-cash" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><PettyCashPage /></Suspense></ErrorBoundary>
            } />
            <Route path="payment-schedules" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><PaymentSchedulesPage /></Suspense></ErrorBoundary>
            } />
            <Route path="stock-levels" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><StockLevelsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="product-categories" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><ProductCategoriesPage /></Suspense></ErrorBoundary>
            } />
            <Route path="product-batches" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><ProductBatchesPage /></Suspense></ErrorBoundary>
            } />
            <Route path="serial-numbers" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><SerialNumbersPage /></Suspense></ErrorBoundary>
            } />
            <Route path="stock-counts" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><StockCountsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="products/reports/low-stock" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><LowStockReportPage /></Suspense></ErrorBoundary>
            } />
            <Route path="products/reports/valuation" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><InventoryValuationPage /></Suspense></ErrorBoundary>
            } />
            <Route path="periods" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><PeriodsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="activities" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><ActivitiesPage /></Suspense></ErrorBoundary>
            } />
            <Route path="employees" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><EmployeesPage /></Suspense></ErrorBoundary>
            } />
            <Route path="employees/:id" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><EmployeeDetailPage /></Suspense></ErrorBoundary>
            } />
            <Route path="pay-runs" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><PayRunsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="pay-runs/:id" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><PayRunDetailPage /></Suspense></ErrorBoundary>
            } />
            <Route path="pay-slips/:id" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><PaySlipDetailPage /></Suspense></ErrorBoundary>
            } />
            <Route path="products" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><ProductsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="products/:id" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><ProductDetailPage /></Suspense></ErrorBoundary>
            } />
            <Route path="sales-orders" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><SalesOrdersPage /></Suspense></ErrorBoundary>
            } />
            <Route path="sales-orders/:id" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><SalesOrderDetailPage /></Suspense></ErrorBoundary>
            } />
            <Route path="receipts" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><ReceiptsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="receipts/:id" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><ReceiptDetailPage /></Suspense></ErrorBoundary>
            } />
            <Route path="purchase-orders" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><PurchaseOrdersPage /></Suspense></ErrorBoundary>
            } />
            <Route path="purchase-orders/:id" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><PurchaseOrderDetailPage /></Suspense></ErrorBoundary>
            } />
            <Route path="purchase-requests" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><PurchaseRequestsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="rfqs" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><RfqsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="goods-received-notes" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><GoodsReceivedNotesPage /></Suspense></ErrorBoundary>
            } />
            <Route path="supplier-evaluations" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><SupplierEvaluationsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="supplier-payments" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><SupplierPaymentsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="supplier-payments/:id" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><SupplierPaymentDetailPage /></Suspense></ErrorBoundary>
            } />
            <Route path="contacts" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><ContactsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="contacts/:id" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><ContactDetailPage /></Suspense></ErrorBoundary>
            } />
            <Route path="leads" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><LeadsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="leads/:id" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><LeadDetailPage /></Suspense></ErrorBoundary>
            } />
            <Route path="fixed-assets" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><FixedAssetsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="fixed-assets/:id" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><FixedAssetDetailPage /></Suspense></ErrorBoundary>
            } />
            <Route path="asset-categories" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><AssetCategoriesPage /></Suspense></ErrorBoundary>
            } />
            <Route path="asset-transfers" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><AssetTransfersPage /></Suspense></ErrorBoundary>
            } />
            <Route path="asset-disposals" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><AssetDisposalsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="asset-maintenance" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><AssetMaintenancePage /></Suspense></ErrorBoundary>
            } />
            <Route path="asset-valuations" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><AssetValuationsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="tax-returns" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><TaxReturnsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="tax-returns/:id" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><TaxReturnDetailPage /></Suspense></ErrorBoundary>
            } />
            <Route path="leave-requests" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><LeaveRequestsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="work-orders" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><WorkOrdersPage /></Suspense></ErrorBoundary>
            } />
            <Route path="work-orders/:id" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><WorkOrderDetailPage /></Suspense></ErrorBoundary>
            } />
            <Route path="projects" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><ProjectsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="projects/:id" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><ProjectDetailPage /></Suspense></ErrorBoundary>
            } />
            <Route path="project-milestones" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><ProjectMilestonesPage /></Suspense></ErrorBoundary>
            } />
            <Route path="project-assignments" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><ProjectAssignmentsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="project-budgets" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><ProjectBudgetsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="project-risks" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><ProjectRisksPage /></Suspense></ErrorBoundary>
            } />
            <Route path="project-timesheets" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><ProjectTimesheetsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="crm-accounts" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><CrmAccountsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="deals" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><DealsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="interactions" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><InteractionsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="segments" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><SegmentsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="campaigns" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><CampaignsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="document-folders" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><DocumentFoldersPage /></Suspense></ErrorBoundary>
            } />
            <Route path="document-tags" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><DocumentTagsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="documents" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><DocumentsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="document-versions" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><DocumentVersionsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="document-shares" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><DocumentSharesPage /></Suspense></ErrorBoundary>
            } />
            <Route path="workflows" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><WorkflowsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="workflow-steps" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><WorkflowStepsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="workflow-transitions" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><WorkflowTransitionsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="workflow-triggers" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><WorkflowTriggersPage /></Suspense></ErrorBoundary>
            } />
            <Route path="workflow-approvals" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><WorkflowApprovalsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="emails" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><EmailsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="sms-messages" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><SmsMessagesPage /></Suspense></ErrorBoundary>
            } />
            <Route path="announcements" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><AnnouncementsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="chat-messages" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><ChatMessagesPage /></Suspense></ErrorBoundary>
            } />
            <Route path="feedback" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><FeedbackPage /></Suspense></ErrorBoundary>
            } />
            <Route path="security-policies" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><SecurityPoliciesPage /></Suspense></ErrorBoundary>
            } />
            <Route path="access-requests" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><AccessRequestsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="security-events" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><SecurityEventsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="login-sessions" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><LoginSessionsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="security-incidents" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><SecurityIncidentsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="integration-providers" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><IntegrationProvidersPage /></Suspense></ErrorBoundary>
            } />
            <Route path="integrations" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><IntegrationsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="integration-logs" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><IntegrationLogsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="webhook-endpoints" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><WebhookEndpointsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="integration-credentials" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><IntegrationCredentialsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="subscription-plans" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><SubscriptionPlansPage /></Suspense></ErrorBoundary>
            } />
            <Route path="subscriptions" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><SubscriptionsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="billing-invoices" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><BillingInvoicesPage /></Suspense></ErrorBoundary>
            } />
            <Route path="payments" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><PaymentsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="usage-records" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><UsageRecordsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="scheduled-tasks" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><ScheduledTasksPage /></Suspense></ErrorBoundary>
            } />
            <Route path="maintenance-logs" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><MaintenanceLogsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="system-settings" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><SystemSettingsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="backup-jobs" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><BackupJobsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="user-activity-logs" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><UserActivityLogsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="reports" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><ReportsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="bi-dashboards" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><BiDashboardsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="queries" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><QueriesPage /></Suspense></ErrorBoundary>
            } />
            <Route path="data-sources" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><DataSourcesPage /></Suspense></ErrorBoundary>
            } />
            <Route path="insights" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><InsightsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="departments" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><DepartmentsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="api-keys" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><ApiKeysPage /></Suspense></ErrorBoundary>
            } />
            <Route path="notifications" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><NotificationsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="settings" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><SettingsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="import" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><ImportPage /></Suspense></ErrorBoundary>
            } />
            <Route path="general-ledger" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><GeneralLedgerPage /></Suspense></ErrorBoundary>
            } />
            <Route path="retained-earnings" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><RetainedEarningsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="equity-reports" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><EquityReportsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="financial-ratios" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><FinancialRatiosPage /></Suspense></ErrorBoundary>
            } />
            <Route path="forecasts" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><ForecastsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="cost-centers" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><CostCentersPage /></Suspense></ErrorBoundary>
            } />
            <Route path="profit-centers" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><ProfitCentersPage /></Suspense></ErrorBoundary>
            } />
            <Route path="consolidated-financials" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><ConsolidatedFinancialsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="warehouses" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><WarehousesPage /></Suspense></ErrorBoundary>
            } />
            <Route path="pipeline" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><PipelinePage /></Suspense></ErrorBoundary>
            } />
            <Route path="stock-transfers" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><StockTransfersPage /></Suspense></ErrorBoundary>
            } />
            <Route path="timesheets" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><TimesheetsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="overtime" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><OvertimePage /></Suspense></ErrorBoundary>
            } />
            <Route path="allowances" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><AllowancesPage /></Suspense></ErrorBoundary>
            } />
            <Route path="deductions" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><DeductionsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="loans" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><LoansPage /></Suspense></ErrorBoundary>
            } />
            <Route path="advances" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><AdvancesPage /></Suspense></ErrorBoundary>
            } />
            <Route path="payroll-journal" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><PayrollJournalPage /></Suspense></ErrorBoundary>
            } />
            <Route path="payroll-reports" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><PayrollReportsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="swt-brackets" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><SwtBracketsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="super-funds" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><SuperFundsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="irc-tax" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><IrcTaxPage /></Suspense></ErrorBoundary>
            } />
            <Route path="withholding-tax" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><WithholdingTaxPage /></Suspense></ErrorBoundary>
            } />
            <Route path="annual-returns" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><AnnualReturnsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="payroll-exports" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><PayrollExportsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="compliance-reports" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><ComplianceReportsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="attendance" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><AttendancePage /></Suspense></ErrorBoundary>
            } />
            <Route path="performance-reviews" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><PerformanceReviewsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="job-postings" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><JobPostingsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="candidates" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><CandidatesPage /></Suspense></ErrorBoundary>
            } />
            <Route path="training" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><TrainingPage /></Suspense></ErrorBoundary>
            } />
            <Route path="employee-contracts" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><EmployeeContractsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="employee-assets" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><EmployeeAssetsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="hr-reports" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><HrReportsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="customer-credit-limits" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><CustomerCreditLimitsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="vendor-credits" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><VendorCreditsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="approval-workflows" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><ApprovalWorkflowsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="sales-targets" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><SalesTargetsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="promotions" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><PromotionsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="discounts" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><DiscountsPage /></Suspense></ErrorBoundary>
            } />
            <Route path="customer-pricing" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><CustomerPricingPage /></Suspense></ErrorBoundary>
            } />
            <Route path="sales-performance" element={
              <ErrorBoundary><Suspense fallback={<PageSkeleton />}><SalesPerformancePage /></Suspense></ErrorBoundary>
            } />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );
}
