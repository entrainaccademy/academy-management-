"use client";

import { useEffect, useRef, useState } from "react";
import { CalendarDays, Download, RotateCcw } from "lucide-react";
import { exportCsv } from "@/utils/export-csv";
import { titleCase } from "@/utils/format";
import { Input, Select } from "@/components/ui/input";

const day = (value) => (value ? new Date(value).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }) : "");

/** Shared course + date-range filter state for list pages. */
export function useListFilters() {
  const [course, setCourse] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  return { course, from, to, setCourse, setFrom, setTo, key: `${course}|${from}|${to}`, active: !!(course || from || to), clear: () => { setCourse(""); setFrom(""); setTo(""); } };
}

/** True when the record's course(s) and date pass the filters. `courseIds` may be one id or a list. */
export function passesFilters(filters, { courseIds, date }) {
  if (filters.course && ![].concat(courseIds ?? []).map(String).includes(filters.course)) return false;
  const when = day(date);
  if (filters.from && (!when || when < filters.from)) return false;
  if (filters.to && (!when || when > filters.to)) return false;
  return true;
}

const short = (value) => (value ? new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "");

function DateRange({ filters, label }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const close = (event) => { if (box.current && !box.current.contains(event.target)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);
  const text = filters.from || filters.to ? `${short(filters.from) || "From"} – ${short(filters.to) || "To"}` : "From – To";
  return (
    <div ref={box} className="relative">
      <button type="button" onClick={() => setOpen((current) => !current)} aria-expanded={open} className="flex h-10 items-center gap-2 rounded-lg border border-stone-300 bg-white px-3 text-sm text-stone-700 hover:bg-stone-50"><CalendarDays size={16} aria-hidden="true" className="text-stone-500" /><span className="text-stone-700">{label} date</span><span className={filters.from || filters.to ? "font-medium text-stone-900" : "text-stone-400"}>{text}</span></button>
      {open && (
        <div className="absolute left-0 top-full z-40 mt-2 w-72 rounded-xl border border-stone-200 bg-white p-4 shadow-lg">
          <label className="block text-xs font-medium text-stone-600">From<Input type="date" value={filters.from} max={filters.to || undefined} onChange={(event) => filters.setFrom(event.target.value)} className="mt-1 h-10" /></label>
          <label className="mt-3 block text-xs font-medium text-stone-600">To<Input type="date" value={filters.to} min={filters.from || undefined} onChange={(event) => filters.setTo(event.target.value)} className="mt-1 h-10" /></label>
          <div className="mt-4 flex justify-between"><button type="button" onClick={() => { filters.setFrom(""); filters.setTo(""); }} className="text-xs font-semibold text-stone-500 hover:text-stone-800">Reset</button><button type="button" onClick={() => setOpen(false)} className="text-xs font-semibold text-[#c2410c]">Done</button></div>
        </div>
      )}
    </div>
  );
}

/** Course dropdown (optional), date-range pill and "Clear filters". `courses` is a list of [id, name]; `onClear` also resets the page's own filters. */
export function FilterFields({ filters, courses, label = "Date", onClear }) {
  return (
    <>
      {courses && <Select value={filters.course} onChange={(event) => filters.setCourse(event.target.value)} aria-label="Filter by course" className="h-10 w-48 max-w-full"><option value="">All courses</option>{courses.map(([id, name]) => <option key={id} value={id}>{titleCase(name)}</option>)}</Select>}
      <DateRange filters={filters} label={label} />
      <button type="button" onClick={() => { filters.clear(); onClear?.(); }} className="flex h-10 items-center gap-2 rounded-lg px-3 text-sm text-stone-600 hover:bg-stone-100"><RotateCcw size={15} aria-hidden="true" />Clear filters</button>
    </>
  );
}

/** Right-aligned Export button for a toolbar: downloads the currently filtered rows as CSV. */
export function ExportButton({ filename, columns, rows }) {
  return <button type="button" onClick={() => exportCsv(filename, columns, rows)} disabled={!rows.length} className="ml-auto flex h-10 items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 text-sm font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50"><Download size={15} aria-hidden="true" />Export</button>;
}

export const courseOptions = (items, pick) => [...new Map(items.map((item) => [pick(item).id, pick(item).name])).entries()];
