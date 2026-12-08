import * as React from "react";
import { cn } from "@/lib/utils";

const base = "w-full rounded-lg border border-stone-300 bg-white px-3 text-sm text-stone-900 outline-none transition-colors placeholder:text-stone-400 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15 disabled:cursor-not-allowed disabled:bg-stone-50 disabled:text-stone-500";

function Input({ className, type = "text", ...props }) { return <input type={type} data-slot="input" className={cn(base, "h-11", className)} {...props} />; }
function Textarea({ className, ...props }) { return <textarea data-slot="textarea" className={cn(base, "min-h-24 py-2.5", className)} {...props} />; }
function Select({ className, children, ...props }) { return <select data-slot="select" className={cn(base, "h-11 pr-8", className)} {...props}>{children}</select>; }

export { Input, Textarea, Select };
