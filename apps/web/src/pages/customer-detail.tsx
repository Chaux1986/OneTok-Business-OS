import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, TabbedLayout } from "../components/index.js";
import type { ColumnDef } from "@tanstack/react-table";
import { sumDecimal } from "../lib/money.js";

interface Customer {
  id: string; code: string; name: string; email: string | null;
  phone: string | null; address: string | null; taxNumber: string | null;
  creditLimit: string; isActive: boolean; createdAt: string;
}

interface Invoice {
  id: string; number: string; date: string; dueDate: string;
  total: string; status: string;
}

interface Quote {
  id: string; number: string; date: string; total: string; status: string;
}

interface SalesOrder {
  id: string; number: string; date: string; total: string; status: string;
}

interface Receipt {
  id: string; number: string; date: string; amount: string; paymentMethod: string; reference: string | null;
}

export function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();

  const { data: customer, isLoading, error } = useQuery({
    queryKey: ["customer", id],
    queryFn: async () => { const { data } = await api.get(`/customers/${id}`); return data.data as Customer; },
    enabled: !!id,
  });

  const { data: invoices = [], isLoading: invLoading } = useQuery({
    queryKey: ["customer-invoices", id],
    queryFn: async () => { const { data } = await api.get(`/invoices?customerId=${id}`); return data.data as Invoice[]; },
    enabled: !!id,
  });

  const { data: quotes = [], isLoading: qLoading } = useQuery({
    queryKey: ["customer-quotes", id],
    queryFn: async () => { const { data } = await api.get(`/quotes?customerId=${id}`); return data.data as Quote[]; },
    enabled: !!id,
  });

  const { data: salesOrders = [], isLoading: soLoading } = useQuery({
    queryKey: ["customer-sales-orders", id],
    queryFn: async () => { const { data } = await api.get(`/sales-orders?customerId=${id}`); return data.data as SalesOrder[]; },
    enabled: !!id,
  });

  const { data: receipts = [], isLoading: rLoading } = useQuery({
    queryKey: ["customer-receipts", id],
    queryFn: async () => { const { data } = await api.get(`/receipts?customerId=${id}`); return data.data as Receipt[]; },
    enabled: !!id,
  });

  if (isLoading) {
    return (
      <div className="page-container">
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-48 rounded" style={{ backgroundColor: "var(--color-surface)" }} />
          <div className="h-32 rounded" style={{ backgroundColor: "var(--color-surface)" }} />
          <div className="h-64 rounded" style={{ backgroundColor: "var(--color-surface)" }} />
        </div>
      </div>
    );
  }

  if (error || !customer) {
    return (
      <div className="page-container">
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-16 h-16 rounded-full flex items-center justify-center mb-4" style={{ backgroundColor: "var(--color-danger-bg)" }}>
            <svg className="w-8 h-8" style={{ color: "var(--color-danger)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
          </div>
          <h2 className="text-lg font-semibold mb-1" style={{ color: "var(--color-text)" }}>Customer not found</h2>
          <p className="text-sm mb-6" style={{ color: "var(--color-text-secondary)" }}>This customer could not be loaded or does not exist.</p>
          <Link to="/customers" className="btn-primary">Back to Customers</Link>
        </div>
      </div>
    );
  }

  const totalInvoiced = Number(sumDecimal(invoices.map((i) => i.total)));
  const totalQuoted = Number(sumDecimal(quotes.map((q) => q.total)));
  const totalReceived = Number(sumDecimal(receipts.map((r) => r.amount)));

  const invoiceColumns: ColumnDef<Invoice>[] = [
    { accessorKey: "number", header: "Invoice", cell: ({ row }) => <Link to={`/invoices/${row.original.id}`} className="text-sm font-mono font-medium" style={{ color: "var(--color-brand)" }}>{row.original.number}</Link> },
    { accessorKey: "date", header: "Date", cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{row.original.date}</span> },
    { accessorKey: "total", header: "Total", cell: ({ row }) => <span className="text-sm font-mono" style={{ color: "var(--color-text)" }}>PGK {Number(row.original.total).toLocaleString()}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];

  const soColumns: ColumnDef<SalesOrder>[] = [
    { accessorKey: "number", header: "Order", cell: ({ row }) => <span className="text-sm font-mono font-medium" style={{ color: "var(--color-brand)" }}>{row.original.number}</span> },
    { accessorKey: "date", header: "Date", cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{row.original.date}</span> },
    { accessorKey: "total", header: "Total", cell: ({ row }) => <span className="text-sm font-mono" style={{ color: "var(--color-text)" }}>PGK {Number(row.original.total).toLocaleString()}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];

  const receiptColumns: ColumnDef<Receipt>[] = [
    { accessorKey: "number", header: "Receipt", cell: ({ row }) => <span className="text-sm font-mono font-medium" style={{ color: "var(--color-brand)" }}>{row.original.number}</span> },
    { accessorKey: "date", header: "Date", cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{row.original.date}</span> },
    { accessorKey: "amount", header: "Amount", cell: ({ row }) => <span className="text-sm font-mono" style={{ color: "var(--color-text)" }}>PGK {Number(row.original.amount).toLocaleString()}</span> },
    { accessorKey: "paymentMethod", header: "Method", cell: ({ row }) => <span className="text-sm capitalize" style={{ color: "var(--color-text-secondary)" }}>{row.original.paymentMethod.replace("_", " ")}</span> },
  ];

  const quoteColumns: ColumnDef<Quote>[] = [
    { accessorKey: "number", header: "Quote", cell: ({ row }) => <span className="text-sm font-mono font-medium" style={{ color: "var(--color-brand)" }}>{row.original.number}</span> },
    { accessorKey: "date", header: "Date", cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{row.original.date}</span> },
    { accessorKey: "total", header: "Total", cell: ({ row }) => <span className="text-sm font-mono" style={{ color: "var(--color-text)" }}>PGK {Number(row.original.total).toLocaleString()}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title={customer.name} subtitle={`Customer ${customer.code}`} />

      {/* Summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-6">
        <div className="rounded-xl border p-4" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Total Invoiced</p>
          <p className="text-xl font-bold" style={{ color: "var(--color-text)" }}>PGK {totalInvoiced.toLocaleString()}</p>
        </div>
        <div className="rounded-xl border p-4" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Total Quoted</p>
          <p className="text-xl font-bold" style={{ color: "var(--color-text)" }}>PGK {totalQuoted.toLocaleString()}</p>
        </div>
        <div className="rounded-xl border p-4" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Total Received</p>
          <p className="text-xl font-bold" style={{ color: "var(--color-success)" }}>PGK {totalReceived.toLocaleString()}</p>
        </div>
        <div className="rounded-xl border p-4" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Credit Limit</p>
          <p className="text-xl font-bold" style={{ color: "var(--color-text)" }}>PGK {Number(customer.creditLimit).toLocaleString()}</p>
        </div>
      </div>

      {/* Detail info card */}
      <div className="card p-6 mb-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Email</p>
            <p className="text-sm" style={{ color: "var(--color-text)" }}>{customer.email || "—"}</p>
          </div>
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Phone</p>
            <p className="text-sm" style={{ color: "var(--color-text)" }}>{customer.phone || "—"}</p>
          </div>
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Status</p>
            <StatusBadge status={customer.isActive ? "active" : "inactive"} />
          </div>
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Created</p>
            <p className="text-sm" style={{ color: "var(--color-text)" }}>{customer.createdAt ? new Date(customer.createdAt).toLocaleDateString() : "—"}</p>
          </div>
          {customer.address && (
            <div className="col-span-2">
              <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Address</p>
              <p className="text-sm" style={{ color: "var(--color-text)" }}>{customer.address}</p>
            </div>
          )}
          {customer.taxNumber && (
            <div>
              <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Tax Number</p>
              <p className="text-sm font-mono" style={{ color: "var(--color-text)" }}>{customer.taxNumber}</p>
            </div>
          )}
        </div>
      </div>

      {/* Tabbed content */}
      <TabbedLayout
        tabs={[
          { id: "invoices", label: "Invoices", badge: invoices.length, content: (
            <AdvancedDataTable columns={invoiceColumns} data={invoices} isLoading={invLoading} searchable={false} pageSize={10} emptyTitle="No invoices" emptyDescription="This customer has no invoices yet." />
          )},
          { id: "quotes", label: "Quotes", badge: quotes.length, content: (
            <AdvancedDataTable columns={quoteColumns} data={quotes} isLoading={qLoading} searchable={false} pageSize={10} emptyTitle="No quotes" emptyDescription="This customer has no quotes yet." />
          )},
          { id: "sales-orders", label: "Sales Orders", badge: salesOrders.length, content: (
            <AdvancedDataTable columns={soColumns} data={salesOrders} isLoading={soLoading} searchable={false} pageSize={10} emptyTitle="No sales orders" emptyDescription="This customer has no sales orders yet." />
          )},
          { id: "receipts", label: "Receipts", badge: receipts.length, content: (
            <AdvancedDataTable columns={receiptColumns} data={receipts} isLoading={rLoading} searchable={false} pageSize={10} emptyTitle="No receipts" emptyDescription="This customer has no receipts yet." />
          )},
        ]}
      />
    </div>
  );
}
