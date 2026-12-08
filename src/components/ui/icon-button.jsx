import { Eye, Pencil, Trash2 } from "lucide-react";
import { cn } from "@/lib/utils";

const KINDS = {
  view: { icon: Eye, label: "View", className: "" },
  edit: { icon: Pencil, label: "Edit", className: "" },
  delete: { icon: Trash2, label: "Delete", className: "text-red-700 hover:border-red-200 hover:bg-red-50" },
};

/** Square icon-only button for table rows. Always carries a text label for screen readers and the hover tooltip. */
export function IconButton({ kind, label, className, ...props }) {
  const config = KINDS[kind];
  const Icon = config.icon;
  const text = label || config.label;
  return (
    <button type="button" title={text} aria-label={text} className={cn("inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-stone-300 bg-white text-stone-600 transition-colors hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50", config.className, className)} {...props}>
      <Icon size={16} aria-hidden="true" />
    </button>
  );
}
