import Link from "next/link";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { getStaffSession } from "@/services/auth";
import { formatDate } from "@/utils/format";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

export default async function BatchDetailPage({ params }) {
  const user = await getStaffSession();
  if (!user) redirect("/login");
  if (user.mustChangePassword) redirect("/change-password");
  if (!user.permissions.includes("*") && !user.permissions.includes("batches.read")) notFound();
  const { id } = await params;
  let response;
  try { response = await fetch(`${API_URL}/v1/batches/${encodeURIComponent(id)}`, { headers: { Cookie: (await cookies()).toString() }, cache: "no-store" }); }
  catch { return <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">Batch details are temporarily unavailable. Please refresh this page.</p>; }
  if (response.status === 404 || response.status === 400) notFound();
  if (!response.ok) return <p role="alert" className="rounded-xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">Batch details are temporarily unavailable. Please refresh this page.</p>;
  const data = (await response.json()).data;
  const { batch, enrollments } = data;
  return <div><Link href="/staff/batches" className="text-sm font-semibold text-primary hover:underline">← All batches</Link><div className="mt-6 flex flex-wrap items-end justify-between gap-4"><div><h1 className="font-sans text-4xl text-foreground">{batch.name}</h1><p className="mt-2 text-sm text-stone-500">{batch.course.name} · <span className="capitalize">{batch.status}</span></p></div><div className="rounded-xl border border-stone-200 bg-white px-5 py-3 text-sm"><strong className="text-xl text-primary">{batch.availableCapacity}</strong><span className="ml-2 text-stone-500">places available</span></div></div><div className="mt-8 grid gap-6 lg:grid-cols-[1.4fr_1fr]"><section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm"><h2 className="font-sans text-2xl text-foreground">Batch overview</h2><dl className="mt-5 grid gap-5 sm:grid-cols-2">{[["Starts", formatDate(batch.startDate)], ["Ends", formatDate(batch.endDate)], ["Session timing", batch.sessionTiming || "Not set"], ["Trainer / chef", batch.trainerName || "Not set"], ["Location", batch.location || "Not set"], ["Capacity", `${batch.enrolled} enrolled of ${batch.capacity}`]].map(([label, value]) => <div key={label}><dt className="text-xs font-semibold uppercase tracking-wide text-stone-400">{label}</dt><dd className="mt-1 text-sm font-medium text-stone-800">{value}</dd></div>)}</dl>{batch.notes && <p className="mt-6 border-t border-stone-100 pt-5 text-sm text-stone-600">{batch.notes}</p>}</section><section className="rounded-2xl border border-stone-200 bg-primary p-6 text-white shadow-sm"><p className="text-xs font-semibold uppercase tracking-[0.15em] text-[#fdba74]">BATCH SUMMARY</p><p className="mt-5 font-sans text-5xl">{batch.enrolled}</p><p className="mt-1 text-sm text-[#fed7aa]">Current enrollments</p><div className="mt-7 border-t border-white/20 pt-5 text-sm">Registration and feedback progress appear in the student list below. Payment tracking begins in Phase 07.</div></section></div><section className="mt-6 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm"><div className="border-b border-stone-100 px-6 py-5"><h2 className="font-sans text-2xl text-foreground">Enrolled students</h2></div>{enrollments.length ? <div className="overflow-x-auto"><Table className="w-full min-w-[650px] text-left text-sm"><TableHeader className="bg-[#faf9f7] text-xs text-stone-500"><TableRow>{["Student", "Enrollment", "Registration", "Feedback"].map((label) => <TableHead key={label} className="px-6 py-3">{label}</TableHead>)}</TableRow></TableHeader><TableBody className="divide-y divide-stone-100">{enrollments.map((entry) => <TableRow key={entry.id}><TableCell className="px-6 py-4"><p className="font-semibold text-foreground">{entry.studentName}</p><p className="text-xs text-stone-500">{entry.studentId}</p></TableCell><TableCell className="px-6 py-4 text-stone-600">{entry.enrollmentId}</TableCell><TableCell className="px-6 py-4 capitalize text-stone-600">{entry.registrationStatus.replaceAll("_", " ")}</TableCell><TableCell className="px-6 py-4 capitalize text-stone-600">{entry.feedbackStatus.replaceAll("_", " ")}</TableCell></TableRow>)}</TableBody></Table></div> : <p className="px-6 py-12 text-center text-sm text-stone-500">No students are enrolled in this batch yet.</p>}</section></div>;
}
