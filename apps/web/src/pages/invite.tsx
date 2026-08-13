import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { inviteSchema, type InviteForm } from "../lib/validation.js";
import { FormField } from "../components/form-field.js";
import { PageHeaderV2 } from "../components/index.js";
import { toast } from "react-hot-toast";

export function InvitePage() {
  const form = useForm<InviteForm>({ resolver: zodResolver(inviteSchema), defaultValues: { email: "", role: "member" } });
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const inviteMutation = useMutation({
    mutationFn: async ({
      email,
      role,
    }: {
      email: string;
      role: string;
    }) => {
      return api.post("/users/invite", { email, role });
    },
    onSuccess: (_response, variables) => {
      setSuccess(
        `Invitation sent to ${variables.email}. They will receive an email with a link to set up their account.`,
      );
      form.reset({ email: "", role: "member" });
      setError("");
      toast.success("Invitation sent");
    },
    onError: (err: Error) => {
      const apiError = err as { response?: { data?: { error?: string } } };
      setError(apiError.response?.data?.error || "Failed to send invitation");
      setSuccess("");
      toast.error("Failed to send invitation");
    },
  });

  function onSubmit(data: InviteForm) {
    inviteMutation.mutate(data);
  }

  return (
    <div className="page-container">
      <PageHeaderV2 title="Invite User" subtitle="Send an invitation to join your organization" />

      <div className="mt-6 max-w-lg">
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          className="bg-white rounded-xl shadow-sm border border-gray-200 p-6"
        >
          {error && (
            <div className="bg-red-50 text-red-700 text-sm p-3 rounded-lg mb-4">
              {error}
            </div>
          )}

          {success && (
            <div className="bg-green-50 text-green-700 text-sm p-3 rounded-lg mb-4 whitespace-pre-wrap font-mono">
              {success}
            </div>
          )}

          <div className="space-y-4">
            <FormField label="Email Address" error={form.formState.errors.email}>
              <input
                type="email"
                {...form.register("email")}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none"
              />
            </FormField>

            <FormField label="Role" error={form.formState.errors.role}>
              <select
                {...form.register("role")}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-brand-500 focus:border-transparent outline-none"
              >
                <option value="member">Member</option>
                <option value="admin">Admin</option>
              </select>
            </FormField>
          </div>

          <button
            type="submit"
            disabled={inviteMutation.isPending}
            className="mt-4 bg-brand-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-brand-700 disabled:opacity-50"
          >
            {inviteMutation.isPending ? "Sending..." : "Send Invitation"}
          </button>
        </form>
      </div>
    </div>
  );
}
