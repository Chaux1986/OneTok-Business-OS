import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useAuth } from "../contexts/auth-context.js";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { registerSchema, type RegisterForm } from "../lib/validation.js";
import { FormField } from "../components/form-field.js";

export function RegisterPage() {
  const { user, register, isLoading } = useAuth();
  const form = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: { companyName: "", email: "", firstName: "", lastName: "", password: "" },
  });
  const [error, setError] = useState("");

  if (user) return <Navigate to="/" replace />;

  async function onSubmit(data: RegisterForm) {
    setError("");
    try {
      await register({
        companyName: data.companyName,
        email: data.email,
        password: data.password,
        firstName: data.firstName,
        lastName: data.lastName || undefined,
      });
    } catch (err) {
      const apiError = err as { response?: { data?: { error?: string; message?: string } } };
      setError(apiError.response?.data?.error || apiError.response?.data?.message || "Registration failed. Please try again.");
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

            <p className="text-xs font-semibold tracking-[0.24em] uppercase text-white/55 mb-5">Set up your workspace</p>
            <h1 className="text-5xl font-semibold leading-[1.08] max-w-[560px]">
              Start running your business with clarity.
            </h1>
            <p className="mt-6 text-base text-white/70 max-w-[500px] leading-7">
              Create your company in OneTok Business OS and bring your finance, operations, and team workflows together.
            </p>

            <div className="mt-12 grid gap-4 max-w-[460px]">
              {[
                ["Quick setup", "Create your company and admin account in one step."],
                ["Built for daily work", "Invoices, bills, approvals, and reporting in one system."],
                ["Secure by default", "Role-based access and a clean audit trail."],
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
          <div className="w-full max-w-[480px]">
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
              <div className="mb-7">
                <p className="text-xs font-semibold tracking-[0.18em] uppercase text-slate-500 mb-2">OneTok Business OS</p>
                <h2 className="text-2xl font-semibold text-slate-900 tracking-tight">Create your company</h2>
                <p className="text-sm text-slate-500 mt-2">Set up your workspace and admin account.</p>
              </div>

              {error && (
                <div className="mb-5 flex items-start gap-3 p-3.5 bg-red-50 border border-red-100 rounded-xl">
                  <svg className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" /></svg>
                  <p className="text-sm text-red-700">{error}</p>
                </div>
              )}

              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
                <FormField label="Company name" error={form.formState.errors.companyName}>
                  <input id="companyName" type="text" {...form.register("companyName")} className="block w-full px-4 py-3 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition" placeholder="Your company name" />
                </FormField>

                <div className="grid grid-cols-2 gap-4">
                  <FormField label="First name" error={form.formState.errors.firstName}>
                    <input id="firstName" type="text" autoComplete="given-name" {...form.register("firstName")} className="block w-full px-4 py-3 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition" placeholder="John" />
                  </FormField>
                  <FormField label="Last name" error={form.formState.errors.lastName}>
                    <input id="lastName" type="text" autoComplete="family-name" {...form.register("lastName")} className="block w-full px-4 py-3 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition" placeholder="Smith" />
                  </FormField>
                </div>

                <FormField label="Email address" error={form.formState.errors.email}>
                  <input id="email" type="email" autoComplete="email" {...form.register("email")} className="block w-full px-4 py-3 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition" placeholder="you@company.com" />
                </FormField>

                <FormField label="Password" error={form.formState.errors.password}>
                  <input id="password" type="password" autoComplete="new-password" {...form.register("password")} className="block w-full px-4 py-3 rounded-xl border border-slate-300 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition" placeholder="Min 8 characters" />
                </FormField>

                <button type="submit" disabled={isLoading} className="w-full px-4 py-3 rounded-xl text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition">
                  {isLoading ? "Creating account..." : "Create account"}
                </button>
              </form>

              <p className="mt-6 text-center text-sm text-slate-500">
                Already have an account? <Link to="/login" className="font-medium text-slate-900 hover:underline">Sign in</Link>
              </p>
            </div>

            <p className="mt-6 text-center text-xs text-slate-400">By creating an account, you agree to your organization's usage terms.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
