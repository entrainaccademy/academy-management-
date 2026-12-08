"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AsYouType, getCountries, getCountryCallingCode, isValidPhoneNumber, parsePhoneNumberFromString } from "libphonenumber-js/max";
import { ChevronDown, Search } from "lucide-react";
import { cn } from "@/lib/utils";

const names = typeof Intl !== "undefined" && Intl.DisplayNames ? new Intl.DisplayNames(["en"], { type: "region" }) : null;
const COUNTRIES = getCountries().map((code) => ({ code, name: names?.of(code) || code, dial: getCountryCallingCode(code) })).sort((a, b) => a.name.localeCompare(b.name));

function Flag({ code }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <span className="inline-flex h-4 w-6 items-center justify-center rounded-sm bg-stone-200 text-[9px] font-semibold text-stone-600">{code}</span>;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={`https://flagcdn.com/w40/${code.toLowerCase()}.png`} alt="" width={24} height={16} onError={() => setFailed(true)} className="h-4 w-6 rounded-sm object-cover" />;
}

/** Splits a stored value (digits, with or without "+") into country + national number. */
function split(stored) {
  const digits = String(stored || "").replace(/\D/g, "");
  if (!digits) return { country: "IN", national: "" };
  if (digits.length === 10) return { country: "IN", national: digits };
  const parsed = parsePhoneNumberFromString(`+${digits}`);
  if (parsed?.country) return { country: parsed.country, national: parsed.nationalNumber };
  return { country: "IN", national: digits };
}

/** Country-aware phone field. Submits the full number (e.g. +919876543210) under `name`; blocks submit while invalid. */
export function PhoneInput({ name, defaultValue = "", required, className, id, onChange }) {
  const initial = useMemo(() => split(defaultValue), [defaultValue]);
  const [country, setCountry] = useState(initial.country);
  const [national, setNational] = useState(() => new AsYouType(initial.country).input(initial.national));
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const box = useRef(null);
  const input = useRef(null);
  const dial = getCountryCallingCode(country);
  const digits = national.replace(/\D/g, "");
  const full = digits ? `+${dial}${digits}` : "";
  const valid = !digits || isValidPhoneNumber(full);

  useEffect(() => { input.current?.setCustomValidity(valid ? "" : "Enter a valid phone number for the selected country."); }, [valid]);
  useEffect(() => {
    if (!open) return undefined;
    const close = (event) => { if (box.current && !box.current.contains(event.target)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const q = query.trim().toLowerCase().replace(/^\+/, "");
  const shown = q ? COUNTRIES.filter((item) => item.name.toLowerCase().includes(q) || item.code.toLowerCase() === q || item.dial.startsWith(q)) : COUNTRIES;
  const emit = (value) => onChange?.({ target: { name, value } });
  const type = (value) => { const next = new AsYouType(country).input(value.replace(/[^\d\s()+-]/g, "")); setNational(next); emit(next.replace(/\D/g, "") ? `+${dial}${next.replace(/\D/g, "")}` : ""); };
  const pick = (code) => { setCountry(code); setNational(new AsYouType(code).input(digits)); setOpen(false); setQuery(""); input.current?.focus(); };

  return (
    <div ref={box} className={cn("relative", className)}>
      <div className={cn("flex h-11 w-full rounded-lg border bg-white transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15", valid ? "border-stone-300" : "border-red-400")}>
        <button type="button" onClick={() => setOpen((current) => !current)} aria-label="Choose country" aria-expanded={open} className="flex shrink-0 items-center gap-1.5 rounded-l-lg border-r border-stone-200 bg-stone-50 px-3 text-sm text-stone-700 hover:bg-stone-100">
          <Flag code={country} /><span className="text-xs font-medium">+{dial}</span><ChevronDown size={14} aria-hidden="true" className="text-stone-400" />
        </button>
        <input ref={input} id={id} type="tel" inputMode="tel" autoComplete="tel-national" required={required} value={national} onChange={(event) => type(event.target.value)} placeholder="Enter phone number" className="h-full min-w-0 flex-1 rounded-r-lg bg-transparent px-3 text-sm text-stone-900 outline-none placeholder:text-stone-400" />
      </div>
      {name && <input type="hidden" name={name} value={full} />}
      {!valid && <p className="mt-1 text-xs text-red-700">Not a valid {COUNTRIES.find((item) => item.code === country)?.name} number.</p>}
      {open && (
        <div className="absolute left-0 z-50 mt-1 w-full min-w-72 overflow-hidden rounded-lg border border-stone-200 bg-white shadow-lg">
          <div className="flex items-center gap-2 border-b border-stone-100 px-3"><Search size={14} aria-hidden="true" className="text-stone-400" /><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search country or code" className="h-10 w-full bg-transparent text-sm outline-none placeholder:text-stone-400" /></div>
          <ul className="max-h-60 overflow-y-auto py-1" role="listbox">
            {shown.length ? shown.map((item) => (
              <li key={item.code}><button type="button" role="option" aria-selected={item.code === country} onClick={() => pick(item.code)} className={cn("flex w-full items-center gap-3 px-3 py-2 text-left text-sm hover:bg-primary-soft", item.code === country && "bg-primary-soft")}><Flag code={item.code} /><span className="flex-1 truncate text-stone-900">{item.name}</span><span className="text-xs text-stone-500">+{item.dial}</span></button></li>
            )) : <li className="px-3 py-4 text-center text-sm text-stone-500">No country found.</li>}
          </ul>
        </div>
      )}
    </div>
  );
}
