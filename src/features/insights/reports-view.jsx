"use client";

import { CardsSkeleton, Skeleton } from "@/components/ui/skeleton";
import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api-client";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const rupees = (paise) => `₹${(paise / 100).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
const monthLabel = (key) => new Intl.DateTimeFormat("en-IN", { month: "short", year: "2-digit", timeZone: "UTC" }).format(new Date(`${key}-01T00:00:00Z`));
const registrationLabels = { pending: "Pending", in_progress: "In progress", submitted: "Submitted", under_review: "Under review", verified: "Verified", correction_required: "Needs correction" };

function Stat({ label, value }) { return <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"><p className="text-xs font-medium text-stone-500">{label}</p><p className="mt-2 text-2xl font-semibold text-stone-900">{value}</p></div>; }
function Card({ title, children }) { return <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm"><h2 className="border-b border-stone-100 px-6 py-4 text-base font-semibold text-stone-900">{title}</h2>{children}</section>; }
function csv(rows) { return rows.map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n"); }

export function ReportsView() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => { apiRequest("/v1/reports/summary").then(setData).catch((failure) => setError(failure.message)); }, []);

  function exportCsv() {
    const rows = [["Course", "Admissions", "Net collected (INR)"], ...data.byCourse.map((c) => [c.name, c.admissions, (c.revenuePaise / 100).toFixed(2)])];
    const url = URL.createObjectURL(new Blob([csv(rows)], { type: "text/csv" }));
    const link = document.createElement("a"); link.href = url; link.download = "course-report.csv"; link.click(); URL.revokeObjectURL(url);
  }

  if (error) return <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</p>;
  if (!data) return <div className="space-y-5"><CardsSkeleton /><Skeleton className="h-64 w-full rounded-2xl" /></div>;
  const { totals } = data;
  const maxMonth = Math.max(1, ...data.monthlyAdmissions.map((m) => m.admissions));

  return <div className="space-y-6">
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      <Stat label="Students" value={totals.students} /><Stat label="Active admissions" value={totals.admissions} /><Stat label="Cancelled" value={totals.cancelled} />
      <Stat label="Fees due" value={rupees(totals.duePaise)} /><Stat label="Collected" value={rupees(totals.collectedPaise)} /><Stat label="Outstanding" value={rupees(totals.outstandingPaise)} />
    </div>
    <div className="grid gap-6 xl:grid-cols-2">
      <Card title="Admissions by month">{data.monthlyAdmissions.length ? <div className="flex h-56 items-end gap-3 px-6 pb-4 pt-8">{data.monthlyAdmissions.map((m) => <div key={m.month} className="flex flex-1 flex-col items-center gap-2"><span className="text-xs font-semibold text-stone-700">{m.admissions}</span><div className="w-full rounded-t-md bg-primary" style={{ height: `${Math.max(6, (m.admissions / maxMonth) * 140)}px` }} /><span className="text-[11px] text-stone-500">{monthLabel(m.month)}</span></div>)}</div> : <p className="p-8 text-center text-sm text-stone-500">No admissions yet.</p>}</Card>
      <Card title="Registration forms"><ul className="divide-y divide-stone-100">{Object.entries(registrationLabels).map(([key, label]) => <li key={key} className="flex justify-between px-6 py-3 text-sm"><span className="text-stone-600">{label}</span><span className="font-semibold text-stone-900">{data.registrationStatus[key] || 0}</span></li>)}</ul></Card>
    </div>
    <Card title="Courses"><div className="flex justify-end px-6 pt-3"><button type="button" onClick={exportCsv} className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-50">Export CSV</button></div>{data.byCourse.length ? <div className="overflow-x-auto"><Table className="w-full min-w-[520px] text-left text-sm"><TableHeader className="text-xs uppercase tracking-wide text-stone-500"><TableRow><TableHead className="px-6 py-3 font-semibold">Course</TableHead><TableHead className="px-6 py-3 font-semibold">Admissions</TableHead><TableHead className="px-6 py-3 font-semibold">Net collected</TableHead></TableRow></TableHeader><TableBody className="divide-y divide-stone-100">{data.byCourse.map((c) => <TableRow key={c.id}><TableCell className="px-6 py-3 font-medium text-stone-900">{c.name}{!c.isActive && <span className="ml-2 text-xs text-stone-500">inactive</span>}</TableCell><TableCell className="px-6 py-3">{c.admissions}</TableCell><TableCell className="px-6 py-3">{rupees(c.revenuePaise)}</TableCell></TableRow>)}</TableBody></Table></div> : <p className="p-8 text-center text-sm text-stone-500">No courses yet.</p>}</Card>
    <Card title="Batch capacity">{data.byBatch.length ? <ul className="divide-y divide-stone-100">{data.byBatch.map((b) => { const pct = Math.min(100, Math.round((b.enrolled / b.capacity) * 100)); return <li key={b.id} className="px-6 py-3"><div className="flex justify-between text-sm"><span className="font-medium text-stone-900">{b.name} <span className="ml-1 text-xs capitalize text-stone-500">{b.status}</span></span><span className="text-stone-600">{b.enrolled} / {b.capacity}</span></div><div className="mt-2 h-2 rounded-full bg-stone-100"><div className="h-2 rounded-full bg-accent" style={{ width: `${pct}%` }} /></div></li>; })}</ul> : <p className="p-8 text-center text-sm text-stone-500">No batches yet.</p>}</Card>
  </div>;
}
