import { useState, useMemo, useEffect, useCallback, useRef } from "react";
import { Outlet, Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/auth-context.js";
import { useTheme } from "../contexts/theme-context.js";
import { useMediaQuery } from "../lib/use-media-query.js";
import { useKeyboardShortcuts } from "../lib/use-keyboard-shortcuts.js";
import { ShortcutsModal } from "../components/shortcuts-modal.js";
import { NotificationDropdown } from "../components/notification-dropdown.js";
import { CommandPalette } from "../components/command-palette.js";
import { SlideOver } from "../components/index.js";


function NavIcon({ d }: { d: string }) {
  return (
    <svg className="w-[18px] h-[18px] flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
      <path strokeLinecap="round" strokeLinejoin="round" d={d} />
    </svg>
  );
}


const I = {
  dashboard: "M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z",
  company: "M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h1.5m-1.5 3h1.5m-1.5 3h1.5m3-6H15m-1.5 3H15m-1.5 3H15M9 21v-3.375c0-.621.504-1.125 1.125-1.125h3.75c.621 0 1.125.504 1.125 1.125V21",
  branches: "M15 10.5a3 3 0 11-6 0 3 3 0 016 0zM19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z",
  users: "M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z",
  roles: "M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1121.75 8.25z",
  permissions: "M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z",
  sessions: "M6.827 6.175A2.31 2.31 0 015.186 7.23c-.38.054-.757.112-1.134.175C2.999 7.58 2.25 8.507 2.25 9.574V18a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9.574c0-1.067-.75-1.994-1.802-2.169a47.865 47.865 0 00-1.134-.175 2.31 2.31 0 01-1.64-1.055l-.822-1.316a2.192 2.192 0 00-1.736-1.039 48.774 48.774 0 00-5.232 0 2.192 2.192 0 00-1.736 1.039l-.821 1.316z M16.5 12.75a4.5 4.5 0 11-9 0 4.5 4.5 0 019 0z",
  audit: "M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z",
  invite: "M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75",
  accounts: "M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
  trialBalance: "M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z",
  fixedAssets: "M2.25 21h19.5m-18-18v18m10.5-18v18m6-13.5V21M6.75 6.75h.75m-.75 3h.75m-.75 3h.75m3-6h.75m-.75 3h.75m-.75 3h.75M6.75 21v-3.375c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21M3 3h12m-.75 4.5H21m-3.75 3H21",
  tax: "M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z",
  people: "M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z",
  document: "M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z",
  cart: "M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 00-16.536-1.84M7.5 14.25L5.106 5.272M6 20.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm12.75 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z",
  bank: "M12 21v-8.25M15.75 21v-8.25M8.25 21v-8.25M3 9l9-6 9 6m-1.5 12V10.332A48.36 48.36 0 0012 9.75c-2.551 0-5.056.2-7.5.582V21M3 21h18M12 6.75h.008v.008H12V6.75z",
  reconcile: "M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15a2.25 2.25 0 012.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25zM6.75 12h.008v.008H6.75V12zm0 3h.008v.008H6.75V15zm0 3h.008v.008H6.75V18z",
  currency: "M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
  tag: "M9.568 3H5.25A2.25 2.25 0 003 5.25v4.318c0 .597.237 1.17.659 1.591l9.581 9.581c.699.699 1.78.872 2.607.33a18.095 18.095 0 005.223-5.223c.542-.827.369-1.908-.33-2.607L11.16 3.66A2.25 2.25 0 009.568 3z M6 6h.008v.008H6V6z",
  cash: "M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z",
  briefcase: "M20.25 14.15v4.25c0 1.094-.787 2.036-1.872 2.18-2.087.277-4.216.42-6.378.42s-4.291-.143-6.378-.42c-1.085-.144-1.872-1.086-1.872-2.18v-4.25m16.5 0a2.18 2.18 0 00.75-1.661V8.706c0-1.081-.768-2.015-1.837-2.175a48.114 48.114 0 00-3.413-.387m4.5 8.006c-.194.165-.42.295-.673.38A23.978 23.978 0 0112 15.75c-2.648 0-5.195-.429-7.577-1.22a2.016 2.016 0 01-.673-.38m0 0A2.18 2.18 0 013 12.489V8.706c0-1.081.768-2.015 1.837-2.175a48.111 48.111 0 013.413-.387m7.5 0V5.25A2.25 2.25 0 0013.5 3h-3a2.25 2.25 0 00-2.25 2.25v.894m7.5 0a48.667 48.667 0 00-7.5 0M12 12.75h.008v.008H12v-.008z",
  heart: "M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z",
  folder: "M2.25 12.75V12A2.25 2.25 0 014.5 9.75h15A2.25 2.25 0 0121.75 12v.75m-8.69-6.44l-2.12-2.12a1.5 1.5 0 00-1.061-.44H4.5A2.25 2.25 0 002.25 6v12a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9a2.25 2.25 0 00-2.25-2.25h-5.379a1.5 1.5 0 01-1.06-.44z",
  chartBar: "M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z",
  inbox: "M2.25 13.5h3.86a2.25 2.25 0 012.012 1.244l.256.512a2.25 2.25 0 002.013 1.244h3.218a2.25 2.25 0 002.013-1.244l.256-.512a2.25 2.25 0 012.013-1.244h3.859m-18.229 9.018V16.5a2.25 2.25 0 012.25-2.25h15a2.25 2.25 0 012.25 2.25v5.684a2.25 2.25 0 01-1.07 1.946l-7.5 4.167a2.25 2.25 0 01-2.16 0l-7.5-4.167A2.25 2.25 0 012.25 21.184z",
  wrench: "M11.42 15.17l-5.1-5.1m0 0L3.34 8.09a2.12 2.12 0 013-3l2.02 2.02m3.76 5.06a2.12 2.12 0 013 3l-2.02 2.02m-1.06-1.06l5.1-5.1m-5.1 5.1L8.42 12.24m3-3l2.02-2.02m-7.12 7.12l2.02-2.02",
  bell: "M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0",
  key: "M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1121.75 8.25z",
};


interface NavItem { to: string; label: string; iconPath: string }
interface NavGroup { label: string; items: NavItem[] }

const navGroups: NavGroup[] = [
  { label: "Home", items: [{ to: "/", label: "Dashboard", iconPath: I.dashboard }] },
  { label: "Dashboards", items: [
    { to: "/dashboard/executive", label: "Executive", iconPath: I.dashboard },
    { to: "/dashboard/financial", label: "Financial", iconPath: I.accounts },
    { to: "/dashboard/sales", label: "Sales", iconPath: I.chartBar },
    { to: "/dashboard/expense", label: "Expense", iconPath: I.cash },
    { to: "/dashboard/cash-flow", label: "Cash Flow", iconPath: I.currency },
    { to: "/dashboard/compliance", label: "Compliance", iconPath: I.tax },
    { to: "/dashboard/ai-insights", label: "AI Insights", iconPath: I.trialBalance },
    { to: "/dashboard/kpi", label: "KPI", iconPath: I.sessions },
    { to: "/dashboard/health-score", label: "Health Score", iconPath: I.heart },
  ]},
  { label: "Organization", items: [
    { to: "/company", label: "Company Settings", iconPath: I.company },
    { to: "/branches", label: "Branches", iconPath: I.branches },
    { to: "/users", label: "Users", iconPath: I.users },
    { to: "/roles", label: "Roles", iconPath: I.roles },
    { to: "/permissions", label: "Permissions", iconPath: I.permissions },
    { to: "/sessions", label: "Sessions", iconPath: I.sessions },
    { to: "/audit", label: "Audit Log", iconPath: I.audit },
    { to: "/invite", label: "Invite User", iconPath: I.invite },
    { to: "/settings", label: "Settings", iconPath: I.sessions },
    { to: "/import", label: "Import Data", iconPath: I.trialBalance },
    { to: "/departments", label: "Departments", iconPath: I.branches },
    { to: "/api-keys", label: "API Keys", iconPath: I.key },
    { to: "/notifications", label: "Notifications", iconPath: I.bell },
  ]},
  { label: "Finance", items: [
    { to: "/accounts", label: "Chart of Accounts", iconPath: I.accounts },
    { to: "/periods", label: "Periods", iconPath: I.sessions },
    { to: "/journal", label: "Journal Entries", iconPath: I.document },
    { to: "/trial-balance", label: "Trial Balance", iconPath: I.trialBalance },
    { to: "/balance-sheet", label: "Balance Sheet", iconPath: I.trialBalance },
    { to: "/profit-and-loss", label: "Profit & Loss", iconPath: I.trialBalance },
    { to: "/cash-flow", label: "Cash Flow Statement", iconPath: I.trialBalance },
    { to: "/fixed-assets", label: "Fixed Assets", iconPath: I.fixedAssets },
    { to: "/tax-returns", label: "Tax Returns", iconPath: I.tax },
    { to: "/budgets", label: "Budgets", iconPath: I.accounts },
    { to: "/budget-vs-actual", label: "Budget vs Actual", iconPath: I.trialBalance },
    { to: "/aged-receivables", label: "Aged Receivables", iconPath: I.trialBalance },
    { to: "/aged-payables", label: "Aged Payables", iconPath: I.trialBalance },
    { to: "/customer-statements", label: "Customer Statements", iconPath: I.document },
    { to: "/supplier-statements", label: "Supplier Statements", iconPath: I.document },
    { to: "/recurring-templates", label: "Recurring Templates", iconPath: I.document },
    { to: "/general-ledger", label: "General Ledger", iconPath: I.document },
    { to: "/retained-earnings", label: "Retained Earnings", iconPath: I.accounts },
    { to: "/equity-reports", label: "Equity Reports", iconPath: I.trialBalance },
    { to: "/financial-ratios", label: "Financial Ratios", iconPath: I.chartBar },
    { to: "/forecasts", label: "Forecasts", iconPath: I.sessions },
    { to: "/cost-centers", label: "Cost Centers", iconPath: I.branches },
    { to: "/profit-centers", label: "Profit Centers", iconPath: I.briefcase },
    { to: "/consolidated-financials", label: "Consolidated", iconPath: I.company },
  ]},
  { label: "Sales", items: [
    { to: "/customers", label: "Customers", iconPath: I.people },
    { to: "/customer-groups", label: "Customer Groups", iconPath: I.people },
    { to: "/customer-credit-limits", label: "Credit Limits", iconPath: I.accounts },
    { to: "/invoices", label: "Invoices", iconPath: I.document },
    { to: "/quotes", label: "Quotes", iconPath: I.document },
    { to: "/sales-orders", label: "Sales Orders", iconPath: I.cart },
    { to: "/receipts", label: "Receipts", iconPath: I.cash },
    { to: "/delivery-notes", label: "Delivery Notes", iconPath: I.document },
    { to: "/credit-notes", label: "Credit Notes", iconPath: I.document },
    { to: "/debit-notes", label: "Debit Notes", iconPath: I.document },
    { to: "/collections", label: "Collections", iconPath: I.people },
  ]},
  { label: "Purchasing", items: [
    { to: "/suppliers", label: "Suppliers", iconPath: I.briefcase },
    { to: "/bills", label: "Bills", iconPath: I.document },
    { to: "/purchase-orders", label: "Purchase Orders", iconPath: I.inbox },
    { to: "/vendor-credits", label: "Vendor Credits", iconPath: I.document },
    { to: "/supplier-payments", label: "Payments", iconPath: I.cash },
    { to: "/approval-workflows", label: "Approval Workflow", iconPath: I.inbox },
  ]},
  { label: "Banking", items: [{ to: "/bank-accounts", label: "Bank Accounts", iconPath: I.bank }, { to: "/bank-statements", label: "Statements", iconPath: I.document }, { to: "/bank-rules", label: "Bank Rules", iconPath: I.wrench }, { to: "/reconciliations", label: "Reconciliations", iconPath: I.reconcile }, { to: "/bank-transfers", label: "Transfers", iconPath: I.reconcile }, { to: "/eft-payments", label: "EFT Payments", iconPath: I.cash }, { to: "/cashbook", label: "Cashbook", iconPath: I.cash }, { to: "/petty-cash", label: "Petty Cash", iconPath: I.cash }, { to: "/payment-schedules", label: "Schedules", iconPath: I.sessions }, { to: "/exchange-rates", label: "Exchange Rates", iconPath: I.currency }] },
  { label: "Inventory", items: [
    { to: "/products", label: "Products", iconPath: I.tag },
    { to: "/products/reports/valuation", label: "Stock Valuation", iconPath: I.trialBalance },
    { to: "/products/reports/low-stock", label: "Low Stock", iconPath: I.chartBar },
    { to: "/product-categories", label: "Categories", iconPath: I.tag },
    { to: "/product-batches", label: "Batch Tracking", iconPath: I.inbox },
    { to: "/serial-numbers", label: "Serial Numbers", iconPath: I.tag },
    { to: "/stock-levels", label: "Stock Levels", iconPath: I.chartBar },
    { to: "/stock-counts", label: "Stock Counts", iconPath: I.document },
    { to: "/warehouses", label: "Warehouses", iconPath: I.bank },
    { to: "/stock-transfers", label: "Transfers", iconPath: I.reconcile },
  ]},
  { label: "HR & Payroll", items: [
    { to: "/employees", label: "Employees", iconPath: I.users },
    { to: "/timesheets", label: "Timesheets", iconPath: I.sessions },
    { to: "/pay-runs", label: "Pay Runs", iconPath: I.cash },
    { to: "/leave-requests", label: "Leave Requests", iconPath: I.briefcase },
  ]},
  { label: "CRM", items: [
    { to: "/pipeline", label: "Pipeline", iconPath: I.chartBar },
    { to: "/contacts", label: "Contacts", iconPath: I.heart },
    { to: "/leads", label: "Leads", iconPath: I.chartBar },
    { to: "/activities", label: "Activities", iconPath: I.inbox },
  ]},
  { label: "Operations", items: [
    { to: "/work-orders", label: "Work Orders", iconPath: I.wrench },
    { to: "/projects", label: "Projects", iconPath: I.folder },
  ]},
];


export function DashboardLayout() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const location = useLocation();
  const navigate = useNavigate();
  const isMobile = useMediaQuery("(max-width: 1023px)");
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [gKeyActive, setGKeyActive] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  const [collapsed, setCollapsed] = useState(false);
  const [search, setSearch] = useState("");
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(new Set());
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);
  const [quickPanel, setQuickPanel] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  const closeMobile = useCallback(() => setMobileOpen(false), []);

  const filteredGroups = useMemo(() => {
    if (!search.trim()) return navGroups;
    const q = search.toLowerCase();
    return navGroups
      .map((group) => ({
        ...group,
        items: group.items.filter(
          (item) => item.label.toLowerCase().includes(q) || group.label.toLowerCase().includes(q),
        ),
      }))
      .filter((group) => group.items.length > 0);
  }, [search]);

  function toggleGroup(label: string) {
    setCollapsedGroups((prev) => {
      const next = new Set(prev);
      if (next.has(label)) next.delete(label);
      else next.add(label);
      return next;
    });
  }

  const goRoutes: Record<string, string> = {
    d: "/", i: "/invoices", c: "/customers", s: "/suppliers",
    b: "/bills", p: "/products", u: "/users", a: "/accounts",
    e: "/journal", r: "/roles", m: "/employees", l: "/leads",
    o: "/purchase-orders", f: "/fixed-assets", t: "/tax-returns",
    h: "/branches", n: "/invite", k: "/bank-accounts",
    q: "/quotes", j: "/journal", v: "/leave-requests",
    w: "/work-orders", x: "/projects", y: "/pay-runs",
    z: "/contacts", "1": "/recurring-templates",
  };

  useKeyboardShortcuts([
    {
      key: "k", ctrl: true,
      handler: () => {
        if (isMobile) { setMobileOpen(true); return; }
        setCommandPaletteOpen(true);
      },
    },
    {
      key: "Escape",
      handler: () => { setGKeyActive(false); },
    },
    {
      key: "g",
      handler: () => { setGKeyActive(true); },
    },
    ...(gKeyActive
      ? Object.entries(goRoutes).map(([key, route]) => ({
        key,
        handler: () => { navigate(route); setGKeyActive(false); },
      }))
      : []),
    {
      key: "/", shift: true,
      handler: () => { setShortcutsOpen(true); },
    },
  ]);

  useEffect(() => {
    if (!gKeyActive) return;
    const timer = setTimeout(() => setGKeyActive(false), 2000);
    return () => clearTimeout(timer);
  }, [gKeyActive]);

  useEffect(() => {
    function handleScroll() { setScrolled(window.scrollY > 10); }
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setShowUserMenu(false);
      }
    }
    if (showUserMenu) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [showUserMenu]);

  return (
    <div className="h-screen flex" style={{ backgroundColor: "var(--color-bg)" }}>
      {/* Mobile overlay */}
      {isMobile && mobileOpen && (
        <div className="fixed inset-0 bg-black/50 z-20 lg:hidden" onClick={closeMobile} />
      )}

      {/* Sidebar */}
      <aside
        className={`bg-[#24130A] flex flex-col flex-shrink-0 z-30 transition-all duration-300 ${
          isMobile
            ? `fixed inset-y-0 left-0 w-[260px] ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`
            : collapsed
              ? "w-[60px]"
              : "w-[240px]"
        }`}
      >
        {/* Logo */}
        <div className={`flex items-center h-16 border-b border-white/5 flex-shrink-0 ${collapsed ? "justify-center px-2" : "px-4"}`}>
          {!collapsed || isMobile ? (
            <div className="flex items-center justify-between w-full">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-blue-500/15 border border-blue-400/20 flex items-center justify-center">
                  <span className="text-[11px] font-bold text-blue-200 tracking-wide">OT</span>
                </div>
                <div>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-sm font-semibold text-white tracking-tight">OneTok</span>
                    <span className="text-[10px] text-white/45 font-medium tracking-[0.14em] uppercase">Business OS</span>
                  </div>
                  <p className="text-[10px] text-white/35 mt-0.5">Workspace</p>
                </div>
              </div>
              {isMobile && (
                <button onClick={closeMobile} className="flex items-center justify-center w-7 h-7 rounded-lg text-white/30 hover:text-white/60 hover:bg-white/5 transition-colors">
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              )}
            </div>
          ) : (
            <div className="w-8 h-8 rounded-xl bg-blue-500/15 border border-blue-400/20 flex items-center justify-center">
              <span className="text-[11px] font-bold text-blue-200 tracking-wide">OT</span>
            </div>
          )}
        </div>

        {/* Search */}
        {!collapsed && !isMobile && (
          <div className="px-3 py-3 border-b border-white/5">
            <div className="relative">
              <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
              </svg>
              <input
                ref={searchInputRef}
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search... (Ctrl+K)"
                className="w-full pl-8 pr-3 py-1.5 bg-white/5 text-sm text-white/70 rounded-lg border border-white/10 focus:ring-2 focus:ring-blue-500/30 focus:border-blue-400/40 outline-none placeholder-white/20 transition-all"
              />
            </div>
          </div>
        )}

        {/* Navigation */}
        <nav className="flex-1 overflow-y-auto py-2 px-2 scrollbar-thin scrollbar-thumb-white/10">
          {filteredGroups.map((group) => {
            const isGroupCollapsed = collapsedGroups.has(group.label);

                  if (collapsed && !isMobile) {
                    return (
                      <div key={group.label} className="mb-1">
                        {group.items.map((item) => {
                          const isActive = location.pathname === item.to;
                          return (
                            <Link
                              key={item.to}
                              to={item.to}
                              title={item.label}
                              className={`flex items-center justify-center w-10 h-9 rounded-lg mb-0.5 transition-all duration-200 ${
                                isActive
                                  ? "bg-blue-500/15 text-blue-300 shadow-sm"
                                  : "text-white/30 hover:bg-white/5 hover:text-white/60"
                              }`}
                            >
                              <NavIcon d={item.iconPath} />
                            </Link>
                          );
                        })}
                      </div>
                    );
                  }

            return (
              <div key={group.label} className="mb-1">
                <button
                  onClick={() => toggleGroup(group.label)}
                  className="flex items-center justify-between w-full px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-white/25 hover:text-white/50 transition-colors"
                >
                  <span>{group.label}</span>
                  <svg
                    className={`w-3 h-3 transition-transform duration-200 ${isGroupCollapsed ? "" : "rotate-90"}`}
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>

                {!isGroupCollapsed && (
                  <div className="mt-0.5">
                    {group.items.map((item) => {
                      const isActive = location.pathname === item.to;
                      return (
                        <Link
                          key={item.to}
                          to={item.to}
                          className={`group relative flex items-center gap-2.5 px-2.5 py-[7px] rounded-lg mb-px text-[13px] transition-all duration-200 ${
                            isActive
                              ? "bg-blue-500/15 text-blue-300 font-medium"
                              : "text-white/50 hover:bg-white/5 hover:text-white/80"
                          }`}
                        >
                          {isActive && (
                            <span className="absolute left-0 top-1/2 -translate-y-1/2 w-0.5 h-4 rounded-full bg-blue-400" />
                          )}
                          <NavIcon d={item.iconPath} />
                          <span>{item.label}</span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* User section */}
        <div className="border-t border-white/5 flex-shrink-0 relative">
          {!collapsed || isMobile ? (
            <div className="flex items-center gap-3 px-3 py-3">
              <button
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="w-8 h-8 rounded-full bg-blue-500/15 border border-blue-400/20 flex items-center justify-center text-xs font-bold text-blue-300 flex-shrink-0 hover:bg-blue-400/30 transition-colors"
              >
                {user?.email?.charAt(0).toUpperCase() || "U"}
              </button>
              <div className="flex-1 min-w-0">
                <p className="text-[13px] font-medium text-white/70 truncate">{user?.email}</p>
                <button onClick={logout} className="text-xs text-white/30 hover:text-white/60 transition-colors">
                  Sign out
                </button>
              </div>
              <button
                onClick={() => setCollapsed(true)}
                className="flex items-center justify-center w-7 h-7 rounded-lg text-white/20 hover:text-white/50 hover:bg-white/5 transition-colors flex-shrink-0"
                title="Collapse sidebar"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M18.75 19.5l-7.5-7.5 7.5-7.5m-6 15L5.25 12l7.5-7.5" />
                </svg>
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 py-3">
              <button
                onClick={() => setCollapsed(false)}
                className="flex items-center justify-center w-7 h-7 rounded-lg text-white/20 hover:text-white/50 hover:bg-white/5 transition-colors"
                title="Expand sidebar"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5.25 9l6.75 6.75 6.75-6.75" />
                </svg>
              </button>
              <button
                onClick={logout}
                title="Sign out"
                className="flex items-center justify-center w-7 h-7 rounded-lg text-white/20 hover:text-blue-300/60 hover:bg-white/5 transition-colors"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
                </svg>
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Top bar */}
      <div className={`fixed top-0 right-0 h-16 flex items-center justify-between px-4 sm:px-6 z-20 transition-all duration-300 ${
        isMobile ? "left-0" : collapsed ? "left-[60px]" : "left-[240px]"
      }`} style={{
        backgroundColor: "var(--color-topbar)",
        borderBottom: "1px solid var(--color-border)",
        backdropFilter: "blur(10px)",
        boxShadow: scrolled ? "0 6px 20px rgba(15,23,42,0.05)" : "none",
      }}>
        <div className="flex items-center gap-3">
          {isMobile && (
            <button onClick={() => setMobileOpen(true)} className="btn-icon">
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
              </svg>
            </button>
          )}
          {/* Page title breadcrumb is rendered in each page via PageHeaderV2 */}
        </div>
        <div className="flex items-center gap-1.5">
          {/* Quick actions toggle */}
          <button onClick={() => setQuickPanel(true)} className="btn-icon" title="Quick actions">
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </button>
          <button onClick={toggleTheme} className="btn-icon" title={`Switch to ${theme === "light" ? "dark" : "light"} mode`}>
            {theme === "light" ? (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z" />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" />
              </svg>
            )}
          </button>
          <NotificationDropdown />
          <div ref={userMenuRef} className="relative">
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg transition-colors"
              style={{ color: "var(--color-text)" }}
              onMouseEnter={(e) => e.currentTarget.style.backgroundColor = "var(--color-surface-hover)"}
              onMouseLeave={(e) => e.currentTarget.style.backgroundColor = "transparent"}
            >
              <div className="w-7 h-7 rounded-full bg-brand-600 text-white flex items-center justify-center text-xs font-bold">
                {user?.email?.charAt(0).toUpperCase() || "U"}
              </div>
              <div className="hidden sm:block text-left">
                <p className="text-sm font-medium leading-tight" style={{ color: "var(--color-text)" }}>{user?.email?.split("@")[0] || "User"}</p>
                <p className="text-xs leading-tight" style={{ color: "var(--color-text-secondary)" }}>{user?.email}</p>
              </div>
            </button>
            {showUserMenu && (
              <div
                className="absolute right-0 top-full mt-1 w-56 rounded-xl border shadow-lg z-50 py-1"
                style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}
              >
                <div className="px-4 py-2 border-b" style={{ borderColor: "var(--color-border)" }}>
                  <p className="text-sm font-medium" style={{ color: "var(--color-text)" }}>{user?.email?.split("@")[0] || "User"}</p>
                  <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>{user?.email}</p>
                </div>
                <Link to="/settings" className="flex items-center gap-2 px-4 py-2 text-sm transition-colors" style={{ color: "var(--color-text-secondary)" }}>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  Settings
                </Link>
                <button onClick={logout} className="flex items-center gap-2 w-full px-4 py-2 text-sm transition-colors" style={{ color: "var(--color-text-secondary)" }}>
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
                  </svg>
                  Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Main content */}
      <main className={`flex-1 overflow-auto transition-all duration-300 pt-14 ${
        isMobile ? "ml-0" : collapsed ? "ml-[60px]" : "ml-[240px]"
      }`}>
        <div className="page-container">
          <Outlet />
        </div>
      </main>

      <ShortcutsModal open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
      <CommandPalette open={commandPaletteOpen} onClose={() => setCommandPaletteOpen(false)} />

      {/* Quick actions slide-over */}
      <SlideOver open={quickPanel} onClose={() => setQuickPanel(false)} title="Quick Actions" side="right">
        <div className="space-y-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: "var(--color-text-muted)" }}>Create</p>
            <div className="grid grid-cols-2 gap-2">
              {[
                { label: "Invoice", icon: "📋", href: "/invoices/new" },
                { label: "Quote", icon: "📄", href: "/quotes/new" },
                { label: "Customer", icon: "🤝", href: "/customers/new" },
                { label: "Supplier", icon: "🏢", href: "/suppliers/new" },
                { label: "Product", icon: "📦", href: "/products/new" },
                { label: "Journal", icon: "📒", href: "/journal/new" },
                { label: "Employee", icon: "👤", href: "/employees/new" },
                { label: "Bill", icon: "🧾", href: "/bills/new" },
              ].map((item) => (
                <Link
                  key={item.href}
                  to={item.href}
                  onClick={() => setQuickPanel(false)}
                  className="flex flex-col items-center gap-1.5 p-3 rounded-xl border text-center transition-all hover:shadow-sm"
                  style={{ backgroundColor: "var(--color-surface)", borderColor: "var(--color-border)" }}
                >
                  <span className="text-lg">{item.icon}</span>
                  <span className="text-xs font-medium" style={{ color: "var(--color-text)" }}>{item.label}</span>
                </Link>
              ))}
            </div>
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider mb-3" style={{ color: "var(--color-text-muted)" }}>Navigate</p>
            <div className="space-y-1">
              {[
                { label: "Dashboard", href: "/" },
                { label: "All Invoices", href: "/invoices" },
                { label: "Chart of Accounts", href: "/accounts" },
                { label: "Bank Accounts", href: "/bank-accounts" },
                { label: "Settings", href: "/settings" },
              ].map((item) => (
                <Link
                  key={item.href}
                  to={item.href}
                  onClick={() => setQuickPanel(false)}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm transition-colors"
                  style={{ color: "var(--color-text-secondary)" }}
                >
                  <span className="text-xs font-medium" style={{ color: "var(--color-text)" }}>{item.label}</span>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </SlideOver>

      {/* G-key indicator */}
      {gKeyActive && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-3 py-2 rounded-lg shadow-lg animate-slide-up"
          style={{ backgroundColor: "var(--color-card)", border: "1px solid var(--color-border)" }}>
          <span className="text-xs font-mono font-bold text-brand-600">G</span>
          <span className="text-xs" style={{ color: "var(--color-text-secondary)" }}>Press a letter to navigate...</span>
        </div>
      )}
    </div>
  );
}
