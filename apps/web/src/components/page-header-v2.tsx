import { Link, useLocation } from "react-router-dom";
import { useMemo, type ReactNode } from "react";


interface Breadcrumb {
  label: string;
  href?: string;
}


interface PageHeaderV2Props {
  title: string;
  subtitle?: string | ReactNode;
  actions?: ReactNode;
  breadcrumbs?: Breadcrumb[];
  className?: string;
}


const ROUTE_LABELS: Record<string, string> = {
  "": "Dashboard",
  "accounts": "Chart of Accounts",
  "journal": "Journal Entries",
  "trial-balance": "Trial Balance",
  "profit-and-loss": "Profit & Loss",
  "fixed-assets": "Fixed Assets",
  "tax-returns": "Tax Returns",
  "customers": "Customers",
  "invoices": "Invoices",
  "sales-orders": "Sales Orders",
  "receipts": "Receipts",
  "quotes": "Quotes",
  "suppliers": "Suppliers",
  "bills": "Bills",
  "purchase-orders": "Purchase Orders",
  "bank-accounts": "Bank Accounts",
  "bank-statements": "Bank Statements",
  "bank-rules": "Bank Rules",
  "reconciliations": "Reconciliations",
  "bank-transfers": "Transfers",
  "eft-payments": "EFT Payments",
  "cashbook": "Cashbook",
  "petty-cash": "Petty Cash",
  "payment-schedules": "Payment Schedules",
  "exchange-rates": "Exchange Rates",
  "employees": "Employees",
  "pay-runs": "Pay Runs",
  "pay-slips": "Pay Slips",
  "leave-requests": "Leave Requests",
  "products": "Products",
  "contacts": "Contacts",
  "leads": "Leads",
  "work-orders": "Work Orders",
  "projects": "Projects",
  "company": "Company Settings",
  "branches": "Branches",
  "aged-receivables": "Aged Receivables",
  "aged-payables": "Aged Payables",
  "customer-statements": "Customer Statements",
  "supplier-statements": "Supplier Statements",
  "budgets": "Budgets",
  "budget-vs-actual": "Budget vs Actual",
  "cash-flow": "Cash Flow Statement",
  "recurring-templates": "Recurring Templates",
  "users": "Users",
  "roles": "Roles",
  "permissions": "Permissions",
  "sessions": "Sessions",
  "audit": "Audit Log",
  "invite": "Invite User",
  "general-ledger": "General Ledger",
  "retained-earnings": "Retained Earnings",
  "equity-reports": "Equity Reports",
  "financial-ratios": "Financial Ratios",
  "forecasts": "Forecasts",
  "cost-centers": "Cost Centers",
  "profit-centers": "Profit Centers",
  "consolidated-financials": "Consolidated Financials",
  "warehouses": "Warehouses",
  "stock-transfers": "Stock Transfers",
  "product-batches": "Batch Tracking",
  "serial-numbers": "Serial Numbers",
  "stock-counts": "Stock Counts",
  "pipeline": "Sales Pipeline",
  "timesheets": "Timesheets",
  "customer-credit-limits": "Customer Credit Limits",
  "vendor-credits": "Vendor Credits",
  "approval-workflows": "Approval Workflows",
};


export function PageHeaderV2({ title, subtitle, actions, breadcrumbs, className = "" }: PageHeaderV2Props) {
  const location = useLocation();

  const autoBreadcrumbs = useMemo(() => {
    if (breadcrumbs) return breadcrumbs;
    const parts = location.pathname.split("/").filter(Boolean);
    const crumbs: Breadcrumb[] = [{ label: "Home", href: "/" }];
    let path = "";
    for (const part of parts) {
      path += `/${part}`;
      const label = ROUTE_LABELS[part] || part.charAt(0).toUpperCase() + part.slice(1).replace(/-/g, " ");
      crumbs.push({ label, href: path });
    }
    return crumbs;
  }, [location.pathname, breadcrumbs]);

  return (
    <div className={`mb-6 ${className}`}>
      {/* Breadcrumbs */}
      <nav className="flex items-center gap-1.5 mb-2 text-xs" style={{ color: "var(--color-text-muted)" }}>
        {autoBreadcrumbs.map((crumb, i) => (
          <span key={crumb.href || i} className="flex items-center gap-1.5">
            {i > 0 && (
              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} style={{ color: "var(--color-text-muted)" }}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
              </svg>
            )}
            {crumb.href && i < autoBreadcrumbs.length - 1 ? (
              <Link to={crumb.href} className="transition-colors" style={{ color: "var(--color-text-muted)" }}>
                {crumb.label}
              </Link>
            ) : (
              <span style={{ color: "var(--color-text-secondary)" }} className="font-medium">{crumb.label}</span>
            )}
          </span>
        ))}
      </nav>

      {/* Title row */}
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold tracking-tight" style={{ color: "var(--color-text)" }}>{title}</h1>
          {subtitle && (
            typeof subtitle === "string"
              ? <p className="text-sm mt-0.5" style={{ color: "var(--color-text-secondary)" }}>{subtitle}</p>
              : subtitle
          )}
        </div>
        {actions && (
          <div className="flex items-center gap-2 flex-shrink-0">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
}
