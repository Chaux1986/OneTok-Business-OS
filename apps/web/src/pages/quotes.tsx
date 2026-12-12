import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";
import { toast } from "react-hot-toast";

interface Quote {
  id: string;
  number: string;
  customerId: string;
  date: string;
  validUntil: string | null;
  status: string;
  subtotal: string;
  taxAmount: string;
  total: string;
  description: string | null;
  notes: string | null;
  createdAt: string;
}

interface Customer {
  id: string;
  name: string;
}

interface QuoteLineInput {
  description: string;
  quantity: string;
  unitPrice: string;
  discount: string;
  taxRate: string;
}

function formatCurrency(val: string) {
  return Number(val).toLocaleString(undefined, { minimumFractionDigits: 2 });
}

export function QuotesPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showCreate, setShowCreate] = useState(false);
  const [acceptId, setAcceptId] = useState<string | null>(null);
  const [voidId, setVoidId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState("");

  const { data: quotes = [], isLoading } = useQuery({
    queryKey: ["quotes", statusFilter],
    queryFn: async () => {
      const url = statusFilter ? `/quotes?status=${statusFilter}` : "/quotes";
      const { data } = await api.get(url);
      return data.data as Quote[];
    },
  });

  const { data: customers = [] } = useQuery({
    queryKey: ["customers"],
    queryFn: async () => {
      const { data } = await api.get("/customers");
      return data.data as Customer[];
    },
  });

  const customerMap = new Map(customers.map((c) => [c.id, c.name]));

  const acceptMutation = useMutation({
    mutationFn: async (id: string) => api.post(`/quotes/${id}/accept`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["quotes"] }); toast.success("Quote accepted"); setAcceptId(null); },
    onError: () => toast.error("Failed to accept quote"),
  });

  const voidMutation = useMutation({
    mutationFn: async (id: string) => api.post(`/quotes/${id}/void`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["quotes"] }); toast.success("Quote voided"); setVoidId(null); },
    onError: () => toast.error("Failed to void quote"),
  });

  const columns: ColumnDef<Quote>[] = [
    { accessorKey: "number", header: "Number", cell: ({ row }) => <span className="text-sm font-mono font-semibold" style={{ color: "var(--color-text)" }}>{row.original.number}</span> },
    {
      id: "customer",
      header: "Customer",
      cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{customerMap.get(row.original.customerId) || row.original.customerId.slice(0, 8)}</span>,
    },
    { accessorKey: "date", header: "Date", cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{row.original.date}</span> },
    {
      accessorKey: "total",
      header: "Total",
      cell: ({ row }) => <div className="text-right"><span className="text-sm font-mono font-medium" style={{ color: "var(--color-text)" }}>${formatCurrency(row.original.total)}</span></div>,
    },
    {
      id: "status",
      header: "Status",
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <div className="flex items-center justify-end gap-1">
          {row.original.status === "draft" && (
            <>
              <button onClick={(e) => { e.stopPropagation(); setAcceptId(row.original.id); }} className="btn-ghost text-xs">Accept</button>
              <button onClick={(e) => { e.stopPropagation(); setVoidId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Void</button>
            </>
          )}
        </div>
      ),
    },
  ];

  const totalValue = quotes.reduce((s, q) => s + Number(q.total || 0), 0);
  const draftCount = quotes.filter((q) => q.status === "draft").length;
  const acceptedCount = quotes.filter((q) => q.status === "accepted").length;

  return (
    <div className="page-container">
      <PageHeaderV2 title="Quotes" subtitle="Create and track sales proposals from draft to acceptance."
        actions={
          <button onClick={() => setShowCreate(true)} className="btn-primary">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            New Quote
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        {[
          { label: "Total quotes", value: String(quotes.length), note: "All proposals", tone: "text-slate-900 dark:text-slate-100" },
          { label: "Draft", value: String(draftCount), note: "Awaiting action", tone: "text-blue-600 dark:text-blue-400" },
          { label: "Accepted", value: String(acceptedCount), note: "Won proposals", tone: "text-emerald-600 dark:text-emerald-400" },
          { label: "Total value", value: `$${formatCurrency(String(totalValue))}`, note: "Quoted amount", tone: "text-slate-900 dark:text-slate-100" },
        ].map((card) => (
          <div key={card.label} className="card p-4">
            <p className="text-xs font-medium uppercase tracking-[0.08em]" style={{ color: "var(--color-text-muted)" }}>{card.label}</p>
            <p className={`mt-2 text-2xl font-semibold tracking-tight ${card.tone}`}>{card.value}</p>
            <p className="mt-1 text-xs" style={{ color: "var(--color-text-secondary)" }}>{card.note}</p>
          </div>
        ))}
      </div>

      <div className="card mb-4 p-3 flex items-center gap-2 flex-wrap">
        <span className="text-xs font-medium mr-1" style={{ color: "var(--color-text-secondary)" }}>Status</span>
        {["", "draft", "accepted", "voided"].map((s) => (
          <button key={s} onClick={() => setStatusFilter(s)}
            className={`text-xs px-3 py-1.5 rounded-lg font-medium transition-colors border ${statusFilter === s ? "bg-brand-600 text-white border-transparent" : ""}`}
            style={statusFilter !== s ? { color: "var(--color-text-secondary)", backgroundColor: "var(--color-surface)", borderColor: "var(--color-border)" } : {}}
          >
            {s || "All"}
          </button>
        ))}
      </div>

      <AdvancedDataTable
        columns={columns}
        data={quotes}
        isLoading={isLoading}
        searchable={true}
        pageSize={10}
        exportable={true}
        exportFilename="quotes"
        title="All quotes"
        subtitle="Search and manage sales quotes"
        onRowClick={(row) => navigate(`/quotes/${row.id}`)}
        emptyTitle="No quotes yet"
        emptyDescription="Create your first quote to start tracking sales proposals."
      />

      <QuoteCreateModal open={showCreate} onClose={() => setShowCreate(false)} customers={customers} />

        <ConfirmDialog
          open={!!acceptId}
          title="Accept Quote"
          message="Are you sure you want to accept this quote? This action cannot be undone."
          confirmLabel="Accept"
          onConfirm={() => acceptId && acceptMutation.mutate(acceptId)}
          onClose={() => setAcceptId(null)}
        />

        <ConfirmDialog
          open={!!voidId}
          title="Void Quote"
          message="Are you sure you want to void this quote?"
          confirmLabel="Void"
          variant="danger"
          onConfirm={() => voidId && voidMutation.mutate(voidId)}
          onClose={() => setVoidId(null)}
        />
    </div>
  );
}

function QuoteCreateModal({ open, onClose, customers }: { open: boolean; onClose: () => void; customers: Customer[] }) {
  const queryClient = useQueryClient();
  const [customerId, setCustomerId] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [validUntil, setValidUntil] = useState("");
  const [description, setDescription] = useState("");
  const [notes, setNotes] = useState("");
  const [lines, setLines] = useState<QuoteLineInput[]>([
    { description: "", quantity: "1", unitPrice: "0", discount: "0", taxRate: "10" },
  ]);

  const createMutation = useMutation({
    mutationFn: async (d: { customerId: string; date: string; validUntil?: string; description?: string; notes?: string; lines: QuoteLineInput[] }) => api.post("/quotes", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["quotes"] }); toast.success("Quote created"); onClose(); },
    onError: () => toast.error("Failed to create quote"),
  });

  function addLine() {
    setLines([...lines, { description: "", quantity: "1", unitPrice: "0", discount: "0", taxRate: "10" }]);
  }

  function updateLine(idx: number, field: keyof QuoteLineInput, value: string) {
    const next = lines.map((l, i) => i === idx ? { ...l, [field]: value } : l);
    setLines(next);
  }

  function removeLine(idx: number) {
    if (lines.length <= 1) return;
    setLines(lines.filter((_, i) => i !== idx));
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!customerId) { toast.error("Please select a customer"); return; }
    createMutation.mutate({ customerId, date, validUntil: validUntil || undefined, description: description || undefined, notes: notes || undefined, lines });
  }

  return (
    <ModalV2 open={open} onClose={onClose} title="Create Quote" size="lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Customer</label>
            <select value={customerId} onChange={(e) => setCustomerId(e.target.value)} className="select" required>
              <option value="">Select customer</option>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Date</label>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input" required />
          </div>
          <div>
            <label className="label">Valid Until</label>
            <input type="date" value={validUntil} onChange={(e) => setValidUntil(e.target.value)} className="input" />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="label !mb-0">Line Items</label>
            <button type="button" onClick={addLine} className="btn-ghost text-xs">+ Add Line</button>
          </div>
          <div className="space-y-2 max-h-[250px] overflow-y-auto">
            {lines.map((line, i) => (
              <div key={i} className="flex gap-2 items-start">
                <input type="text" value={line.description} onChange={(e) => updateLine(i, "description", e.target.value)} placeholder="Description" className="input flex-1 min-w-0 text-xs" required />
                <input type="number" value={line.quantity} onChange={(e) => updateLine(i, "quantity", e.target.value)} className="input w-16 text-xs" min="1" step="1" />
                <input type="number" value={line.unitPrice} onChange={(e) => updateLine(i, "unitPrice", e.target.value)} placeholder="Price" className="input w-24 text-xs" min="0" step="0.01" />
                <input type="number" value={line.discount} onChange={(e) => updateLine(i, "discount", e.target.value)} placeholder="Disc" className="input w-20 text-xs" min="0" step="0.01" />
                <input type="number" value={line.taxRate} onChange={(e) => updateLine(i, "taxRate", e.target.value)} className="input w-16 text-xs" min="0" max="100" step="0.1" />
                <button type="button" onClick={() => removeLine(i)} className="btn-icon !w-7 !h-7 flex-shrink-0 mt-0.5" style={{ color: "var(--color-text-muted)" }}>
                  <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ))}
          </div>
        </div>

        <div>
          <label className="label">Description</label>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} className="input" rows={2} />
        </div>

        <div>
          <label className="label">Notes</label>
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} className="input" rows={2} />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="btn-ghost text-sm">Cancel</button>
          <button type="submit" className="btn-primary text-sm" disabled={createMutation.isPending}>
            {createMutation.isPending ? "Creating..." : "Create Quote"}
          </button>
        </div>
      </form>
    </ModalV2>
  );
}
