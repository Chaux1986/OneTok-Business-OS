import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, ConfirmDialog } from "../components/index.js";

interface BankAccount {
  id: string; accountName: string; bankName: string; accountNumber: string;
  accountType: string; currency: string; currentBalance: string; isActive: boolean;
}

export function BankAccountsPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ accountName: "", bankName: "", accountNumber: "", accountType: "savings", currency: "PGK", openingBalance: "0" });
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const { data: accounts = [], isLoading } = useQuery({
    queryKey: ["bank-accounts"],
    queryFn: async () => { const { data } = await api.get("/bank-accounts"); return data.data as BankAccount[]; },
  });

  const createMutation = useMutation({
    mutationFn: async (d: typeof form) => api.post("/bank-accounts", d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["bank-accounts"] }); setShowForm(false); setForm({ accountName: "", bankName: "", accountNumber: "", accountType: "savings", currency: "PGK", openingBalance: "0" }); toast.success("Bank account created"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const updateMutation = useMutation({
    mutationFn: async (d: typeof form) => api.put(`/bank-accounts/${editingId}`, d),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["bank-accounts"] }); setShowForm(false); setEditingId(null); setForm({ accountName: "", bankName: "", accountNumber: "", accountType: "savings", currency: "PGK", openingBalance: "0" }); toast.success("Bank account updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/bank-accounts/${id}`),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["bank-accounts"] }); setDeletingId(null); toast.success("Bank account deleted"); },
    onError: () => toast.error("Failed to delete"),
  });

  const columns: ColumnDef<BankAccount>[] = [
    { accessorKey: "bankName", header: "Bank", cell: (info) => <span className="text-sm" style={{ color: "var(--color-text)" }}>{info.getValue<string>()}</span> },
    { accessorKey: "accountName", header: "Account Name", cell: ({ row }) => <Link to={`/bank-accounts/${row.original.id}`} className="text-sm font-medium" style={{ color: "var(--color-brand)" }}>{row.original.accountName}</Link> },
    { accessorKey: "accountNumber", header: "Account #", cell: (info) => <span className="text-sm font-mono" style={{ color: "var(--color-text-secondary)" }}>{info.getValue<string>()}</span> },
    { accessorKey: "accountType", header: "Type", cell: (info) => <span className="text-sm capitalize" style={{ color: "var(--color-text-secondary)" }}>{(info.getValue<string>()).replace("_", " ")}</span> },
    {
      accessorKey: "currentBalance",
      header: "Balance",
      cell: (info) => {
        const row = info.row.original;
        return <span className="text-sm font-mono font-medium" style={{ color: "var(--color-text)" }}>{Number(row.currentBalance).toLocaleString("en-PG", { style: "currency", currency: row.currency })}</span>;
      },
    },
    {
      accessorKey: "isActive",
      header: "Active",
      cell: (info) => <StatusBadge status={info.getValue<boolean>() ? "active" : "inactive"} />,
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <div className="text-right flex items-center justify-end gap-1">
          <button onClick={(e) => { e.stopPropagation(); handleEdit(row.original); }} className="btn-ghost text-xs">Edit</button>
          <button onClick={(e) => { e.stopPropagation(); setDeletingId(row.original.id); }} className="btn-ghost text-xs text-danger-600">Delete</button>
        </div>
      ),
    },
  ];

  function handleEdit(row: BankAccount) {
    setForm({ accountName: row.accountName, bankName: row.bankName, accountNumber: row.accountNumber, accountType: row.accountType, currency: row.currency, openingBalance: row.currentBalance });
    setEditingId(row.id);
    setShowForm(true);
  }

  return (
    <div className="page-container">
      <PageHeaderV2
        title="Bank Accounts"
        subtitle={`${accounts.length} accounts`}
        actions={<button className="btn-primary" onClick={() => setShowForm(true)}>New Account</button>}
      />

      {isLoading ? (
        <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>Loading...</p>
      ) : (
        <div className="card">
          <AdvancedDataTable
            columns={columns}
            data={accounts}
            searchable={true}
            pageSize={10}
          />
        </div>
      )}

      <ModalV2
        open={showForm}
        onClose={() => { setShowForm(false); setEditingId(null); }}
        title={editingId ? "Edit Bank Account" : "Create Bank Account"}
        footer={
          <>
            <button className="btn-secondary" onClick={() => { setShowForm(false); setEditingId(null); }}>Cancel</button>
            <button className="btn-primary" onClick={() => editingId ? updateMutation.mutate(form) : createMutation.mutate(form)} disabled={!form.accountName || !form.bankName}>
              {editingId ? "Update" : "Create"}
            </button>
          </>
        }
      >
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label">Account Name</label>
            <input value={form.accountName} onChange={(e) => setForm((p) => ({ ...p, accountName: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Bank Name</label>
            <input value={form.bankName} onChange={(e) => setForm((p) => ({ ...p, bankName: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Account Number</label>
            <input value={form.accountNumber} onChange={(e) => setForm((p) => ({ ...p, accountNumber: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Account Type</label>
            <select value={form.accountType} onChange={(e) => setForm((p) => ({ ...p, accountType: e.target.value }))} className="select">
              <option value="savings">Savings</option>
              <option value="current">Current</option>
              <option value="fixed_deposit">Fixed Deposit</option>
            </select>
          </div>
          <div>
            <label className="label">Currency</label>
            <select value={form.currency} onChange={(e) => setForm((p) => ({ ...p, currency: e.target.value }))} className="select">
              <option value="PGK">PGK</option>
              <option value="USD">USD</option>
              <option value="AUD">AUD</option>
            </select>
          </div>
          <div>
            <label className="label">Opening Balance</label>
            <input type="number" value={form.openingBalance} onChange={(e) => setForm((p) => ({ ...p, openingBalance: e.target.value }))} className="input" />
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
