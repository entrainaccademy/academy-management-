"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";

const base = "h-11 w-full rounded-lg border border-stone-300 bg-white pl-3 pr-11text-sm text-stone-900 outline-none transition-colors placeholder:text-stone-400 focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/15";

/** Password field with a Show/Hide toggle. */
export function PasswordInput({ className, onChange, ...props }) {
  const [shown, setShown] = useState(false);
  const [value, setValue] = useState("");
  const update = (next) => { setValue(next); onChange?.({ target: { value: next } }); };
  return (
    <div>
      <div className="relative">
        <input {...props} type={shown ? "text" : "password"} value={value} onChange={(event) => update(event.target.value)} className={cn(base, className)} />
        <button type="button" onClick={() => setShown((current) => !current)} aria-label={shown ? "Hide password" : "Show password"} className="absolute right-2 top-1/2 flex h-8 w-8 items-center justify-center -translate-y-1/2 rounded-md text-stone-500 hover:bg-stone-100 hover:text-stone-900">
          {shown ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
        </button>
      </div>
    </div>
  );
}
