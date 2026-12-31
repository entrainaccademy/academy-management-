"use client";

import { TableSkeleton } from "@/components/ui/skeleton";
import { ExportButton, FilterFields, courseOptions, passesFilters, useListFilters } from "@/components/ui/list-filters";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { apiRequest } from "@/lib/api-client";
import { useAutoRefresh } from "@/lib/use-auto-refresh";
import { formatDate, batchTitle, titleCase } from "@/utils/format";
import { Notify, useToast } from "@/components/ui/toast";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Select, Textarea } from "@/components/ui/input";
import { PhoneInput } from "@/components/ui/phone-input";
import { Field } from "@/components/ui/label";
import { FormDialog } from "@/components/ui/form-dialog";
import { usePaged } from "@/components/ui/pagination";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { IconButton } from "@/components/ui/icon-button";
import { RowMenu } from "@/components/ui/row-menu";

const statusVariant = { new: "warning", converted: "success", dropped: "default" };

export function EnquiryManagement({ title = "Enquiries", canManage, canViewId, canAdmit }) {
  const { confirm } = useToast();
  const router = useRouter();
  const [items, setItems] = useState([]);
  const [courses, setCourses] = useState([]);
  const [batches, setBatches] = useState([]);
  const [status, setStatus] = useState("");
  const [query, setQuery] = useState("");
  const [applied, setApplied] = useState({ q: "", status: "" });
  const [editing, setEditing] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [rows, setRows] = useState([{ course: "", batch: "" }]);
  const [revealed, setRevealed] = useState({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    Promise.all([apiRequest("/v1/courses?status=active"), apiRequest("/v1/batches")]).then(([c, b]) => { setCourses(c.items); setBatches(b.items); }).catch(() => {});
  }, []);
  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(); if (applied.q) params.set("q", applied.q); if (applied.status) params.set("status", applied.status);
    apiRequest(`/v1/enquiries?${params}`).then((data) => { if (active) { setItems(data.items); setError(""); } }).catch((failure) => { if (active) setError(failure.message); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [applied]);

  async function reload() { const params = new URLSearchParams(); if (applied.q) params.set("q", applied.q); if (applied.status) params.set("status", applied.status); setItems((await apiRequest(`/v1/enquiries?${params}`)).items); }
  useAutoRefresh(reload);
  function openForm(item) { setEditing(item); setRows(item?.interests.length ? item.interests.map((entry) => ({ course: entry.course.id, batch: entry.batch?.id || "" })) : [{ course: "", batch: "" }]); setFormOpen(true); setError(""); setNotice(""); }
  const upcoming = (courseId) => batches.filter((batch) => batch.course.id === courseId && ["upcoming", "ongoing"].includes(batch.status));

  async function submit(event) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    const values = new FormData(event.currentTarget);
    const payload = { fullName: String(values.get("fullName")), primaryPhone: String(values.get("primaryPhone")), place: String(values.get("place") || ""), stay: values.get("stay") === "yes", notes: String(values.get("notes") || ""), interests: rows.filter((row) => row.course).map((row) => ({ course: row.course, ...(row.batch ? { batch: row.batch } : {}) })) };
    const idNumber = String(values.get("idNumber") || "").trim();
    if (idNumber || !editing) payload.idNumber = idNumber;
    try {
      await apiRequest(`/v1/enquiries${editing ? `/${editing.id}` : ""}`, { method: editing ? "PATCH" : "POST", body: JSON.stringify(payload) });
      await reload(); setFormOpen(false); setNotice(editing ? "Enquiry updated." : "Enquiry saved.");
    } catch (failure) { setError(failure.message); } finally { setBusy(false); }
  }
  async function remove(item) {
    if (!(await confirm({ title: "Delete enquiry?", message: `Delete the enquiry for ${item.fullName} (${item.enquiryId})? Admissions already created from it are not affected.`, confirmLabel: "Delete enquiry", danger: true }))) return;
    setBusy(true); setError(""); setNotice("");
    try { await apiRequest(`/v1/enquiries/${item.id}`, { method: "DELETE" }); await reload(); setNotice("Enquiry deleted."); } catch (failure) { setError(failure.message); } finally { setBusy(false); }
  }
  async function setItemStatus(item, next) { setBusy(true); setError(""); try { await apiRequest(`/v1/enquiries/${item.id}`, { method: "PATCH", body: JSON.stringify({ status: next }) }); await reload(); } catch (failure) { setError(failure.message); } finally { setBusy(false); } }
  async function reveal(item) {
    if (revealed[item.id]) { setRevealed((current) => { const next = { ...current }; delete next[item.id]; return next; }); return; }
    try { const data = await apiRequest(`/v1/enquiries/${item.id}/id-number`); setRevealed((current) => ({ ...current, [item.id]: data.idNumber.replace(/(\d{4})(?=\d)/g, "$1 ") })); setTimeout(() => setRevealed((current) => { const next = { ...current }; delete next[item.id]; return next; }), 15000); } catch (failure) { setError(failure.message); }
  }
  function apply(event) { event.preventDefault(); setLoading(true); setApplied({ q: query.trim(), status }); }

  const filters = useListFilters();
  const visible = items.filter((item) => passesFilters(filters, { courseIds: item.interests.map((entry) => entry.course.id), date: item.createdAt }));
  const { rows: pageRows, controls } = usePaged(visible, 15, `${applied.q}|${applied.status}|${filters.key}`);

  return (
    <div>
      <Notify error={error} /><Notify notice={notice} />
      <PageHeader title={title}>{canManage && <Button type="button" onClick={() => openForm(null)} className="h-11 gap-2 px-5"><Plus size={16} aria-hidden="true" />New enquiry</Button>}</PageHeader>

      <section className="flex h-[calc(100dvh-14.5rem)] min-h-96 flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        <form onSubmit={apply} className="flex flex-wrap items-center gap-3 border-b border-stone-100 p-4">
          <div className="relative w-full max-w-xs"><Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" /><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Name, phone, place or ID…" aria-label="Search enquiries" className="h-10 pl-9" /></div>
          <Select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Status" className="h-10 w-40"><option value="">All statuses</option><option value="new">New</option><option value="converted">Converted</option><option value="dropped">Dropped</option></Select>
          <FilterFields filters={filters} courses={courseOptions(items.flatMap((item) => item.interests), (entry) => entry.course)} label="Enquired" onClear={() => { setQuery(""); setStatus(""); setApplied({ q: "", status: "" }); }} />
          <ExportButton filename="enquiries" rows={visible} columns={[["Enquiry ID", (r) => r.enquiryId], ["Name", (r) => r.fullName], ["Phone", (r) => r.primaryPhone], ["Place", (r) => r.place], ["Courses", (r) => r.interests.map((entry) => entry.course.name).join("; ")], ["Stay", (r) => (r.stay ? "Yes" : "No")], ["Status", (r) => r.status], ["Created", (r) => formatDate(r.createdAt)]]} />
          <Button type="submit" variant="outline" className="h-10">Apply</Button>
        </form>
        {loading ? <TableSkeleton columns={5} /> : pageRows.length ? (
          <Table className="min-w-[860px]">
            <TableHeader><TableRow className="hover:bg-stone-50"><TableHead className="pl-5">Student</TableHead><TableHead>Courses / batches</TableHead><TableHead>Aadhaar</TableHead><TableHead>Stay</TableHead><TableHead>Status</TableHead><TableHead className="pr-5 text-right">Actions</TableHead></TableRow></TableHeader>
            <TableBody>
              {pageRows.map((item) => (
                <TableRow key={item.id} className="align-top">
                  <TableCell className="pl-5"><p className="font-semibold text-stone-900">{item.fullName}</p><p className="text-xs text-stone-500">{item.primaryPhone}{item.place ? ` · ${item.place}` : ""}</p><p className="text-xs text-stone-400">{item.enquiryId} · {formatDate(item.createdAt)}</p></TableCell>
                  <TableCell>{item.interests.length ? item.interests.map((entry, index) => <p key={index} className="text-stone-800">{titleCase(entry.course.name)}<span className="block text-xs text-stone-500">{entry.batch ? `${batchTitle(entry.batch.name) !== entry.course.name ? `${batchTitle(entry.batch.name)} · ` : ""}${formatDate(entry.batch.startDate)}` : "Batch not decided"}{item.convertedCourses.includes(entry.course.id) ? " · admitted" : ""}</span></p>) : <span className="text-stone-500">—</span>}</TableCell>
                  <TableCell className="font-mono text-xs">{item.hasIdNumber ? <>{revealed[item.id] || item.idMasked}{canViewId && <button type="button" onClick={() => reveal(item)} className="ml-2 font-sans font-semibold text-primary hover:underline">{revealed[item.id] ? "Hide" : "Show"}</button>}</> : <span className="font-sans text-stone-500">—</span>}</TableCell>
                  <TableCell>{item.stay ? "Yes" : "No"}</TableCell>
                  <TableCell><Badge variant={statusVariant[item.status]}>{item.status}</Badge></TableCell>
                  <TableCell className="pr-5"><div className="flex justify-end gap-2">
                    {canManage && <IconButton kind="edit" onClick={() => openForm(item)} />}
                    <RowMenu items={[
                      { label: "Start admission", onClick: () => router.push(`/staff/admissions?enquiry=${item.id}`), hidden: !canAdmit || item.status !== "new" },
                      { label: "Mark dropped", onClick: () => setItemStatus(item, "dropped"), hidden: !canManage || item.status !== "new", disabled: busy },
                      { label: "Reopen", onClick: () => setItemStatus(item, "new"), hidden: !canManage || item.status !== "dropped", disabled: busy },
                      { label: "Delete", onClick: () => remove(item), hidden: !canManage, disabled: busy, danger: true },
                    ]} />
                  </div></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : <p className="px-6 py-14 text-center text-sm text-stone-500">No enquiries {applied.q || applied.status ? "match this filter" : "yet"}.</p>}
        {controls}
      </section>

      <FormDialog open={formOpen && canManage} onOpenChange={setFormOpen} title={editing ? "Edit enquiry" : "New enquiry"} description="Details taken from the student before admission." onSubmit={submit} busy={busy} submitLabel={editing ? "Save changes" : "Save enquiry"} formKey={editing?.id || "new"} size="max-w-3xl">
        <Field label="Name"><Input name="fullName" required defaultValue={editing?.fullName || ""} /></Field>
        <Field label="Phone / WhatsApp"><PhoneInput name="primaryPhone" required defaultValue={editing?.primaryPhone || ""} /></Field>
        <Field label="Place (city / town)"><Input name="place" defaultValue={editing?.place || ""} /></Field>
        <Field label="Aadhaar number"><Input name="idNumber" inputMode="numeric" autoComplete="off" placeholder={editing?.hasIdNumber ? `${editing.idMasked} — leave blank to keep` : "12 digits"} /></Field>
        <div className="space-y-2 sm:col-span-2">
          <p className="text-sm font-medium text-stone-700">Course and batch <span className="font-normal text-stone-500">— add a second row if the student takes two courses</span></p>
          {rows.map((row, index) => (
            <div key={index} className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_auto]">
              <Select aria-label="Course" value={row.course} onChange={(event) => setRows((current) => current.map((entry, position) => position === index ? { course: event.target.value, batch: "" } : entry))}><option value="">Select course</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.name}</option>)}</Select>
              <Select aria-label="Batch" value={row.batch} disabled={!row.course} onChange={(event) => setRows((current) => current.map((entry, position) => position === index ? { ...entry, batch: event.target.value } : entry))}><option value="">Batch not decided</option>{upcoming(row.course).map((batch) => <option key={batch.id} value={batch.id}>{batch.name} · {formatDate(batch.startDate)}</option>)}</Select>
              {rows.length > 1 && <Button type="button" variant="outline" className="h-11" onClick={() => setRows((current) => current.filter((_, position) => position !== index))}>Remove</Button>}
            </div>
          ))}
          {rows.length < 6 && <button type="button" className="text-sm font-semibold text-primary hover:underline" onClick={() => setRows((current) => [...current, { course: "", batch: "" }])}>+ Add another course</button>}
        </div>
        <Field label="Accommodation (stay)"><Select name="stay" defaultValue={editing?.stay ? "yes" : "no"}><option value="no">Not needed</option><option value="yes">Needs stay</option></Select></Field>
        <Field label="Add note" className="sm:col-span-2"><Textarea name="notes" rows={3} defaultValue={editing?.notes || ""} /></Field>
      </FormDialog>
    </div>
  );
}
