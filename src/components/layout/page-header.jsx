import { cn } from "@/lib/utils";

/** Page title on the left, primary action(s) on the right. */
export function PageHeader({ title, className, children }) {
  return (
    <div className={cn("mb-6 flex flex-wrap items-center justify-between gap-4", className)}>
      <h1 className="font-sans text-3xl font-semibold tracking-tight text-foreground">{title}</h1>
      {children && <div className="flex items-center gap-3">{children}</div>}
    </div>
  );
}
