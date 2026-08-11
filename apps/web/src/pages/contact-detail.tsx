import { useParams, Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { PageHeaderV2, StatusBadge, AdvancedDataTable } from "../components/index.js";
import type { ColumnDef } from "@tanstack/react-table";

interface Contact {
  id: string; firstName: string; lastName: string;
  email: string | null; phone: string | null; company: string | null;
  position: string | null; type: string; isActive: boolean;
}

interface Activity {
  id: string; type: string; subject: string; description: string | null;
  dueDate: string | null; completed: boolean; createdAt: string;
}

const activityTypeColors: Record<string, string> = {
  call: "bg-blue-100 text-blue-700", email: "bg-purple-100 text-purple-700",
  meeting: "bg-amber-100 text-amber-700", task: "bg-green-100 text-green-700",
  note: "bg-gray-100 text-gray-700",
};

export function ContactDetailPage() {
  const { id } = useParams<{ id: string }>();

  const { data: contact, isLoading, error } = useQuery({
    queryKey: ["contact", id],
    queryFn: async () => { const { data } = await api.get(`/contacts/${id}`); return data.data as Contact; },
    enabled: !!id,
  });

  const { data: activities = [], isLoading: actLoading } = useQuery({
    queryKey: ["contact-activities", id],
    queryFn: async () => { const { data } = await api.get(`/activities/contact/${id}`); return data.data as Activity[]; },
    enabled: !!id,
  });

  if (isLoading) {
    return (
      <div className="page-container">
        <div className="animate-pulse space-y-4">
          <div className="h-8 w-48 rounded" style={{ backgroundColor: "var(--color-surface)" }} />
          <div className="h-32 rounded" style={{ backgroundColor: "var(--color-surface)" }} />
        </div>
      </div>
    );
  }

  if (error || !contact) {
    return (
      <div className="page-container">
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-16 h-16 rounded-full flex items-center justify-center mb-4" style={{ backgroundColor: "var(--color-danger-bg)" }}>
            <svg className="w-8 h-8" style={{ color: "var(--color-danger)" }} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
          </div>
          <h2 className="text-lg font-semibold mb-1" style={{ color: "var(--color-text)" }}>Contact not found</h2>
          <p className="text-sm mb-6" style={{ color: "var(--color-text-secondary)" }}>This contact could not be loaded or does not exist.</p>
          <Link to="/contacts" className="btn-primary">Back to Contacts</Link>
        </div>
      </div>
    );
  }

  const activityColumns: ColumnDef<Activity>[] = [
    { accessorKey: "type", header: "Type", cell: ({ row }) => <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${activityTypeColors[row.original.type] ?? "bg-gray-100 text-gray-700"}`}>{row.original.type}</span> },
    { accessorKey: "subject", header: "Subject", cell: ({ row }) => <span className="text-sm font-medium" style={{ color: "var(--color-text)" }}>{row.original.subject}</span> },
    { accessorKey: "description", header: "Description", cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{row.original.description ?? "—"}</span> },
    { accessorKey: "dueDate", header: "Due", cell: ({ row }) => <span className="text-sm" style={{ color: "var(--color-text-secondary)" }}>{row.original.dueDate ?? "—"}</span> },
    { id: "completed", header: "Done", cell: ({ row }) => row.original.completed ? <span className="text-green-600 text-sm font-medium">Yes</span> : <span className="text-sm" style={{ color: "var(--color-text-muted)" }}>No</span> },
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title={`${contact.firstName} ${contact.lastName}`} subtitle={contact.type} />

      <div className="card p-6 mb-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>First Name</p>
            <p className="text-sm" style={{ color: "var(--color-text)" }}>{contact.firstName}</p>
          </div>
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Last Name</p>
            <p className="text-sm" style={{ color: "var(--color-text)" }}>{contact.lastName}</p>
          </div>
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Email</p>
            <p className="text-sm" style={{ color: "var(--color-text)" }}>{contact.email || "—"}</p>
          </div>
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Phone</p>
            <p className="text-sm" style={{ color: "var(--color-text)" }}>{contact.phone || "—"}</p>
          </div>
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Company</p>
            <p className="text-sm" style={{ color: "var(--color-text)" }}>{contact.company || "—"}</p>
          </div>
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Position</p>
            <p className="text-sm" style={{ color: "var(--color-text)" }}>{contact.position || "—"}</p>
          </div>
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Type</p>
            <p className="text-sm capitalize" style={{ color: "var(--color-text)" }}>{contact.type.replace("_", " ")}</p>
          </div>
          <div>
            <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>Status</p>
            <StatusBadge status={contact.isActive ? "active" : "inactive"} />
          </div>
        </div>
      </div>

      <div className="card p-6">
        <h3 className="text-sm font-semibold mb-4" style={{ color: "var(--color-text)" }}>Activities ({activities.length})</h3>
        <AdvancedDataTable columns={activityColumns} data={activities} isLoading={actLoading} pageSize={10}
          emptyTitle="No activities"
          emptyDescription="No activities recorded for this contact yet." />
      </div>
    </div>
  );
}
