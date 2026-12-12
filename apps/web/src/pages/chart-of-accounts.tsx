import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, ModalV2, EmptyState, ConfirmDialog } from "../components/index.js";
import { toast } from "react-hot-toast";
import { Link } from "react-router-dom";
import { type ColumnDef } from "@tanstack/react-table";

interface Account {
  id: string;
  code: string;
  name: string;
  type: string;
  subType: string | null;
  parentId: string | null;
  isActive: boolean;
  isSystem: boolean;
  currency: string;
}

const ACCOUNT_TYPES = [
  { value: "asset", label: "Assets" },
  { value: "liability", label: "Liabilities" },
  { value: "equity", label: "Equity" },
  { value: "income", label: "Income" },
  { value: "expense", label: "Expenses" },
  { value: "cogs", label: "Cost of Goods Sold" },
  { value: "other_income", label: "Other Income" },
  { value: "other_expense", label: "Other Expenses" },
];

export function ChartOfAccountsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [filterType, setFilterType] = useState("");
  const [form, setForm] = useState({
    code: "",
    name: "",
    type: "asset",
    subType: "",
    parentId: "",
    description: "",
  });

  const { data: accounts = [], isLoading } = useQuery({
    queryKey: ["accounts"],
    queryFn: async () => {
      const { data } = await api.get("/accounts");
      return data.data as Account[];
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: typeof form) => {
      return api.post("/accounts", {
        code: data.code,
        name: data.name,
        type: data.type,
        subType: data.subType || undefined,
        parentId: data.parentId || undefined,
        description: data.description || undefined,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
      setShowForm(false);
      setEditingId(null);
      setForm({ code: "", name: "", type: "asset", subType: "", parentId: "", description: "" });
      toast.success("Account created");
    },
    onError: () => toast.error("Failed to create account"),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, ...data }: { id: string } & typeof form) => {
      return api.put(`/accounts/${id}`, {
        code: data.code,
        name: data.name,
        type: data.type,
        subType: data.subType || undefined,
        parentId: data.parentId || undefined,
        description: data.description || undefined,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
      setShowForm(false);
      setEditingId(null);
      setForm({ code: "", name: "", type: "asset", subType: "", parentId: "", description: "" });
      toast.success("Account updated");
    },
    onError: () => toast.error("Failed to update account"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/accounts/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
      setDeletingId(null);
      toast.success("Account deleted");
    },
    onError: () => toast.error("Failed to delete account"),
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: string; isActive: boolean }) => {
      return api.put(`/accounts/${id}`, { isActive });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["accounts"] });
      toast.success("Account status updated");
    },
    onError: () => toast.error("Failed to update account status"),
  });

  function handleEdit(row: Account) {
    setForm({
      code: row.code,
      name: row.name,
      type: row.type,
      subType: row.subType || "",
      parentId: row.parentId || "",
      description: "",
    });
    setEditingId(row.id);
    setShowForm(true);
  }

  const filtered = filterType
    ? accounts.filter((a) => a.type === filterType)
    : accounts;

  const columns: ColumnDef<Account>[] = [
    { accessorKey: "code", header: "Code", cell: ({ row }) => <Link to={`/accounts/${row.original.id}`} className="text-sm font-mono font-medium" style={{ color: "var(--color-brand)" }}>{row.original.code}</Link> },
    { accessorKey: "name", header: "Name", cell: ({ row }) => <Link to={`/accounts/${row.original.id}`} className="text-sm" style={{ color: "var(--color-text)" }}>{row.original.name}</Link> },
    {
      accessorKey: "type",
      header: "Type",
      cell: ({ row }) => (
        <span className="badge-brand">{row.original.type}</span>
      ),
    },
    {
      accessorKey: "isActive",
      header: "Active",
      cell: ({ row }) => (
        <div className="text-center">
          <button
            onClick={(e) => { e.stopPropagation(); toggleMutation.mutate({ id: row.original.id, isActive: !row.original.isActive }); }}
            disabled={row.original.isSystem}
            className={`w-9 h-5 rounded-full transition-colors relative ${row.original.isActive ? "bg-success-500" : ""} ${row.original.isSystem ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
            style={!row.original.isActive ? { backgroundColor: "var(--color-border)" } : undefined}
          >
            <div className={`w-3.5 h-3.5 rounded-full bg-white absolute top-0.5 transition-transform shadow-sm ${row.original.isActive ? "translate-x-4.5" : "translate-x-0.5"}`} />
          </button>
        </div>
      ),
    },
    {
      accessorKey: "isSystem",
      header: "System",
      cell: ({ row }) => <div className="text-center">{row.original.isSystem ? <span className="text-xs" style={{ color: "var(--color-text-muted)" }}>Yes</span> : null}</div>,
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <div className="flex items-center justify-end gap-1">
          <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
          <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
        </div>
      ),
    },
  ];

  const activeCount = accounts.filter((a) => a.isActive).length;
  const systemCount = accounts.filter((a) => a.isSystem).length;
  const typeCount = new Set(accounts.map((a) => a.type)).size;

  return (
    <div className="page-container">
      <PageHeaderV2
        title="Chart of Accounts"
        subtitle="Structure your general ledger with a clean, organized account list."
        actions={
          <button className="btn-primary" onClick={() => setShowForm(true)}>
            New Account
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        {[
          { label: "Total accounts", value: String(accounts.length), note: "Ledger accounts", tone: "text-slate-900 dark:text-slate-100" },
          { label: "Active", value: String(activeCount), note: "Available for posting", tone: "text-emerald-600 dark:text-emerald-400" },
          { label: "System accounts", value: String(systemCount), note: "Protected defaults", tone: "text-blue-600 dark:text-blue-400" },
          { label: "Account types", value: String(typeCount), note: "In use", tone: "text-slate-900 dark:text-slate-100" },
        ].map((card) => (
          <div key={card.label} className="card p-4">
            <p className="text-xs font-medium uppercase tracking-[0.08em]" style={{ color: "var(--color-text-muted)" }}>{card.label}</p>
            <p className={`mt-2 text-2xl font-semibold tracking-tight ${card.tone}`}>{card.value}</p>
            <p className="mt-1 text-xs" style={{ color: "var(--color-text-secondary)" }}>{card.note}</p>
          </div>
        ))}
      </div>

      <div className="card mb-4 p-4">
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <label className="label">Filter by Type</label>
            <select
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="select"
            >
              <option value="">All Types</option>
              {ACCOUNT_TYPES.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <AdvancedDataTable
        columns={columns}
        data={filtered}
        isLoading={isLoading}
        searchable={true}
        pageSize={10}
        exportable={true}
        exportFilename="chart-of-accounts"
        title="All accounts"
        subtitle="Search and manage your chart of accounts"
        emptyTitle="No accounts found"
        emptyDescription="Create your first account to get started."
        emptyAction={
          <button className="btn-primary" onClick={() => setShowForm(true)}>
            Create Account
          </button>
        }
      />

      <ModalV2
        open={showForm}
        onClose={() => { setShowForm(false); setEditingId(null); }}
        title={editingId ? "Edit Account" : "Create Account"}
        footer={
          <>
            <button className="btn-secondary" onClick={() => setShowForm(false)}>
              Cancel
            </button>
            {editingId ? (
              <button
                className="btn-primary"
                onClick={() => updateMutation.mutate({ id: editingId, ...form })}
                disabled={updateMutation.isPending || !form.code || !form.name}
              >
                {updateMutation.isPending ? "Updating..." : "Update"}
              </button>
            ) : (
              <button
                className="btn-primary"
                onClick={() => createMutation.mutate(form)}
                disabled={createMutation.isPending || !form.code || !form.name}
              >
                {createMutation.isPending ? "Creating..." : "Create Account"}
              </button>
            )}
          </>
        }
      >
        {createMutation.isError && !editingId && (
          <div className="bg-danger-50 text-danger-700 text-sm p-3 rounded-lg mb-4">
            {(createMutation.error as unknown as { response?: { data?: { error?: string } } })?.response?.data?.error || "Failed to create account"}
          </div>
        )}
        {updateMutation.isError && editingId && (
          <div className="bg-danger-50 text-danger-700 text-sm p-3 rounded-lg mb-4">
            {(updateMutation.error as unknown as { response?: { data?: { error?: string } } })?.response?.data?.error || "Failed to update account"}
          </div>
        )}
        <div className="grid grid-cols-3 gap-4">
          <div>
            <label className="label">Code</label>
            <input
              value={form.code}
              onChange={(e) => setForm((p) => ({ ...p, code: e.target.value }))}
              className="input"
            />
          </div>
          <div>
            <label className="label">Name</label>
            <input
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              className="input"
            />
          </div>
          <div>
            <label className="label">Type</label>
            <select
              value={form.type}
              onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}
              className="select"
            >
              {ACCOUNT_TYPES.map((t) => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </div>
        </div>
      </ModalV2>

      <ConfirmDialog
        open={!!deletingId}
        title="Delete"
        message="Are you sure you want to delete this item? This action cannot be undone."
        confirmLabel="Delete"
        variant="danger"
        onConfirm={() => deletingId && deleteMutation.mutate(deletingId)}
        onClose={() => setDeletingId(null)}
      />
    </div>
  );
}
