import type { ReactNode } from "react";
import type { FieldError } from "react-hook-form";

interface FormFieldProps {
  label: string;
  error?: FieldError;
  children: ReactNode;
  className?: string;
}

export function FormField({ label, error, children, className = "" }: FormFieldProps) {
  return (
    <div className={className}>
      <label className="text-[14px] font-semibold text-[#1A1A1A] mb-1.5 block">{label}</label>
      {children}
      {error && (
        <p className="text-[13px] text-red-600 mt-1 ml-1">{error.message}</p>
      )}
    </div>
  );
}
