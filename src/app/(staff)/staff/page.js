import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowUpRight, ClipboardList, IndianRupee, Plus, Radio, UserCheck, UserPlus, Wallet } from "lucide-react";
import { getStaffSession } from "@/services/auth";
import { getDashboardSummary } from "@/services/dashboard";
import { formatDate, batchTitle } from "@/utils/format";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const rupees = (paise) => `₹${((paise || 0) / 100).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
const monthLabel = (key) => new Date(`${key}-01T00:00:00+05:30`).toLocaleDateString("en-IN", { month: "short", timeZone: "Asia/Kolkata" });

function Stat({ icon: Icon, label, value, detail, href, tone = "bg-[#fff1e7] border-[#fed7aa] text-[#c2410c]" }) {
  const body = <><div className="flex items-center justify-between"><p className="text-sm font-medium text-stone-700">{label}</p><span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white/80 shadow-sm" aria-hidden="true"><Icon size={18} /></span></div><p className="mt-3 font-sans text-3xl font-semibold tracking-tight text-stone-900">{value}</p><p className="mt-1 text-xs text-stone-600">{detail}</p></>;
  const cls = `block rounded-2xl border p-5 shadow-sm ${tone}`;
  return href ? <Link href={href} className={`${cls} transition-shadow hover:shadow-md`}>{body}</Link> : <div className={cls}>{body}</div>;
}

function Card({ title, href, linkLabel = "View all", children, className = "" }) {
  return <section className={`overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm ${className}`}><div className="flex items-center justify-between border-b border-stone-100 px-5 py-4"><h2 className="text-base font-semibold text-stone-900">{title}</h2>{href && <Link href={href} className="inline-flex items-center gap-1 text-xs font-semibold text-[#c2410c] hover:underline">{linkLabel}<ArrowUpRight size={14} aria-hidden="true" /></Link>}</div>{children}</section>;
}

function CountCard({ title, count, detail, href }) {
  return <section className="flex items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white px-5 py-4 shadow-sm"><div><h2 className="text-base font-semibold text-stone-900">{title}</h2><p className="mt-0.5 text-xs text-stone-500">{detail}</p></div><div className="flex items-center gap-4"><span className="font-sans text-3xl font-semibold text-stone-900">{count}</span>{href && <Link href={href} className="inline-flex items-center gap-1 text-xs font-semibold text-[#c2410c] hover:underline">View all<ArrowUpRight size={14} aria-hidden="true" /></Link>}</div></section>;
}

const Empty = ({ children }) => <p className="px-5 py-8 text-center text-sm text-stone-500">{children}</p>;

export default async function StaffHome() {
  const user = await getStaffSession();
  if (!user) redirect("/login");
  if (user.mustChangePassword) redirect("/change-password");
  const all = user.permissions.includes("*");
  const has = (permission) => all || user.permissions.includes(permission);
  if (!has("dashboard.read")) notFound();
  const summary = await getDashboardSummary();
  const greeting = `Hello, ${user.fullName.split(" ")[0]}`;

  if (!summary) return <div><PageHeader title={greeting} /><section role="alert" className="rounded-xl border border-amber-200 bg-amber-50 px-6 py-5"><h2 className="font-semibold text-amber-950">Dashboard data is temporarily unavailable</h2><p className="mt-1 text-sm text-amber-800">Check the backend connection, then refresh this page.</p></section></div>;

  const { metrics: m, trend, batches } = summary;
  const peak = Math.max(1, ...trend.map((point) => point.admissions));
  return <div>
    <PageHeader title={greeting}>{has("admissions.manage") && <Link href="/staff/admissions" className="inline-flex h-11 items-center gap-2 rounded-lg bg-primary px-5 text-sm font-semibold text-white hover:opacity-90"><Plus size={16} aria-hidden="true" />New admission</Link>}</PageHeader>

    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Stat icon={UserPlus} label="Admissions this month" value={m.admissionsThisMonth} detail={`${m.activeStudents} students currently active`} href={has("admissions.read") ? "/staff/admissions" : undefined} />
      {summary.showMoney ? <Stat icon={IndianRupee} label="Collected this month" value={rupees(m.collectedThisMonthPaise)} detail="Net of refunds and corrections" tone="bg-[#eef3e6] border-[#d6e2c3] text-emerald-800" href="/staff/payments" /> : <Stat icon={UserCheck} label="Active students" value={m.activeStudents} detail="Confirmed or ongoing" />}
      {summary.showMoney ? <Stat icon={Wallet} label="Balance to collect" value={rupees(m.outstandingPaise)} detail={`${m.studentsWithBalance} student${m.studentsWithBalance === 1 ? "" : "s"} still owe fees`} tone="bg-[#fde9e3] border-[#f8cfc4] text-red-700" href="/staff/payments" /> : <Stat icon={ClipboardList} label="Registrations to review" value={m.registrationsToReview} detail="Submitted, waiting for staff" />}
      <Stat icon={ClipboardList} label="Registration forms pending" value={m.pendingRegistrations} detail={`${m.registrationsToReview} submitted, ready to review`} tone="bg-[#fdf3d8] border-[#f5e2a8] text-amber-700" href={has("registrations.read") ? "/staff/registrations" : undefined} />
    </div>

    <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(320px,1fr)]">
      <div className="space-y-5">
        <Card title="Current batches" href={has("batches.read") ? "/staff/batches" : undefined}>
          {batches.length ? <Table className="min-w-[520px]"><TableHeader><TableRow className="hover:bg-stone-50"><TableHead className="pl-5">Batch</TableHead><TableHead>Starts</TableHead><TableHead>Seats filled</TableHead><TableHead className="pr-5">Status</TableHead></TableRow></TableHeader><TableBody>{batches.map((batch) => {
            const percent = Math.min(100, Math.round((batch.enrolled / batch.capacity) * 100));
            return <TableRow key={batch.id}><TableCell className="pl-5"><p className="font-semibold text-stone-900">{batchTitle(batch.name)}</p><p className="text-xs text-stone-500">{batch.courseName}</p></TableCell><TableCell>{formatDate(batch.startDate)}</TableCell><TableCell><div className="flex items-center gap-3"><div className="h-2 w-24 overflow-hidden rounded-full bg-stone-100"><div className={`h-full rounded-full ${percent >= 100 ? "bg-red-500" : "bg-[#c2410c]"}`} style={{ width: `${percent}%` }} /></div><span className="text-xs text-stone-600">{batch.enrolled}/{batch.capacity}</span></div></TableCell><TableCell className="pr-5"><Badge variant={batch.status === "ongoing" ? "progress" : "info"}>{batch.status}</Badge></TableCell></TableRow>;
          })}</TableBody></Table> : <Empty>No upcoming or running batches.</Empty>}
        </Card>

        <Card title="Admissions, last 6 months">
          <div className="flex h-36 items-end gap-3 px-5 pb-4 pt-6">{trend.map((point) => <div key={point.month} className="flex flex-1 flex-col items-center gap-1.5"><span className="text-xs font-medium text-stone-700">{point.admissions}</span><div className="flex h-20 w-full items-end"><div className="w-full rounded-t-md bg-[#c2410c]/80" style={{ height: `${Math.max(point.admissions ? 8 : 2, (point.admissions / peak) * 100)}%` }} /></div><span className="text-[11px] text-stone-500">{monthLabel(point.month)}</span></div>)}</div>
        </Card>
      </div>

      <div className="space-y-5">
        <Link href={has("sessions.monitor") ? "/staff/live-sessions" : "/staff"} className="flex items-center justify-between rounded-2xl bg-[#c2410c] p-5 text-white shadow-sm"><div><p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-orange-200"><Radio size={14} aria-hidden="true" />Live now</p><p className="mt-2 font-sans text-3xl font-semibold">{m.fillingNow} filling forms</p><p className="mt-1 text-xs text-orange-100">{m.devicesOnline} academy device{m.devicesOnline === 1 ? "" : "s"} online</p></div><ArrowUpRight size={22} aria-hidden="true" /></Link>

        {summary.showMoney && <CountCard title="Fees to collect" count={m.studentsWithBalance} detail={`${rupees(m.outstandingPaise)} pending`} href="/staff/payments" />}
        <CountCard title="Registration forms pending" count={m.pendingRegistrations} detail="Not started or still filling" href={has("registrations.read") ? "/staff/registrations" : undefined} />
        <CountCard title="Waiting for feedback" count={m.awaitingFeedback} detail="Completed courses without feedback" href={has("feedback.read") ? "/staff/feedback" : undefined} />
      </div>
    </div>
  </div>;
}
