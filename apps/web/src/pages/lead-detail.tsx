import { useParams, Link } from "react-router-dom";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-hot-toast";
import { api } from "../lib/api.js";
import { PageHeaderV2, StatusBadge } from "../components/index.js";

interface Lead {
  id: string; title: string; value: number; currency: string;
  status: string; source: string | null; assignedTo: string | null;
  expectedCloseDate: string | null; description: string | null;
  contactId: string | null; isActive: boolean;
}

interface Contact { id: string; firstName: string; lastName: string; }

const statusFlow: Record<string, string[]> = {
  new: ["qualified"],
  qualified: ["proposal"],
  proposal: ["negotiation"],
  negotiation: ["won", "lost"],
};

const fmt = (n: number, c: string) => Number(n).toLocaleString("en-PG", { style: "currency", currency: c });

export function LeadDetailPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();

  const { data: lead, isLoading, error } = useQuery({
    queryKey: ["lead", id],
    queryFn: async () => { const { data } = await api.get(`/leads/${id}`); return data.data as Lead; },
    enabled: !!id,
  });

  const { data: contacts = [] } = useQuery({
    queryKey: ["contacts"],
    queryFn: async () => { const { data } = await api.get("/contacts"); return data.data as Contact[]; },
  });

  const statusMutation = useMutation({
    mutationFn: async ({ status }: { status: string }) => {
      if (status === "qualified") return api.post(`/leads/${id}/qualify`);
      if (status === "won") return api.post(`/leads/${id}/win`);
      if (status === "lost") return api.post(`/leads/${id}/lose`);
    },
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["lead", id] }); toast.success("Status updated"); },
    onError: (err: Error) => toast.error(err.message),
  });

  if (isLoading) {
    return (
      <div className="page-container">
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-48 rounded" style={{ backgroundColor: "var(--color-surface)" }} />
          <div className="h-32 rounded" style={{ backgroundColor: "var(--color-surface)" }} />
          <div className="h-48 rounded" style={{ backgroundColor: "var(--color-surface)" }} />
        </div>
      </div>
    );
  }

  if (error || !lead) {
    return (
      <div className="page-container">
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-16 h-16 rounded-full flex items-center justify-center mb-4" style={{ backgroundColor: "var(--color-danger-bg)" }}>
            <svg className="w-8 h-8" style={{ color: "var(--color-danger)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
          </div>
          <h2 className="text-lg font-semibold mb-1" style={{ color: "var(--color-text)" }}>Lead not found</h2>
          <p className="text-sm mb-6" style={{ color: "var(--color-text-secondary)" }}>This lead could not be loaded or does not exist.</p>
          <Link to="/leads" className="btn-primary">Back to Leads</Link>
        </div>
      </div>
    );
  }

  const contact = contacts.find((c) => c.id === lead.contactId);
  const nextActions = statusFlow[lead.status] || [];
  const showWinLose = lead.status === "negotiation";
  const isTerminal = lead.status === "won" || lead.status === "lost";

  return (
    <div className="page-container">
      <PageHeaderV2 title={lead.title}
        subtitle={
          <div className="flex items-center gap-2 mt-1">
            <StatusBadge status={lead.status} />
            <span className="text-sm font-mono" style={{ color: "var(--color-text-secondary)" }}>{fmt(lead.value, lead.currency)}</span>
          </div>
        }
        actions={!isTerminal ? (
          <div className="flex gap-2">
            {showWinLose ? (
              <>
                <button className="btn-primary" onClick={() => statusMutation.mutate({ status: "won" })} disabled={statusMutation.isPending}>Mark Won</button>
                <button className="btn-secondary" onClick={() => statusMutation.mutate({ status: "lost" })} disabled={statusMutation.isPending}>Mark Lost</button>
              </>
            ) : nextActions.map((s) => (
              <button key={s} className="btn-primary capitalize" onClick={() => statusMutation.mutate({ status: s })} disabled={statusMutation.isPending}>{s}</button>
            ))}
          </div>
        ) : null}
      />

      <div className="grid grid-cols-3 gap-6">
        <div className="col-span-2 space-y-6">
          <div className="card p-6">
            <h3 className="text-xs font-semibold uppercase tracking-wider mb-4" style={{ color: "var(--color-text-muted)" }}>Details</h3>
            <div className="grid grid-cols-2 gap-6">
              <div>
                <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Title</p>
                <p className="text-sm" style={{ color: "var(--color-text)" }}>{lead.title}</p>
              </div>
              <div>
                <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Value</p>
                <p className="text-sm font-mono" style={{ color: "var(--color-text)" }}>{fmt(lead.value, lead.currency)}</p>
              </div>
              <div>
                <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Source</p>
                <p className="text-sm" style={{ color: "var(--color-text)" }}>{lead.source || "—"}</p>
              </div>
              <div>
                <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Assigned To</p>
                <p className="text-sm" style={{ color: "var(--color-text)" }}>{lead.assignedTo || "—"}</p>
              </div>
              <div>
                <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Expected Close</p>
                <p className="text-sm" style={{ color: "var(--color-text)" }}>{lead.expectedCloseDate || "—"}</p>
              </div>
              <div>
                <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Contact</p>
                <p className="text-sm" style={{ color: "var(--color-text)" }}>{contact ? `${contact.firstName} ${contact.lastName}` : "—"}</p>
              </div>
            </div>
            {lead.description && (
              <div className="mt-4">
                <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Description</p>
                <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{lead.description}</p>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="card p-6">
            <h3 className="text-xs font-semibold uppercase tracking-wider mb-4" style={{ color: "var(--color-text-muted)" }}>Summary</h3>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span style={{ color: "var(--color-text-secondary)" }}>Status</span>
                <StatusBadge status={lead.status} />
              </div>
              <div className="flex justify-between text-sm">
                <span style={{ color: "var(--color-text-secondary)" }}>Value</span>
                <span className="font-mono font-medium" style={{ color: "var(--color-text)" }}>{fmt(lead.value, lead.currency)}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span style={{ color: "var(--color-text-secondary)" }}>Active</span>
                <span style={{ color: lead.isActive ? "var(--color-success)" : "var(--color-text-muted)" }}>{lead.isActive ? "Yes" : "No"}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
