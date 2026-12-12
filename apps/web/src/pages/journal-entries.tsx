import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, StatusBadge, ModalV2, EmptyState, ConfirmDialog } from "../components/index.js";
import { toast } from "react-hot-toast";
import { Link } from "react-router-dom";
import { type ColumnDef } from "@tanstack/react-table";
import { sumDecimal } from "../lib/money.js";

interface JournalEntry {
  id: string;
  number: string;
  date: string;
  type: string;
  status: string;
  description: string | null;
  reference: string | null;
  lines?: JournalLine[];
}

interface JournalLine {
  id: string;
  accountId: string;
  debit: string;
  credit: string;
  description: string | null;
}

interface Account {
  id: string;
  code: string;
  name: string;
}

export function JournalEntriesPage() {
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [form, setForm] = useState({
    date: new Date().toISOString().split("T")[0],
    type: "general",
    description: "",
    reference: "",
    lines: [
      { accountId: "", debit: "", credit: "" },
      { accountId: "", debit: "", credit: "" },
    ] as { accountId: string; debit: string; credit: string }[],
  });

  const { data: entries = [], isLoading } = useQuery({
    queryKey: ["journal-entries"],
    queryFn: async () => {
      const { data } = await api.get("/journal-entries");
      return data.data as JournalEntry[];
    },
  });

  const { data: accounts = [] } = useQuery({
    queryKey: ["accounts"],
    queryFn: async () => {
      const { data } = await api.get("/accounts");
      return data.data as Account[];
    },
  });

  const { data: selectedEntry } = useQuery({
    queryKey: ["journal-entry", selectedId],
    queryFn: async () => {
      const { data } = await api.get(`/journal-entries/${selectedId}`);
      return data.data as JournalEntry;
    },
    enabled: !!selectedId,
  });

  const createMutation = useMutation({
    mutationFn: async (data: typeof form) => api.post("/journal-entries", data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["journal-entries"] });
      setShowForm(false);
      setEditingId(null);
      toast.success("Journal entry created");
    },
    onError: () => toast.error("Failed to create journal entry"),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, ...data }: { id: string } & typeof form) => api.put(`/journal-entries/${id}`, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["journal-entries"] });
      queryClient.invalidateQueries({ queryKey: ["journal-entry", editingId] });
      setShowForm(false);
      setEditingId(null);
      toast.success("Journal entry updated");
    },
    onError: () => toast.error("Failed to update journal entry"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/journal-entries/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["journal-entries"] });
      setDeletingId(null);
      if (selectedId === deletingId) setSelectedId(null);
      toast.success("Journal entry deleted");
    },
    onError: () => toast.error("Failed to delete journal entry"),
  });

  const postMutation = useMutation({
    mutationFn: async (id: string) => api.post(`/journal-entries/${id}/post`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["journal-entries"] });
      queryClient.invalidateQueries({ queryKey: ["journal-entry", selectedId] });
      toast.success("Journal entry posted");
    },
    onError: () => toast.error("Failed to post journal entry"),
  });

  const voidMutation = useMutation({
    mutationFn: async ({ id, reason }: { id: string; reason: string }) => {
      return api.post(`/journal-entries/${id}/void`, { reason });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["journal-entries"] });
      setSelectedId(null);
      toast.success("Journal entry voided");
    },
    onError: () => toast.error("Failed to void journal entry"),
  });

  function handleEdit(row: JournalEntry) {
    setForm({
      date: row.date,
      type: row.type,
      description: row.description || "",
      reference: row.reference || "",
      lines: row.lines?.map((l) => ({ accountId: l.accountId, debit: l.debit, credit: l.credit })) || [
        { accountId: "", debit: "", credit: "" },
        { accountId: "", debit: "", credit: "" },
      ],
    });
    setEditingId(row.id);
    setShowForm(true);
  }

  function addLine() {
    setForm((p) => ({
      ...p,
      lines: [...p.lines, { accountId: "", debit: "", credit: "" }],
    }));
  }

  function updateLine(index: number, field: string, value: string) {
    setForm((p) => ({
      ...p,
      lines: p.lines.map((l, i) => (i === index ? { ...l, [field]: value } : l)),
    }));
  }

  const totalDebit = Number(sumDecimal(form.lines.map((l) => l.debit)));
  const totalCredit = Number(sumDecimal(form.lines.map((l) => l.credit)));
  const isBalanced = sumDecimal(form.lines.map((l) => l.debit)) === sumDecimal(form.lines.map((l) => l.credit));

  const columns: ColumnDef<JournalEntry>[] = [
    { accessorKey: "number", header: "Number", cell: ({ row }) => <Link to={`/journal/${row.original.id}`} className="text-sm font-mono font-medium" style={{ color: "var(--color-brand)" }}>{row.original.number}</Link> },
    { accessorKey: "date", header: "Date", cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text)" }}>{row.original.date}</span> },
    { accessorKey: "description", header: "Description", cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{row.original.description || "—"}</span> },
    {
      accessorKey: "status",
      header: "Status",
      cell: ({ row }) => <div className="text-center"><StatusBadge status={row.original.status} /></div>,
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

  const postedCount = entries.filter((e) => e.status === "posted").length;
  const draftCount = entries.filter((e) => e.status === "draft").length;
  const manualCount = entries.filter((e) => e.type === "manual" || e.type === "general").length;

  return (
    <div className="page-container">
      <PageHeaderV2
        title="Journal Entries"
        subtitle="Record, review, and post accounting journals with confidence."
        actions={
          <button className="btn-primary" onClick={() => setShowForm(true)}>
            New Entry
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        {[
          { label: "Total entries", value: String(entries.length), note: "All journal entries", tone: "text-slate-900 dark:text-slate-100" },
          { label: "Posted", value: String(postedCount), note: "Finalized journals", tone: "text-emerald-600 dark:text-emerald-400" },
          { label: "Drafts", value: String(draftCount), note: "Pending review/posting", tone: "text-amber-600 dark:text-amber-400" },
          { label: "Manual/General", value: String(manualCount), note: "Manually created", tone: "text-blue-600 dark:text-blue-400" },
        ].map((card) => (
          <div key={card.label} className="card p-4">
            <p className="text-xs font-medium uppercase tracking-[0.08em]" style={{ color: "var(--color-text-muted)" }}>{card.label}</p>
            <p className={`mt-2 text-2xl font-semibold tracking-tight ${card.tone}`}>{card.value}</p>
            <p className="mt-1 text-xs" style={{ color: "var(--color-text-secondary)" }}>{card.note}</p>
          </div>
        ))}
      </div>

      <div className="flex gap-6">
        <div className="flex-1">
          <AdvancedDataTable
            columns={columns}
            data={entries}
            isLoading={isLoading}
            searchable={true}
            pageSize={10}
            exportable={true}
            exportFilename="journal-entries"
            title="All journal entries"
            subtitle="Search and manage journal entries"
            emptyTitle="No journal entries"
            emptyDescription="Create your first journal entry to get started."
            onRowClick={(row) => setSelectedId(row.id)}
          />
        </div>

        {selectedEntry && (
          <div className="card w-96 p-6 h-fit sticky top-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold" style={{ color: "var(--color-text)" }}>{selectedEntry.number}</h2>
              <StatusBadge status={selectedEntry.status} />
            </div>

            <div className="space-y-2 text-sm mb-4">
              <p><span style={{ color: "var(--color-text-muted)" }}>Date:</span> {selectedEntry.date}</p>
              <p><span style={{ color: "var(--color-text-muted)" }}>Type:</span> {selectedEntry.type}</p>
              {selectedEntry.description && (
                <p><span style={{ color: "var(--color-text-muted)" }}>Description:</span> {selectedEntry.description}</p>
              )}
            </div>

            {selectedEntry.lines && (
              <div className="border-t pt-4" style={{ borderColor: "var(--color-border)" }}>
                <h3 className="text-xs font-medium uppercase mb-2" style={{ color: "var(--color-text-muted)" }}>Lines</h3>
                {selectedEntry.lines.map((line) => {
                  const account = accounts.find((a) => a.id === line.accountId);
                  return (
                    <div key={line.id} className="flex justify-between text-sm py-1">
                      <span style={{ color: "var(--color-text-secondary)" }}>{account?.code} {account?.name}</span>
                      <span className="font-mono">
                        {Number(line.debit) > 0 ? `DR ${Number(line.debit).toLocaleString()}` : ""}
                        {Number(line.credit) > 0 ? `CR ${Number(line.credit).toLocaleString()}` : ""}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {selectedEntry.status === "draft" && (
              <div className="border-t pt-4 mt-4 flex gap-2" style={{ borderColor: "var(--color-border)" }}>
                <button
                  onClick={() => postMutation.mutate(selectedEntry.id)}
                  disabled={postMutation.isPending}
                  className="btn-primary flex-1"
                >
                  Post
                </button>
                <button
                  onClick={() => {
                    const reason = prompt("Reason for voiding:");
                    if (reason) voidMutation.mutate({ id: selectedEntry.id, reason });
                  }}
                  className="btn-danger"
                >
                  Void
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      <ModalV2
        open={showForm}
        onClose={() => { setShowForm(false); setEditingId(null); }}
        title={editingId ? "Edit Journal Entry" : "Create Journal Entry"}
        size="lg"
        footer={
          <>
            <button className="btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
            {editingId ? (
              <button
                className="btn-primary"
                onClick={() => updateMutation.mutate({ id: editingId, ...form })}
                disabled={updateMutation.isPending || !isBalanced}
              >
                {updateMutation.isPending ? "Updating..." : "Update"}
              </button>
            ) : (
              <button
                className="btn-primary"
                onClick={() => createMutation.mutate(form)}
                disabled={createMutation.isPending || !isBalanced}
              >
                {createMutation.isPending ? "Creating..." : "Create Entry"}
              </button>
            )}
          </>
        }
      >
        <div className="grid grid-cols-3 gap-4 mb-4">
          <div>
            <label className="label">Date</label>
            <input type="date" value={form.date} onChange={(e) => setForm((p) => ({ ...p, date: e.target.value }))} className="input" />
          </div>
          <div>
            <label className="label">Type</label>
            <select value={form.type} onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))} className="select">
              <option value="general">General</option>
              <option value="manual">Manual</option>
              <option value="adjusting">Adjusting</option>
              <option value="reversing">Reversing</option>
            </select>
          </div>
          <div>
            <label className="label">Reference</label>
            <input value={form.reference} onChange={(e) => setForm((p) => ({ ...p, reference: e.target.value }))} className="input" />
          </div>
        </div>

        <div className="mb-4">
          <label className="label">Description</label>
          <input value={form.description} onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))} className="input" />
        </div>

        <div className="space-y-2">
          {form.lines.map((line, i) => (
            <div key={i} className="flex gap-2 items-center">
              <select value={line.accountId} onChange={(e) => updateLine(i, "accountId", e.target.value)} className="select flex-1">
                <option value="">Select account</option>
                {accounts.map((a) => (
                  <option key={a.id} value={a.id}>{a.code} - {a.name}</option>
                ))}
              </select>
              <input placeholder="Debit" value={line.debit} onChange={(e) => updateLine(i, "debit", e.target.value)} className="input w-32 text-right" />
              <input placeholder="Credit" value={line.credit} onChange={(e) => updateLine(i, "credit", e.target.value)} className="input w-32 text-right" />
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between mt-4">
          <button onClick={addLine} className="text-sm text-brand-600 hover:text-brand-700 font-medium">
            + Add Line
          </button>
          <div className="flex items-center gap-4 text-sm">
            <span>Debit: <strong>{totalDebit.toLocaleString()}</strong></span>
            <span>Credit: <strong>{totalCredit.toLocaleString()}</strong></span>
            <span className={isBalanced ? "text-success-600" : "text-danger-600"}>
              {isBalanced ? "Balanced" : "Not Balanced"}
            </span>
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
