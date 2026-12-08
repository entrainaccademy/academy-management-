"use client";

import { TableSkeleton } from "@/components/ui/skeleton";
import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api-client";
import { Notify } from "@/components/ui/toast";
import { PaginationBar } from "@/components/ui/pagination";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const inputClass = "rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";
const when = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });

export function AuditLogTable() {
  const [action, setAction] = useState("");
  const [applied, setApplied] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams({ page: String(page), limit: "30" });
    if (applied) params.set("action", applied);
    apiRequest(`/v1/audit-logs?${params}`).then((result) => { if (active) { setData(result); setError(""); } }).catch((failure) => { if (active) setError(failure.message); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [page, applied]);

  function apply(event) { event.preventDefault(); setLoading(true); setPage(1); setApplied(action.trim()); }
  const pages = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;

  const from = data?.items.length ? (page - 1) * data.limit + 1 : 0;
  const to = data ? Math.min(data.total, page * data.limit) : 0;
  const go = (next) => { setLoading(true); setPage(next); };

  return <div>
    <div className="mb-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <h1 className="font-sans text-3xl font-semibold tracking-tight text-foreground">Audit logs</h1>
      <form onSubmit={apply} className="flex flex-wrap gap-2"><input value={action} onChange={(event) => setAction(event.target.value)} className={`${inputClass} h-10 w-64`} placeholder="Filter by action, e.g. payment" aria-label="Filter by action" /><button type="submit" className="h-10 rounded-lg border border-stone-300 bg-white px-4 text-sm font-medium text-stone-700 hover:bg-stone-50">Filter</button></form>
    </div>
    <Notify error={error} />
    <section className="flex h-[calc(100dvh-14.5rem)] min-h-96 flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
      {loading ? <TableSkeleton columns={4} /> : data?.items.length ? <Table className="min-w-[720px]"><TableHeader><TableRow className="hover:bg-stone-100"><TableHead className="pl-6">When</TableHead><TableHead>Who</TableHead><TableHead>Action</TableHead><TableHead className="pr-6">Record</TableHead></TableRow></TableHeader><TableBody>{data.items.map((entry) => <TableRow key={entry.id}><TableCell className="whitespace-nowrap pl-6 text-stone-600">{when.format(new Date(entry.occurredAt))}</TableCell><TableCell>{entry.actor ? <><span className="font-medium text-stone-900">{entry.actor.name}</span><span className="block text-xs text-stone-500">{entry.actor.email}</span></> : <span className="text-stone-500">System</span>}</TableCell><TableCell className="font-mono text-xs text-stone-800">{entry.action}</TableCell><TableCell className="pr-6 text-stone-600">{entry.entityType}{entry.summary ? <span className="block text-xs text-stone-500">{entry.summary}</span> : null}</TableCell></TableRow>)}</TableBody></Table> : <p className="p-10 text-center text-sm text-stone-500">No activity recorded{applied ? " for this filter" : " yet"}.</p>}
      {data && <PaginationBar from={from} to={to} total={data.total} page={page} pages={pages} onPage={go} />}
    </section>
  </div>;
}
