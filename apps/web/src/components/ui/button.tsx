import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

/** Una sola fuente de estilos para <button> y enlaces con forma de botón. Un único "primary" por vista. */
export function buttonStyles({ variant = "secondary", size = "md", className }: { variant?: ButtonVariant; size?: ButtonSize; className?: string } = {}) {
  return cn(
    "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-[var(--radius-md)] font-medium transition-[background,color,border,transform] duration-150 active:scale-[0.98] disabled:pointer-events-none disabled:opacity-50",
    {
      primary: "bg-primary text-primary-fg shadow-[0_8px_24px_-12px_var(--primary)] hover:brightness-110",
      secondary: "border border-line bg-surface text-fg hover:border-primary/50 hover:bg-surface-2",
      ghost: "text-fg hover:bg-surface-2",
      danger: "bg-danger text-white hover:brightness-110",
    }[variant],
    { sm: "h-9 px-3 text-sm", md: "h-11 px-5 text-[15px]", lg: "h-13 px-7 text-base", icon: "h-11 w-11" }[size],
    className,
  );
}

type Props = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; size?: ButtonSize };

export const Button = forwardRef<HTMLButtonElement, Props>(function Button({ variant, size, className, type = "button", ...rest }, ref) {
  return <button ref={ref} type={type} className={buttonStyles({ variant, size, className })} {...rest} />;
});
