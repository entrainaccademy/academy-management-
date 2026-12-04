"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { apiRequest } from "@/lib/api-client";

const inputClass = "w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";

export function SearchPanel() {
  const [query, setQuery] = useState("");
  const [course, setCourse] = useState("");
  const [batch, setBatch] = useState("");
  const [courses, setCourses] = useState([]);
  const [batches, setBatches] = useState([]);
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    apiRequest("/v1/courses").then((data) => setCourses(data.items || data)).catch(() => {});
    apiRequest("/v1/batches").then((data) => setBatches(data.items || data)).catch(() => {});
  }, []);

  async function run(event) {
    event.preventDefault();
    setBusy(true); setError("");
    const params = new URLSearchParams({ q: query.trim() });
    if (course) params.set("course", course);
    if (batch) params.set("batch", batch);
    try { setResult(await apiRequest(`/v1/search?${params}`)); } catch (failure) { setError(failure.message); setResult(null); } finally { setBusy(false); }
  }

  const visibleBatches = course ? batches.filter((item) => item.course?.id === course) : batches;

  return <div className="space-y-6">
    <form onSubmit={run} className="grid gap-3 rounded-2xl border border-stone-200 bg-white p-5 shadow-sm md:grid-cols-[1fr_200px_200px_auto] md:items-end">
      <label className="text-xs font-semibold text-stone-600">Search students<div className="relative mt-1"><Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" /><input value={query} onChange={(event) => setQuery(event.target.value)} className={`${inputClass} pl-9`} placeholder="Name, phone, email, course, form answer…" minLength={2} required /></div></label>
      <label className="text-xs font-semibold text-stone-600">Course<select value={course} onChange={(event) => { setCourse(event.target.value); setBatch(""); }} className={`mt-1 ${inputClass}`}><option value="">All courses</option>{courses.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <label className="text-xs font-semibold text-stone-600">Batch<select value={batch} onChange={(event) => setBatch(event.target.value)} className={`mt-1 ${inputClass}`}><option value="">All batches</option>{visibleBatches.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      <button type="submit" disabled={busy} className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50">{busy ? "Searching…" : "Search"}</button>
    </form>
    {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</p>}
    {result && <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
      <div className="border-b border-stone-100 px-6 py-4 text-sm text-stone-500">{result.total} {result.total === 1 ? "result" : "results"}{result.total > result.items.length ? ` (showing first ${result.items.length})` : ""}</div>
      {result.items.length ? <ul className="divide-y divide-stone-100">{result.items.map((item) => <li key={item.studentId} className="px-6 py-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2"><p className="font-semibold text-stone-900">{item.studentName} <span className="ml-2 text-xs font-normal text-stone-500">{item.studentCode}</span></p><p className="text-xs text-stone-500">{item.primaryPhone} · {item.admissionCount} {item.admissionCount === 1 ? "admission" : "admissions"}</p></div>
        {item.matches.length > 0 && <p className="mt-2 flex flex-wrap gap-2">{item.matches.map((match, index) => <span key={index} className="rounded-full bg-primary-soft px-2.5 py-1 text-xs text-stone-700"><span className="font-semibold text-primary">{match.label}:</span> {match.value}</span>)}</p>}
      </li>)}</ul> : <p className="px-6 py-10 text-center text-sm text-stone-500">No students match this search.</p>}
    </section>}
    {!result && !error && <p className="text-sm text-stone-500">Enter at least two characters. Results cover student details, admissions, submitted form answers and payment status. <Link href="/staff/students" className="font-semibold text-primary hover:underline">Browse the student directory</Link></p>}
  </div>;
}
