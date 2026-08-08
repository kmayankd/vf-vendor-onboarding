import type { ButtonHTMLAttributes } from "react";

type ButtonVariant = "primary" | "secondary" | "danger";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-primary hover:bg-primary/90 text-on-primary shadow-sm",
  secondary:
    "bg-surface text-on-surface border border-outline-variant hover:bg-surface-container-low",
  danger:
    "bg-error-container hover:bg-error/10 text-on-error-container border border-error-container",
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
}

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonProps) {
  return (
    <button
      className={`inline-flex items-center justify-center gap-sm px-lg py-sm rounded-md text-label-md font-label-md transition-colors disabled:cursor-not-allowed disabled:opacity-70 ${VARIANT_CLASSES[variant]} ${className}`}
      {...props}
    />
  );
}
