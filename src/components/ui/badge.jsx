import * as React from "react";
import { cva } from "class-variance-authority";
import { CheckCircle2, Circle, Clock, PlayCircle, XCircle } from "lucide-react";
import { cn } from "@/lib/utils";

const badgeVariants = cva("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium capitalize", {
  variants: { variant: { default: "border-stone-200 bg-stone-100 text-stone-700", success: "border-emerald-200 bg-emerald-50 text-emerald-700", warning: "border-amber-200 bg-amber-50 text-amber-700", danger: "border-red-200 bg-red-50 text-red-700", info: "border-blue-200 bg-blue-50 text-blue-700", progress: "border-violet-200 bg-violet-50 text-violet-700", primary: "border-orange-200 bg-primary-soft text-primary" } },
  defaultVariants: { variant: "default" },
});
const ICONS = { success: CheckCircle2, info: CheckCircle2, warning: Clock, danger: XCircle, progress: PlayCircle, default: Circle, primary: Circle };

function Badge({ className, variant, children, icon = true, ...props }) {
  const Icon = ICONS[variant || "default"];
  return <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props}>{icon && <Icon size={13} aria-hidden="true" />}{children}</span>;
}

export { Badge };
