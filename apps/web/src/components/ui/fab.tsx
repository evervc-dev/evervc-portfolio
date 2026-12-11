import { forwardRef, type ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export const Fab = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement>>(function Fab({ className, ...rest }, ref) {
  return (
    <button ref={ref} type="button"
      className={cn("fixed right-5 bottom-5 z-40 grid h-14 w-14 place-items-center rounded-full bg-primary text-primary-fg shadow-[0_12px_32px_-8px_var(--primary)] transition-transform hover:scale-105 active:scale-95 md:right-8 md:bottom-8", className)}
      {...rest} />
  );
});
