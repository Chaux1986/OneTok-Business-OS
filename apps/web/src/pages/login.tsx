import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../contexts/auth-context.js";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { loginSchema, type LoginForm } from "../lib/validation.js";
import { FormField } from "../components/form-field.js";

export function LoginPage() {
  const { user, login, verify2fa, isLoading, isLoading2fa } = useAuth();
  const form = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [twoFactor, setTwoFactor] = useState<{ tempToken: string; email: string } | null>(null);
  const [twoFactorCode, setTwoFactorCode] = useState("");

  if (user) return <Navigate to="/" replace />;

  async function onSubmit(data: LoginForm) {
    setError("");
    try {
      const result = await login(data.email, data.password);
      if (result && "requiresTwoFactor" in result && result.requiresTwoFactor) {
        setTwoFactor({ tempToken: result.tempToken, email: data.email });
        setTwoFactorCode("");
      }
    } catch (err) {
      const apiError = err as { response?: { data?: { error?: string; code?: string; remainingAttempts?: number } } };
      const d = apiError.response?.data;
      if (d?.code === "ACCOUNT_LOCKED") {
        setError(d.error || "Account is locked. Please try again later.");
      } else if (d?.code === "INVALID_CREDENTIALS" && d.remainingAttempts !== undefined) {
        setError(`Invalid email or password. ${d.remainingAttempts} attempt${d.remainingAttempts !== 1 ? "s" : ""} remaining.`);
      } else {
        setError(d?.error || "Login failed. Please check your credentials.");
      }
    }
  }

  async function onVerify2fa(e: React.FormEvent) {
    e.preventDefault();
    if (!twoFactor) return;
    setError("");
    try {
      await verify2fa(twoFactor.tempToken, twoFactorCode.trim());
    } catch (err) {
      const apiError = err as { response?: { data?: { error?: string } } };
      setError(apiError.response?.data?.error || "Invalid verification code.");
    }
  }

  return (
    <div className="min-h-screen bg-[#F6F7FB] text-slate-900">
      <div className="min-h-screen grid lg:grid-cols-[1.05fr_0.95fr]">
        <div className="hidden lg:flex flex-col justify-between bg-[#111827] text-white px-14 py-12 relative overflow-hidden">
          <div className="absolute inset-0 opacity-40" style={{ backgroundImage: "radial-gradient(circle at 20% 20%, #3B82F6 0, transparent 35%), radial-gradient(circle at 80% 30%, #14B8A6 0, transparent 28%), radial-gradient(circle at 60% 80%, #6366F1 0, transparent 30%)" }} />
          <div className="relative">
            <div className="inline-flex items-center gap-3 mb-14">
              <div className="h-10 w-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center font-bold text-sm tracking-wide">OT</div>
              <div>
                <p className="text-sm font-semibold tracking-wide">OneTok</p>
                <p className="text-xs text-white/60 -mt-0.5">Business OS</p>
              </div>
            </div>

            <p className="text-xs font-semibold tracking-[0.24em] uppercase text-white/55 mb-5">One platform for your business</p>
            <h1 className="text-5xl font-semibold leading-[1.08] max-w-[560px]">
              Run finance, operations, and teams in one place.
            </h1>
            <p className="mt-6 text-base text-white/70 max-w-[500px] leading-7">
              OneTok Business OS brings accounting, billing, inventory, payroll, and workflows into a single, clear workspace.
            </p>

            <div className="mt-12 grid gap-4 max-w-[460px]">
              {[
                ["Clear visibility", "See what needs attention across the business."],
                ["Built-in control", "Approvals, audit trails, and role-based access."],
                ["Ready to scale", "From daily operations to reporting and compliance."],
              ].map(([title, desc]) => (
                <div key={title} className="flex gap-3">
                  <div className="mt-1 h-5 w-5 rounded-full bg-emerald-400/15 border border-emerald-300/30 flex items-center justify-center flex-shrink-0">
                    <svg className="h-3 w-3 text-emerald-300" viewBox="0 0 20 20" fill="currentColor"><path fillRule="evenodd" d="M16.704 5.29a1 1 0 010 1.415l-7.2 7.2a1 1 0 01-1.415 0l-3.2-3.2A1 1 0 016.303 9.29l2.493 2.492 6.493-6.492a1 1 0 011.415 0z" clipRule="evenodd" /></svg>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-white/90">{title}</p>
                    <p className="text-sm text-white/55">{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <p className="relative text-xs text-white/35">© {new Date().getFullYear()} OneTok Business OS</p>
        </div>

        <div className="flex items-center justify-center px-6 py-10 sm:px-10">
          <div className="w-full max-w-[440px]">
            <div className="lg:hidden mb-8">
              <div className="inline-flex items-center gap-3 mb-6">
                <div className="h-10 w-10 rounded-xl bg-slate-900 text-white flex items-center justify-center font-bold text-sm">OT</div>
                <div>
                  <p className="text-sm font-semibold tracking-wide text-slate-900">OneTok</p>
                  <p className="text-xs text-slate-500 -mt-0.5">Business OS</p>
                </div>
              </div>
            </div>

            <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm px-7 py-8 sm:px-8">
              {twoFactor ? (
                <>
                  <div className="mb-7">
                    <p className="text-xs font-semibold tracking-[0.18em] uppercase text-slate-500 mb-2">Security check</p>
                    <h2 className="text-2xl font-semibold text-slate-900 tracking-tight">Two-factor verification</h2>
                    <p className="text-sm text-slate-500 mt-2">
                      Enter the 6-digit code for <span className="text-slate-700 font-medium">{twoFactor.email}</span>.
                    </p>
                  </div>

                  {error && (
                    <div className="mb-5 flex items-start gap-3 p-3.5 bg-red-50 border border-red-100 rounded-xl">
                      <svg className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" /></svg>
                      <p className="text-sm text-red-700">{error}</p>
                    </div>
                  )}

                  <form onSubmit={onVerify2fa} className="space-y-5">
                    <div>
                      <label htmlFor="twoFactorCode" className="block text-sm font-medium text-slate-700 mb-1.5">Verification code</label>
                      <input
                        id="twoFactorCode"
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        maxLength={8}
                        value={twoFactorCode}
                        onChange={(e) => setTwoFactorCode(e.target.value)}
                        placeholder="000000"
                        className="block w-full px-4 py-3 rounded-xl border border-slate-300 text-center text-lg tracking-[0.35em] text-slate-900 placeholder-slate-300 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition"
                        autoFocus
                      />
                      <p className="mt-2 text-xs text-slate-500">You can also use a backup code.</p>
                    </div>

                    <button type="submit" disabled={isLoading2fa || twoFactorCode.trim().length < 6} className="w-full px-4 py-3 rounded-xl text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition">
                      {isLoading2fa ? "Verifying..." : "Verify and sign in"}
                    </button>

                    <button type="button" onClick={() => { setTwoFactor(null); setTwoFactorCode(""); setError(""); }} className="w-full text-sm text-slate-500 hover:text-slate-800 transition">
                      Back to sign in
                    </button>
                  </form>
                </>
              ) : (
                <>
                  <div className="mb-7">
                    <p className="text-xs font-semibold tracking-[0.18em] uppercase text-slate-500 mb-2">OneTok Business OS</p>
                    <h2 className="text-2xl font-semibold text-slate-900 tracking-tight">Sign in to your workspace</h2>
                    <p className="text-sm text-slate-500 mt-2">Welcome back. Enter your details to continue.</p>
                  </div>

                  {error && (
                    <div className="mb-5 flex items-start gap-3 p-3.5 bg-red-50 border border-red-100 rounded-xl">
                      <svg className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" /></svg>
                      <p className="text-sm text-red-700">{error}</p>
                    </div>
                  )}

                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                    <FormField label="Email address" error={form.formState.errors.email}>
                      <input
                        id="email"
                        type="email"
                        autoComplete="email"
                        {...form.register("email")}
                        className="block w-full px-4 py-3 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition"
                        placeholder="you@company.com"
                      />
                    </FormField>

                    <div>
                      <div className="flex items-center justify-between mb-1.5">
                        <label htmlFor="password" className="block text-sm font-medium text-slate-700">Password <span className="text-red-500">*</span></label>
                        <Link to="/forgot-password" className="text-sm text-slate-600 hover:text-slate-900 font-medium">Forgot password?</Link>
                      </div>
                      <div className="relative">
                        <input
                          id="password"
                          type={showPassword ? "text" : "password"}
                          autoComplete="current-password"
                          {...form.register("password")}
                          className="block w-full px-4 py-3 pr-16 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition"
                          placeholder="Enter your password"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-slate-500 hover:text-slate-800 px-2 py-1"
                          tabIndex={-1}
                        >
                          {showPassword ? "Hide" : "Show"}
                        </button>
                      </div>
                      {form.formState.errors.password?.message && (
                        <p className="mt-1.5 text-xs text-red-600">{String(form.formState.errors.password.message)}</p>
                      )}
                    </div>

                    <button
                      type="submit"
                      disabled={isLoading}
                      className="w-full px-4 py-3 rounded-xl text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition"
                    >
                      {isLoading ? "Signing in..." : "Sign in"}
                    </button>
                  </form>

                  <p className="mt-6 text-center text-sm text-slate-500">
                    Don&apos;t have an account?{" "}
                    <Link to="/register" className="font-medium text-slate-900 hover:underline">Create one</Link>
                  </p>
                </>
              )}
            </div>

            <p className="mt-6 text-center text-xs text-slate-400">Secure sign-in for your OneTok workspace.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
