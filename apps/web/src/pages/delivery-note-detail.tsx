import { useParams, useNavigate, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2, EmptyState, StatusBadge } from "../components/index.js";

export function DeliveryNoteDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: note, isLoading, error } = useQuery({
    queryKey: ["delivery-note", id],
    queryFn: async () => { const { data } = await api.get(`/delivery-notes/${id}`); return data.data as any; },
    enabled: !!id,
  });

  if (isLoading) return <div className="page-container"><div className="animate-pulse space-y-4"><div className="h-8 w-48 rounded" style={{ backgroundColor: "var(--color-surface)" }} /><div className="h-32 rounded" style={{ backgroundColor: "var(--color-surface)" }} /></div></div>;
  if (error || !note) return <div className="page-container"><EmptyState title="Not found" description="Delivery note could not be loaded." action={<Link to="/delivery-notes" className="btn-primary">Back</Link>} /></div>;

  return (
    <div className="page-container">
      <PageHeaderV2 title={`Delivery Note ${note.number}`} subtitle={`Date: ${note.date} · ${note.status}`}
        actions={<button className="btn-secondary text-xs" onClick={() => navigate("/delivery-notes")}>Back</button>}
      />
      <div className="card p-6">
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div><p className="text-xs font-medium" style={{ color: "var(--color-text-muted)" }}>Customer</p><p className="text-sm font-medium" style={{ color: "var(--color-text)" }}>{note.customerName || note.customerId}</p></div>
          <div><p className="text-xs font-medium" style={{ color: "var(--color-text-muted)" }}>Reference</p><p className="text-sm" style={{ color: "var(--color-text)" }}>{note.reference || "—"}</p></div>
        </div>
        <h4 className="text-sm font-semibold mb-2" style={{ color: "var(--color-text)" }}>Items</h4>
        <table className="w-full">
          <thead><tr className="border-b" style={{ borderColor: "var(--color-border)" }}><th className="text-left px-3 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Description</th><th className="text-right px-3 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Qty</th><th className="text-left px-3 py-2 text-xs font-medium uppercase" style={{ color: "var(--color-text-muted)" }}>Unit</th></tr></thead>
          <tbody>{(note.lines || []).map((line: any, i: number) => (
            <tr key={i} className="border-b" style={{ borderColor: "var(--color-border)" }}><td className="px-3 py-2 text-sm">{line.description}</td><td className="px-3 py-2 text-sm text-right font-mono">{line.quantity}</td><td className="px-3 py-2 text-sm">{line.unit || "—"}</td></tr>
          ))}</tbody>
        </table>
        {note.notes && <div className="mt-4"><p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Notes</p><p className="text-sm" style={{ color: "var(--color-text)" }}>{note.notes}</p></div>}
      </div>
    </div>
  );
}
