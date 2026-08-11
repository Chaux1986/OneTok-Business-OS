import { useParams, useNavigate } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable, ModalV2 } from "../components/index.js";
import type { ColumnDef } from "@tanstack/react-table";
import { toast } from "react-hot-toast";
import { useState } from "react";

interface StatementLine {
  id: string; date: string; description: string | null;
  reference: string | null; debitAmount: string; creditAmount: string;
  isMatched: string;
}

export function BankStatementDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [showImport, setShowImport] = useState(false);
  const [csvLines, setCsvLines] = useState("");

  const { data: lines = [], isLoading } = useQuery({
    queryKey: ["bank-statement-lines", id],
    queryFn: async () => { const { data } = await api.get(`/bank-statements/${id}/lines`); return data.data as StatementLine[]; },
    enabled: !!id,
  });

  const importMutation = useMutation({
    mutationFn: async (lines: Array<Record<string, unknown>>) => api.post(`/bank-statements/${id}/lines/import`, lines),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["bank-statement-lines", id] }); setShowImport(false); setCsvLines(""); toast.success("Lines imported"); },
    onError: (err: Error) => toast.error(err.message),
  });

  const columns: ColumnDef<StatementLine>[] = [
    { accessorKey: "date", header: "Date", cell: ({ row }) => <span className="text-sm font-mono">{new Date(row.original.date).toLocaleDateString()}</span> },
    { accessorKey: "description", header: "Description", cell: ({ row }) => <span className="text-sm">{row.original.description || "—"}</span> },
    { accessorKey: "reference", header: "Reference", cell: ({ row }) => <span className="text-sm font-mono">{row.original.reference || "—"}</span> },
    { accessorKey: "debitAmount", header: "Debit", cell: ({ row }) => <span className="text-sm font-mono text-danger-600">{Number(row.original.debitAmount).toLocaleString()}</span> },
    { accessorKey: "creditAmount", header: "Credit", cell: ({ row }) => <span className="text-sm font-mono text-success-600">{Number(row.original.creditAmount).toLocaleString()}</span> },
    { accessorKey: "isMatched", header: "Status", cell: ({ row }) => <span className="text-sm">{row.original.isMatched === "matched" ? "✓ Matched" : "○ Unmatched"}</span> },
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Statement Lines" subtitle={`Statement ${id}`}
        actions={<div className="flex gap-2"><button className="btn-secondary text-xs" onClick={() => navigate("/bank-statements")}>Back</button><button className="btn-primary text-xs" onClick={() => setShowImport(true)}>Import CSV</button></div>}
      />
      <div className="card">
        <AdvancedDataTable columns={columns} data={lines} isLoading={isLoading} searchable={false} pageSize={25}
          emptyTitle="No lines" emptyDescription="Import CSV data or add lines manually."
        />
      </div>
      <ModalV2 open={showImport} onClose={() => setShowImport(false)} title="Import CSV Lines"
        footer={<><button className="btn-secondary" onClick={() => setShowImport(false)}>Cancel</button><button className="btn-primary" onClick={() => {
          const parsed = csvLines.split("\n").filter(Boolean).map((line) => {
            const [date, description, reference, debitAmount, creditAmount] = line.split(",");
            return { date: date?.trim(), description: description?.trim(), reference: reference?.trim(), debitAmount: debitAmount?.trim() || "0", creditAmount: creditAmount?.trim() || "0" };
          });
          importMutation.mutate(parsed);
        }} disabled={!csvLines.trim()}>Import</button></>}
      >
        <p className="text-sm mb-2" style={{ color: "var(--color-text-secondary)" }}>Paste CSV data: date, description, reference, debit, credit</p>
        <textarea value={csvLines} onChange={(e) => setCsvLines(e.target.value)} className="input font-mono text-xs" rows={10} placeholder="2024-01-15,Payment to vendor,INV-001,,1500.00&#10;2024-01-16,Customer payment,RCP-002,2000.00," />
      </ModalV2>
    </div>
  );
}
