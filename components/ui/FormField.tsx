import type { ReactNode } from "react";

interface FormFieldProps {
  label: string;
  htmlFor: string;
  helperText?: string;
  children: ReactNode;
}

// Wraps a real <input>/<select>/<textarea> (passed as children) with the
// mockups' stacked-label form-field styling. The input itself still needs
// className="border border-outline-variant rounded-md px-md py-sm ... focus:border-primary
// focus:ring-1 focus:ring-primary bg-surface-bright" applied directly.
export function FormField({ label, htmlFor, helperText, children }: FormFieldProps) {
  return (
    <div className="flex flex-col gap-sm">
      <label htmlFor={htmlFor} className="text-label-md font-label-md text-on-surface">
        {label}
      </label>
      {children}
      {helperText && (
        <p className="text-label-md font-label-md text-on-surface-variant">{helperText}</p>
      )}
    </div>
  );
}
