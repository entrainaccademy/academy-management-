"use client";

import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api-client";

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

  return <div className="space-y-5">
    <form onSubmit={apply} className="flex flex-wrap gap-2"><input value={action} onChange={(event) => setAction(event.target.value)} className={`${inputClass} w-64`} placeholder="Filter by action, e.g. payment" aria-label="Filter by action" /><button type="submit" className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50">Filter</button></form>
    {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</p>}
    <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
      {loading ? <p role="status" className="p-6 text-sm text-stone-500">Loading activity…</p> : data?.items.length ? <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-sm"><thead className="bg-stone-50 text-xs uppercase tracking-wide text-stone-500"><tr><th className="px-6 py-3 font-semibold">When</th><th className="px-6 py-3 font-semibold">Who</th><th className="px-6 py-3 font-semibold">Action</th><th className="px-6 py-3 font-semibold">Record</th></tr></thead><tbody className="divide-y divide-stone-100">{data.items.map((entry) => <tr key={entry.id}><td className="whitespace-nowrap px-6 py-3 text-stone-600">{when.format(new Date(entry.occurredAt))}</td><td className="px-6 py-3">{entry.actor ? <><span className="font-medium text-stone-900">{entry.actor.name}</span><span className="block text-xs text-stone-500">{entry.actor.email}</span></> : <span className="text-stone-500">System</span>}</td><td className="px-6 py-3 font-mono text-xs text-stone-800">{entry.action}</td><td className="px-6 py-3 text-stone-600">{entry.entityType}{entry.summary ? <span className="block text-xs text-stone-500">{entry.summary}</span> : null}</td></tr>)}</tbody></table></div> : <p className="p-10 text-center text-sm text-stone-500">No activity recorded{applied ? " for this filter" : " yet"}.</p>}
    </section>
    {data && data.total > data.limit && <div className="flex items-center justify-between text-sm text-stone-600"><span>Page {page} of {pages}</span><span className="flex gap-2"><button type="button" disabled={page <= 1} onClick={() => { setLoading(true); setPage(page - 1); }} className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 disabled:opacity-50">Previous</button><button type="button" disabled={page >= pages} onClick={() => { setLoading(true); setPage(page + 1); }} className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 disabled:opacity-50">Next</button></span></div>}
  </div>;
}
