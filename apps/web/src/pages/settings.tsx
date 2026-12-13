import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { api } from "../lib/api.js";
import { PageHeaderV2, AdvancedDataTable } from "../components/index.js";
import { toast } from "react-hot-toast";

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  isActive: boolean;
  twoFactorEnabled: boolean;
  createdAt: string;
}

function TwoFactorSection() {
  const queryClient = useQueryClient();

  const { data: me } = useQuery({
    queryKey: ["auth", "me"],
    queryFn: async () => {
      const { data } = await api.get("/auth/me");
      return data.data.user as User;
    },
  });

  const [step, setStep] = useState<"idle" | "setup" | "enable" | "disable">("idle");
  const [secret, setSecret] = useState("");
  const [otpauth, setOtpauth] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [disablePassword, setDisablePassword] = useState("");
  const [error, setError] = useState("");

  async function handleSetup() {
    setError("");
    const { data } = await api.post("/auth/2fa/setup");
    setSecret(data.data.secret);
    setOtpauth(data.data.otpauth);
    setStep("setup");
  }

  async function handleEnable() {
    setError("");
    try {
      await api.post("/auth/2fa/enable", { token: totpCode });
      queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
      setStep("idle");
      setTotpCode("");
      setSecret("");
      setOtpauth("");
      toast.success("Two-factor authentication enabled");
    } catch (err: unknown) {
      const apiError = err as { response?: { data?: { error?: string } } };
      setError(apiError?.response?.data?.error ?? "Invalid code");
    }
  }

  async function handleDisable() {
    setError("");
    try {
      await api.post("/auth/2fa/disable", { password: disablePassword });
      queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
      setStep("idle");
      setDisablePassword("");
      toast.success("Two-factor authentication disabled");
    } catch (err: unknown) {
      const apiError = err as { response?: { data?: { error?: string } } };
      setError(apiError?.response?.data?.error ?? "Incorrect password");
    }
  }

  if (!me) return <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>Loading...</p>;

  const enabled = me.twoFactorEnabled;

  if (enabled && step !== "disable") {
    return (
      <div className="space-y-4">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1 text-sm font-medium" style={{ color: "var(--color-success)" }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M20 6L9 17l-5-5"/></svg>
            Enabled
          </span>
        </div>
        <button className="btn-secondary text-sm" onClick={() => { setStep("disable"); setError(""); }}>
          Disable Two-Factor Auth
        </button>
      </div>
    );
  }

  if (step === "disable") {
    return (
      <div className="space-y-4">
        <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
          Enter your password to disable two-factor authentication
        </p>
        <div className="max-w-xs">
          <input
            type="password"
            value={disablePassword}
            onChange={(e) => setDisablePassword(e.target.value)}
            className="input w-full"
            placeholder="Your password"
            style={{ backgroundColor: "var(--color-surface)", color: "var(--color-text)", borderColor: "var(--color-border)" }}
          />
        </div>
        {error && <p className="text-sm" style={{ color: "var(--color-danger)" }}>{error}</p>}
        <div className="flex gap-3">
          <button className="btn-primary" onClick={handleDisable}>Disable</button>
          <button className="btn-secondary" onClick={() => { setStep("idle"); setError(""); setDisablePassword(""); }}>Cancel</button>
        </div>
      </div>
    );
  }

  if (step === "setup") {
    return (
      <div className="space-y-4">
        <div className="p-4 rounded" style={{ backgroundColor: "var(--color-surface)", border: "1px solid var(--color-border)" }}>
          <p className="text-sm font-medium mb-2" style={{ color: "var(--color-text)" }}>Scan with authenticator app</p>
          <p className="text-xs mb-3" style={{ color: "var(--color-text-secondary)" }}>
            Scan the QR code or enter the secret key manually into your authenticator app (Google Authenticator, Authy, etc.)
          </p>
          <div className="flex items-start gap-4">
            <div
              className="bg-white p-2 rounded"
              dangerouslySetInnerHTML={{
                __html: `<svg width="160" height="160" xmlns="http://www.w3.org/2000/svg"><rect width="160" height="160" fill="#fff"/><text x="80" y="80" text-anchor="middle" dominant-baseline="middle" font-size="10" fill="#888">QR placeholder</text><text x="80" y="100" text-anchor="middle" font-size="6" fill="#aaa">(use manual entry)</text></svg>`,
              }}
            />
            <div>
              <p className="text-xs font-medium mb-1" style={{ color: "var(--color-text-secondary)" }}>Secret key</p>
              <code className="text-xs px-2 py-1 rounded" style={{ backgroundColor: "var(--color-surface)", color: "var(--color-text)", border: "1px solid var(--color-border)", wordBreak: "break-all" }}>
                {secret}
              </code>
              <p className="text-xs mt-2" style={{ color: "var(--color-text-secondary)" }}>
                <a href={otpauth} className="underline">Or open directly in authenticator app</a>
              </p>
            </div>
          </div>
        </div>

        <p className="text-sm font-medium" style={{ color: "var(--color-text)" }}>Verify the code</p>
        <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>
          Enter the 6-digit code from your authenticator app to enable two-factor authentication
        </p>
        <div className="max-w-xs">
          <input
            value={totpCode}
            onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            className="input w-full text-center tracking-[0.5em]"
            maxLength={6}
            placeholder="000000"
            style={{ backgroundColor: "var(--color-surface)", color: "var(--color-text)", borderColor: "var(--color-border)", fontSize: "1.25rem" }}
          />
        </div>
        {error && <p className="text-sm" style={{ color: "var(--color-danger)" }}>{error}</p>}
        <div className="flex gap-3">
          <button className="btn-primary" onClick={handleEnable} disabled={totpCode.length !== 6}>Enable</button>
          <button className="btn-secondary" onClick={() => { setStep("idle"); setError(""); setSecret(""); setOtpauth(""); }}>Cancel</button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
        Add an extra layer of security to your account by requiring a verification code from your authenticator app in addition to your password.
      </p>
      <button className="btn-primary text-sm" onClick={handleSetup}>Set Up Two-Factor Auth</button>
    </div>
  );
}

interface Session {
  id: string;
  userId: string;
  userAgent: string | null;
  ipAddress: string | null;
  isRevoked: boolean;
  expiresAt: string;
  createdAt: string;
}

export function SettingsPage() {
  const queryClient = useQueryClient();

  const { data: me } = useQuery({
    queryKey: ["auth", "me"],
    queryFn: async () => {
      const { data } = await api.get("/auth/me");
      return data.data.user as User;
    },
  });

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [editingProfile, setEditingProfile] = useState(false);

  function startEdit() {
    if (me) {
      setFirstName(me.firstName);
      setLastName(me.lastName ?? "");
      setEditingProfile(true);
    }
  }

  const updateProfileMutation = useMutation({
    mutationFn: async () => api.put(`/users/${me?.id}`, { firstName, lastName: lastName || null }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["auth", "me"] });
      setEditingProfile(false);
      toast.success("Profile updated");
    },
    onError: (err: Error) => {
      const apiError = err as { response?: { data?: { error?: string } } };
      toast.error(apiError?.response?.data?.error ?? "Failed to update profile");
    },
  });

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [passwordError, setPasswordError] = useState("");

  const changePasswordMutation = useMutation({
    mutationFn: async () => {
      const { data } = await api.post("/auth/change-password", { currentPassword, newPassword });
      return data;
    },
    onSuccess: () => {
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
      setPasswordError("");
      toast.success("Password changed");
    },
    onError: (err: Error) => {
      const apiError = err as { response?: { data?: { error?: string } } };
      setPasswordError(apiError?.response?.data?.error ?? "Failed to change password");
    },
  });

  function handleChangePassword(e: React.FormEvent) {
    e.preventDefault();
    setPasswordError("");
    if (newPassword !== confirmNewPassword) {
      setPasswordError("Passwords do not match");
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError("New password must be at least 6 characters");
      return;
    }
    changePasswordMutation.mutate();
  }

  const { data: sessions = [], isLoading: sessionsLoading } = useQuery({
    queryKey: ["sessions"],
    queryFn: async () => {
      const { data } = await api.get("/sessions");
      return data.data as Session[];
    },
  });

  const revokeMutation = useMutation({
    mutationFn: async (id: string) => api.delete(`/sessions/${id}`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["sessions"] });
      toast.success("Session revoked");
    },
    onError: () => toast.error("Failed to revoke session"),
  });

  function formatDate(dateStr: string) {
    return new Date(dateStr).toLocaleString();
  }

  const sessionColumns: ColumnDef<Session>[] = [
    {
      id: "device",
      header: "Device",
      cell: ({ row }) => (
        <span className="text-sm truncate max-w-[200px] inline-block" style={{ color: "var(--color-text)" }}>
          {row.original.userAgent || "—"}
        </span>
      ),
    },
    {
      accessorKey: "ipAddress",
      header: "IP Address",
      cell: ({ row }) => (
        <span className="text-xs font-mono" style={{ color: "var(--color-text)" }}>
          {row.original.ipAddress || "—"}
        </span>
      ),
    },
    {
      id: "createdAt",
      header: "Created",
      cell: ({ row }) => (
        <span className="text-sm" style={{ color: "var(--color-text)" }}>
          {formatDate(row.original.createdAt)}
        </span>
      ),
    },
    {
      id: "expiresAt",
      header: "Expires",
      cell: ({ row }) => (
        <span className="text-sm" style={{ color: "var(--color-text)" }}>
          {formatDate(row.original.expiresAt)}
        </span>
      ),
    },
    {
      id: "actions",
      header: "",
      cell: ({ row }) => (
        <div className="text-right">
          {!row.original.isRevoked ? (
            <button
              className="text-sm font-medium"
              style={{ color: "var(--color-danger)" }}
              onClick={() => revokeMutation.mutate(row.original.id)}
              disabled={revokeMutation.isPending}
            >
              Revoke
            </button>
          ) : (
            <span className="text-xs" style={{ color: "var(--color-text-muted)" }}>Revoked</span>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="page-container">
      <PageHeaderV2 title="Settings" subtitle="Manage your profile, security, and active sessions." />

      <div className="space-y-8">
        <div className="card p-6">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-semibold" style={{ color: "var(--color-text)" }}>Profile</h2>
            {!editingProfile && (
              <button className="btn-secondary text-sm" onClick={startEdit}>Edit</button>
            )}
          </div>

          {me ? (
            <div className="space-y-4">
              <div>
                <p className="text-sm font-medium mb-1" style={{ color: "var(--color-text-secondary)" }}>Email</p>
                <p className="text-sm" style={{ color: "var(--color-text)" }}>{me.email}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-sm font-medium mb-1" style={{ color: "var(--color-text-secondary)" }}>First Name</p>
                  {editingProfile ? (
                    <input
                      value={firstName}
                      onChange={(e) => setFirstName(e.target.value)}
                      className="input w-full"
                      style={{ backgroundColor: "var(--color-surface)", color: "var(--color-text)", borderColor: "var(--color-border)" }}
                    />
                  ) : (
                    <p className="text-sm" style={{ color: "var(--color-text)" }}>{me.firstName}</p>
                  )}
                </div>
                <div>
                  <p className="text-sm font-medium mb-1" style={{ color: "var(--color-text-secondary)" }}>Last Name</p>
                  {editingProfile ? (
                    <input
                      value={lastName}
                      onChange={(e) => setLastName(e.target.value)}
                      className="input w-full"
                      style={{ backgroundColor: "var(--color-surface)", color: "var(--color-text)", borderColor: "var(--color-border)" }}
                    />
                  ) : (
                    <p className="text-sm" style={{ color: "var(--color-text)" }}>{me.lastName || "—"}</p>
                  )}
                </div>
              </div>

              {editingProfile && (
                <div className="flex gap-3 pt-2">
                  <button
                    className="btn-primary"
                    onClick={() => updateProfileMutation.mutate()}
                    disabled={updateProfileMutation.isPending}
                  >
                    {updateProfileMutation.isPending ? "Saving..." : "Save"}
                  </button>
                  <button className="btn-secondary" onClick={() => setEditingProfile(false)}>Cancel</button>
                </div>
              )}

              <div className="pt-4" style={{ borderTop: "1px solid var(--color-border)" }}>
                <p className="text-xs" style={{ color: "var(--color-text-secondary)" }}>
                  Member since {formatDate(me.createdAt)}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>Loading...</p>
          )}
        </div>

        <div className="card p-6">
          <h2 className="text-lg font-semibold mb-6" style={{ color: "var(--color-text)" }}>Change Password</h2>

          <form onSubmit={handleChangePassword} className="space-y-4 max-w-md">
            <div>
              <p className="text-sm font-medium mb-1" style={{ color: "var(--color-text-secondary)" }}>Current Password</p>
              <input
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                type="password"
                className="input w-full"
                style={{ backgroundColor: "var(--color-surface)", color: "var(--color-text)", borderColor: "var(--color-border)" }}
              />
            </div>
            <div>
              <p className="text-sm font-medium mb-1" style={{ color: "var(--color-text-secondary)" }}>New Password</p>
              <input
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                type="password"
                className="input w-full"
                style={{ backgroundColor: "var(--color-surface)", color: "var(--color-text)", borderColor: "var(--color-border)" }}
              />
            </div>
            <div>
              <p className="text-sm font-medium mb-1" style={{ color: "var(--color-text-secondary)" }}>Confirm New Password</p>
              <input
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                type="password"
                className="input w-full"
                style={{ backgroundColor: "var(--color-surface)", color: "var(--color-text)", borderColor: "var(--color-border)" }}
              />
            </div>

            {passwordError && (
              <p className="text-sm" style={{ color: "var(--color-danger)" }}>{passwordError}</p>
            )}

            <button
              type="submit"
              className="btn-primary"
              disabled={changePasswordMutation.isPending}
            >
              {changePasswordMutation.isPending ? "Changing..." : "Change Password"}
            </button>
          </form>
        </div>

        <div className="card p-6">
          <h2 className="text-lg font-semibold mb-6" style={{ color: "var(--color-text)" }}>Two-Factor Authentication</h2>
          <TwoFactorSection />
        </div>

        <div className="card p-6">
          <h2 className="text-lg font-semibold mb-6" style={{ color: "var(--color-text)" }}>Sessions</h2>

          <AdvancedDataTable
            columns={sessionColumns}
            data={sessions}
            isLoading={sessionsLoading}
            searchable={false}
            pageSize={10}
            emptyTitle="No active sessions"
            emptyDescription="There are no active sessions to display."
          />
        </div>
      </div>
    </div>
  );
}
