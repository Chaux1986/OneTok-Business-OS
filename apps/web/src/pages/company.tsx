import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { companySchema, type CompanyForm } from "../lib/validation.js";
import { FormField } from "../components/form-field.js";
import { PageHeaderV2 } from "../components/index.js";
import { toast } from "react-hot-toast";

interface Company {
  id: string;
  name: string;
  legalName: string | null;
  registrationNumber: string | null;
  taxNumber: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  country: string;
  isActive: boolean;
  createdAt: string;
}

export function CompanyPage() {
  const queryClient = useQueryClient();

  const { data: company, isLoading } = useQuery({
    queryKey: ["company"],
    queryFn: async () => { const { data } = await api.get("/company"); return data.data as Company; },
  });

  const form = useForm<CompanyForm>({ resolver: zodResolver(companySchema) });
  const [editing, setEditing] = useState(false);

  const updateMutation = useMutation({
    mutationFn: async (data: Partial<Company>) => api.put("/company", data),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["company"] }); setEditing(false); toast.success("Company updated"); },
    onError: () => toast.error("Failed to update company"),
  });

  function startEdit() {
    if (company) {
      form.reset({
        name: company.name,
        legalName: company.legalName ?? "",
        registrationNumber: company.registrationNumber ?? "",
        taxNumber: company.taxNumber ?? "",
        email: company.email ?? "",
        phone: company.phone ?? "",
        address: company.address ?? "",
        country: company.country,
      });
      setEditing(true);
    }
  }

  function field(label: string, key: keyof CompanyForm, type: string = "text") {
    return (
      <div>
        <label className="label">{label}</label>
        {editing ? (
          <>
            <input type={type} {...form.register(key)} className="input" />
            {form.formState.errors[key] && (
              <p className="text-[13px] text-red-600 mt-1">{form.formState.errors[key]?.message}</p>
            )}
          </>
        ) : (
          <p className="text-sm" style={{ color: "var(--color-text)" }}>{company?.[key as keyof Company] ?? "—"}</p>
        )}
      </div>
    );
  }

  return (
    <div className="page-container">
      <PageHeaderV2
        title="Company Settings"
        subtitle="Manage your company profile"
        actions={
          editing ? (
            <>
              <button className="btn-secondary" onClick={() => { setEditing(false); form.reset(); }}>
                Cancel
              </button>
              <button
                className="btn-primary"
                onClick={() => updateMutation.mutate(form.getValues())}
                disabled={updateMutation.isPending}
              >
                {updateMutation.isPending ? "Saving..." : "Save Changes"}
              </button>
            </>
          ) : (
            <button className="btn-primary" onClick={startEdit}>
              Edit Profile
            </button>
          )
        }
      />

      {isLoading ? (
        <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>Loading...</p>
      ) : (
        <div className="card p-6">
          <div className="grid grid-cols-2 gap-6">
            {field("Company Name", "name")}
            {field("Legal Name", "legalName")}
            {field("Registration Number", "registrationNumber")}
            {field("Tax Number", "taxNumber")}
            {field("Email", "email", "email")}
            {field("Phone", "phone", "tel")}
            {field("Country", "country")}
          </div>

          <div className="mt-6">
            {field("Address", "address")}
          </div>

          <div className="mt-6 pt-4 border-t" style={{ borderColor: "var(--color-border)" }}>
            <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>Company ID: {company?.id}</p>
            <p className="text-xs mt-1" style={{ color: "var(--color-text-muted)" }}>
              Created: {company?.createdAt ? new Date(company.createdAt).toLocaleString() : "—"}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
