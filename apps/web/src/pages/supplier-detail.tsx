import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, TabbedLayout } from "../components/index.js";
import type { ColumnDef } from "@tanstack/react-table";
import { sumDecimal } from "../lib/money.js";

interface Supplier {
  id: string; code: string; name: string; email: string | null;
  phone: string | null; address: string | null; taxNumber: string | null;
  isActive: boolean; createdAt: string;
}

interface Bill {
  id: string; number: string; date: string; dueDate: string;
  total: string; status: string;
}

interface PurchaseOrder {
  id: string; number: string; date: string; total: string; status: string;
}

interface SupplierPayment {
  id: string; number: string; date: string; amount: string;
  paymentMethod: string; reference: string | null; notes: string | null;
}

export function SupplierDetailPage() {
  const { id } = useParams<{ id: string }>();

  const { data: supplier, isLoading, error } = useQuery({
    queryKey: ["supplier", id],
    queryFn: async () => { const { data } = await api.get(`/suppliers/${id}`); return data.data as Supplier; },
    enabled: !!id,
  });

  const { data: bills = [], isLoading: billLoading } = useQuery({
    queryKey: ["supplier-bills", id],
    queryFn: async () => { const { data } = await api.get(`/bills?supplierId=${id}`); return data.data as Bill[]; },
    enabled: !!id,
  });

  const { data: purchaseOrders = [], isLoading: poLoading } = useQuery({
    queryKey: ["supplier-purchase-orders", id],
    queryFn: async () => { const { data } = await api.get(`/purchase-orders?supplierId=${id}`); return data.data as PurchaseOrder[]; },
    enabled: !!id,
  });

  const { data: payments = [], isLoading: pmtLoading } = useQuery({
    queryKey: ["supplier-payments", id],
    queryFn: async () => { const { data } = await api.get(`/supplier-payments/supplier/${id}`); return data.data as SupplierPayment[]; },
    enabled: !!id,
  });

  const totalPaid = Number(sumDecimal(payments.map((p) => p.amount)));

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

  if (error || !supplier) {
    return (
      <div className="page-container">
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-16 h-16 rounded-full flex items-center justify-center mb-4" style={{ backgroundColor: "var(--color-danger-bg)" }}>
            <svg className="w-8 h-8" style={{ color: "var(--color-danger)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
          </div>
          <h2 className="text-lg font-semibold mb-1" style={{ color: "var(--color-text)" }}>Supplier not found</h2>
          <p className="text-sm mb-6" style={{ color: "var(--color-text-secondary)" }}>This supplier could not be loaded or does not exist.</p>
          <Link to="/suppliers" className="btn-primary">Back to Suppliers</Link>
        </div>
      </div>
    );
  }

  const totalBilled = Number(sumDecimal(bills.map((b) => b.total)));
  const totalOrdered = Number(sumDecimal(purchaseOrders.map((po) => po.total)));

  const billColumns: ColumnDef<Bill>[] = [
    { accessorKey: "number", header: "Bill", cell: ({ row }) => <Link to={`/bills/${row.original.id}`} className="text-sm font-mono font-medium" style={{ color: "var(--color-brand)" }}>{row.original.number}</Link> },
    { accessorKey: "date", header: "Date", cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{row.original.date}</span> },
    { accessorKey: "total", header: "Total", cell: ({ row }) => <span className="text-sm font-mono" style={{ color: "var(--color-text)" }}>PGK {Number(row.original.total).toLocaleString()}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];

  const pmtColumns: ColumnDef<SupplierPayment>[] = [
    { accessorKey: "number", header: "Payment", cell: ({ row }) => <span className="text-sm font-mono font-medium" style={{ color: "var(--color-brand)" }}>{row.original.number}</span> },
    { accessorKey: "date", header: "Date", cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{row.original.date}</span> },
    { accessorKey: "amount", header: "Amount", cell: ({ row }) => <span className="text-sm font-mono" style={{ color: "var(--color-text)" }}>PGK {Number(row.original.amount).toLocaleString()}</span> },
    { accessorKey: "paymentMethod", header: "Method", cell: ({ row }) => <span className="text-sm capitalize" style={{ color: "var(--color-text-secondary)" }}>{row.original.paymentMethod.replace("_", " ")}</span> },
    { accessorKey: "reference", header: "Reference", cell: ({ row }) => <span className="text-sm font-mono" style={{ color: "var(--color-text-secondary)" }}>{row.original.reference ?? "—"}</span> },
  ];

  const poColumns: ColumnDef<PurchaseOrder>[] = [
    { accessorKey: "number", header: "Order", cell: ({ row }) => <span className="text-sm font-mono font-medium" style={{ color: "var(--color-brand)" }}>{row.original.number}</span> },
    { accessorKey: "date", header: "Date", cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{row.original.date}</span> },
    { accessorKey: "total", header: "Total", cell: ({ row }) => <span className="text-sm font-mono" style={{ color: "var(--color-text)" }}>PGK {Number(row.original.total).toLocaleString()}</span> },
    { accessorKey: "status", header: "Status", cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title={supplier.name} subtitle={`Supplier ${supplier.code}`} />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="rounded-xl border p-4" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Total Billed</p>
          <p className="text-xl font-bold" style={{ color: "var(--color-text)" }}>PGK {totalBilled.toLocaleString()}</p>
        </div>
        <div className="rounded-xl border p-4" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Total Ordered</p>
          <p className="text-xl font-bold" style={{ color: "var(--color-text)" }}>PGK {totalOrdered.toLocaleString()}</p>
        </div>
        <div className="rounded-xl border p-4" style={{ backgroundColor: "var(--color-card)", borderColor: "var(--color-border)" }}>
          <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Total Paid</p>
          <p className="text-xl font-bold" style={{ color: "var(--color-success)" }}>PGK {totalPaid.toLocaleString()}</p>
        </div>
      </div>

      <div className="card p-6 mb-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Email</p>
            <p className="text-sm" style={{ color: "var(--color-text)" }}>{supplier.email || "—"}</p>
          </div>
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Phone</p>
            <p className="text-sm" style={{ color: "var(--color-text)" }}>{supplier.phone || "—"}</p>
          </div>
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Tax Number</p>
            <p className="text-sm font-mono" style={{ color: "var(--color-text)" }}>{supplier.taxNumber || "—"}</p>
          </div>
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Status</p>
            <StatusBadge status={supplier.isActive ? "active" : "inactive"} />
          </div>
          {supplier.address && (
            <div className="col-span-2">
              <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Address</p>
              <p className="text-sm" style={{ color: "var(--color-text)" }}>{supplier.address}</p>
            </div>
          )}
          {supplier.createdAt && (
            <div>
              <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Created</p>
              <p className="text-sm" style={{ color: "var(--color-text)" }}>{new Date(supplier.createdAt).toLocaleDateString()}</p>
            </div>
          )}
        </div>
      </div>

      <TabbedLayout
        tabs={[
          { id: "bills", label: "Bills", badge: bills.length, content: (
            <AdvancedDataTable columns={billColumns} data={bills} isLoading={billLoading} searchable={false} pageSize={10} emptyTitle="No bills" emptyDescription="This supplier has no bills yet." />
          )},
          { id: "purchase-orders", label: "Purchase Orders", badge: purchaseOrders.length, content: (
            <AdvancedDataTable columns={poColumns} data={purchaseOrders} isLoading={poLoading} searchable={false} pageSize={10} emptyTitle="No purchase orders" emptyDescription="This supplier has no purchase orders yet." />
          )},
          { id: "payments", label: "Payments", badge: payments.length, content: (
            <AdvancedDataTable columns={pmtColumns} data={payments} isLoading={pmtLoading} searchable={false} pageSize={10} emptyTitle="No payments" emptyDescription="This supplier has no payments yet." />
          )},
        ]}
      />
    </div>
  );
}
