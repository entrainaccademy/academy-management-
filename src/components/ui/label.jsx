import * as React from "react";
import { cn } from "@/lib/utils";

function Label({ className, ...props }) { return <label data-slot="label" className={cn("text-sm font-medium text-stone-700", className)} {...props} />; }

/** Label + control stacked, the building block of the two-column dialog forms. */
function Field({ label, hint, className, children }) {
  return <div className={cn("space-y-2", className)}><Label>{label}</Label>{children}{hint && <p className="text-xs text-stone-500">{hint}</p>}</div>;
}

export { Label, Field };
