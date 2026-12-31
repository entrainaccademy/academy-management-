"use client";

import { TableSkeleton } from "@/components/ui/skeleton";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { apiRequest } from "@/lib/api-client";
import { useAutoRefresh } from "@/lib/use-auto-refresh";
import { formatDate } from "@/utils/format";
import { Notify, useToast } from "@/components/ui/toast";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { FormDialog } from "@/components/ui/form-dialog";
import { usePaged } from "@/components/ui/pagination";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { IconButton } from "@/components/ui/icon-button";

function rupees(paise) { return `₹${(paise / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`; }
function toPaise(value) { const number = Number(value); if (!Number.isFinite(number) || number < 0 || !/^\d+(?:\.\d{1,2})?$/.test(String(value))) throw new Error("Enter a valid fee in rupees, with at most two decimal places."); return Math.round(number * 100); }
function localDateInput(value) { if (!value) return ""; const parts = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(new Date(value)); const get = (type) => parts.find((part) => part.type === type).value; return `${get("year")}-${get("month")}-${get("day")}`; }
function addDays(dateText, days) { const [y, m, d] = dateText.split("-").map(Number); const date = new Date(Date.UTC(y, m - 1, d + days)); return date.toISOString().slice(0, 10); }
function toIso(value, endOfDay = false) { return new Date(`${value}T${endOfDay ? "23:59:00" : "00:00:00"}+05:30`).toISOString(); }

export function AcademicManagement({ title, kind, canManage }) {
  const { confirm } = useToast();
  const isCourse = kind === "courses";
  const [items, setItems] = useState([]);
  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [editing, setEditing] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [draft, setDraft] = useState({ course: "", startDate: "", endDate: "", capacity: "", sessionTiming: "", trainerName: "", location: "" });
  const [busy, setBusy] = useState(false);
  const [filter, setFilter] = useState("all");

  const refresh = useCallback(async () => {
    const [list, courseList] = await Promise.all([apiRequest(`/v1/${kind}`), isCourse ? Promise.resolve(null) : apiRequest("/v1/courses")]);
    setItems(list.items); if (courseList) setCourses(courseList.items);
  }, [kind, isCourse]);
  useEffect(() => { let active = true; Promise.all([apiRequest(`/v1/${kind}`), isCourse ? Promise.resolve(null) : apiRequest("/v1/courses")]).then(([list, courseList]) => { if (!active) return; setItems(list.items); if (courseList) setCourses(courseList.items); }).catch((failure) => { if (active) setError(failure.message); }).finally(() => { if (active) setLoading(false); }); return () => { active = false; }; }, [kind, isCourse]);

  useAutoRefresh(refresh);
  const courseById = (id) => courses.find((course) => course.id === id);
  function batchName() {
    const course = courseById(draft.course);
    const unchanged = editing && editing.course.id === draft.course && localDateInput(editing.startDate) === draft.startDate;
    if (unchanged) return editing.name;
    return `${course?.name || "Batch"} — ${formatDate(toIso(draft.startDate))}`.slice(0, 120);
  }
  function pickCourse(courseId) {
    const course = courseById(courseId);
    const previous = editing ? null : items.find((batch) => batch.course.id === courseId);
    setDraft((current) => ({
      ...current, course: courseId,
      endDate: current.startDate && course?.durationDays ? addDays(current.startDate, course.durationDays - 1) : current.endDate,
      ...(previous ? { capacity: String(previous.capacity), sessionTiming: previous.sessionTiming || "", trainerName: previous.trainerName || "", location: previous.location || "" } : {}),
    }));
  }
  function pickStart(value) {
    const course = courseById(draft.course);
    setDraft((current) => ({ ...current, startDate: value, endDate: value && course?.durationDays ? addDays(value, course.durationDays - 1) : current.endDate }));
  }
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    const form = event.currentTarget; const data = new FormData(form);
    try {
      const payload = isCourse ? { name: data.get("name"), category: data.get("category"), description: data.get("description"), duration: data.get("duration"), ...(data.get("durationDays") ? { durationDays: Number(data.get("durationDays")) } : {}), standardFeePaise: toPaise(data.get("fee")), ...(data.get("stayFee") ? { stayFeePaise: toPaise(data.get("stayFee")) } : {}), isActive: data.get("isActive") === "true" } : { name: batchName(), course: draft.course, startDate: toIso(draft.startDate), endDate: toIso(draft.endDate, true), sessionTiming: draft.sessionTiming, capacity: Number(draft.capacity), trainerName: draft.trainerName, location: draft.location, status: editing ? data.get("status") : "upcoming", notes: data.get("notes") };
      await apiRequest(`/v1/${kind}${editing ? `/${editing.id}` : ""}`, { method: editing ? "PATCH" : "POST", body: JSON.stringify(payload) });
      await refresh(); setEditing(null); setFormOpen(false); setNotice(`${isCourse ? "Course" : "Batch"} ${editing ? "updated" : "created"}.`);
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }

  const visible = items.filter((item) => filter === "all" || (isCourse ? (filter === "active" ? item.isActive : !item.isActive) : item.status === filter));
  const { rows, controls } = usePaged(visible, 15, filter);
  const noun = isCourse ? "course" : "batch";
  async function remove(item) {
    if (!(await confirm({ title: `Delete ${noun}?`, message: `Delete "${item.name}"? ${isCourse ? "This only works if the course has no batches or admissions; otherwise mark it Inactive." : "This only works if the batch has no admissions; otherwise set it to Cancelled."}`, confirmLabel: `Delete ${noun}`, danger: true }))) return;
    setBusy(true); setError(""); setNotice("");
    try { await apiRequest(`/v1/${kind}/${item.id}`, { method: "DELETE" }); await refresh(); setNotice(`${isCourse ? "Course" : "Batch"} deleted.`); } catch (failure) { setError(failure.message); } finally { setBusy(false); }
  }
  const openDialog = (item) => {
    setEditing(item); setFormOpen(true);
    if (!isCourse) setDraft(item ? { course: item.course.id, startDate: localDateInput(item.startDate), endDate: localDateInput(item.endDate), capacity: String(item.capacity), sessionTiming: item.sessionTiming || "", trainerName: item.trainerName || "", location: item.location || "" } : { course: "", startDate: "", endDate: "", capacity: "", sessionTiming: "", trainerName: "", location: "" });
  };
  const batchStatuses = ["upcoming", "ongoing", "completed", "cancelled"];
  const cap = (text) => text[0].toUpperCase() + text.slice(1);

  return (
    <div>
      <Notify error={error} /><Notify notice={notice} />
      <PageHeader title={title}>{canManage && <Button type="button" onClick={() => openDialog(null)} className="h-11 gap-2 px-5"><Plus size={16} aria-hidden="true" />New {noun}</Button>}</PageHeader>

      <section className="flex h-[calc(100dvh-14.5rem)] min-h-96 flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center gap-3 border-b border-stone-100 p-4">
          <Select value={filter} onChange={(event) => setFilter(event.target.value)} aria-label="Filter by status" className="h-10 w-44"><option value="all">All statuses</option>{(isCourse ? ["active", "inactive"] : batchStatuses).map((status) => <option key={status} value={status}>{cap(status)}</option>)}</Select>
        </div>
        {loading ? <TableSkeleton columns={5} /> : rows.length ? (
          <Table className="min-w-[680px]">
            <TableHeader><TableRow className="hover:bg-stone-50">{(isCourse ? ["Course", "Category", "Fee", "Status"] : ["Batch", "Course", "Dates", "Capacity", "Status"]).map((heading, index) => <TableHead key={heading} className={index === 0 ? "pl-5" : ""}>{heading}</TableHead>)}<TableHead className="pr-5 text-right">Actions</TableHead></TableRow></TableHeader>
            <TableBody>
              {rows.map((item) => (
                <TableRow key={item.id} className="align-top">
                  {isCourse ? (
                    <>
                      <TableCell className="pl-5"><p className="font-semibold text-stone-900">{item.name}</p><p className="mt-0.5 text-xs text-stone-500">{item.code}{item.duration ? ` · ${item.duration}` : ""}</p></TableCell>
                      <TableCell className="text-stone-600">{item.category || "—"}</TableCell>
                      <TableCell className="font-medium">{rupees(item.standardFeePaise)}{item.stayFeePaise != null && <span className="block text-xs font-normal text-stone-500">{rupees(item.stayFeePaise)} with stay</span>}</TableCell>
                      <TableCell><Badge variant={item.isActive ? "success" : "default"}>{item.isActive ? "Active" : "Inactive"}</Badge></TableCell>
                    </>
                  ) : (
                    <>
                      <TableCell className="pl-5"><p className="font-semibold text-stone-900">{item.name}</p><p className="mt-0.5 text-xs text-stone-500">{item.batchId}</p></TableCell>
                      <TableCell className="text-stone-600">{item.course.name || "Course unavailable"}</TableCell>
                      <TableCell className="whitespace-nowrap text-stone-600">{formatDate(item.startDate)} – {formatDate(item.endDate)}</TableCell>
                      <TableCell><span className="font-semibold">{item.enrolled}/{item.capacity}</span><span className="block text-xs text-stone-500">{item.availableCapacity} available</span></TableCell>
                      <TableCell><Badge variant={{ upcoming: "info", ongoing: "progress", completed: "success", cancelled: "danger" }[item.status]}>{item.status}</Badge></TableCell>
                    </>
                  )}
                  <TableCell className="pr-5"><div className="flex justify-end gap-2">{!isCourse && <Button asChild variant="outline"><Link href={`/staff/batches/${item.id}`}>View</Link></Button>}{canManage && <IconButton kind="edit" onClick={() => openDialog(item)} />}{canManage && <IconButton kind="delete" className="text-red-700" disabled={busy} onClick={() => remove(item)} />}</div></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : <div className="px-6 py-14 text-center"><p className="font-medium text-stone-900">No {kind} found</p><p className="mt-2 text-sm text-stone-500">{filter === "all" ? `Create the first ${noun} to get started.` : "Try another status filter."}</p></div>}
        {controls}
      </section>

      <FormDialog open={formOpen && canManage} onOpenChange={(open) => { setFormOpen(open); if (!open) setEditing(null); }} title={`${editing ? "Edit" : "New"} ${noun}`} onSubmit={submit} busy={busy} submitLabel={editing ? "Save changes" : `Create ${noun}`} formKey={editing?.id || "new"}>
        {isCourse ? (
          <>
            {editing && <Field label="Course code"><Input value={editing.code} disabled readOnly /></Field>}
            <Field label="Course name"><Input name="name" required defaultValue={editing?.name || ""} /></Field>
            <Field label="Category"><Input name="category" defaultValue={editing?.category || ""} /></Field>
            <Field label="Duration" hint="Shown to students, e.g. One week"><Input name="duration" defaultValue={editing?.duration || ""} placeholder="One week" /></Field>
            <Field label="Duration in days" hint="Fills the batch end date automatically"><Input name="durationDays" type="number" min="1" max="365" defaultValue={editing?.durationDays || ""} placeholder="5" /></Field>
            <Field label="Fee without accommodation (₹)"><Input name="fee" type="number" min="0" step="0.01" required defaultValue={editing ? (editing.standardFeePaise / 100).toFixed(2) : ""} /></Field>
            <Field label="Fee with accommodation (₹)" hint="Leave blank if this course has no stay option"><Input name="stayFee" type="number" min="0" step="0.01" defaultValue={editing?.stayFeePaise != null ? (editing.stayFeePaise / 100).toFixed(2) : ""} /></Field>
            <Field label="Status"><Select name="isActive" defaultValue={String(editing?.isActive ?? true)}><option value="true">Active</option><option value="false">Inactive</option></Select></Field>
            <Field label="Description" className="sm:col-span-2"><Textarea name="description" rows={3} defaultValue={editing?.description || ""} /></Field>
          </>
        ) : (
          <>
            {editing && <Field label="Batch ID"><Input value={editing.batchId} disabled readOnly /></Field>}
            <Field label="Course" className={editing ? "" : "sm:col-span-2"}><Select name="course" required value={draft.course} onChange={(event) => pickCourse(event.target.value)}><option value="">Select course</option>{courses.filter((course) => course.isActive || course.id === editing?.course?.id).map((course) => <option key={course.id} value={course.id}>{course.name}</option>)}</Select></Field>
            <Field label="Start date"><Input name="startDate" type="date" required value={draft.startDate} onChange={(event) => pickStart(event.target.value)} /></Field>
            <Field label="End date" hint={courseById(draft.course)?.durationDays ? `Set automatically: ${courseById(draft.course).durationDays}-day course` : "Pick the last day of the batch"}><Input name="endDate" type="date" required min={draft.startDate} value={draft.endDate} onChange={(event) => setDraft((current) => ({ ...current, endDate: event.target.value }))} /></Field>
            <Field label="Capacity" hint={editing ? "" : "Copied from the last batch of this course"}><Input name="capacity" type="number" min="1" max="10000" required value={draft.capacity} onChange={(event) => setDraft((current) => ({ ...current, capacity: event.target.value }))} /></Field>
            {editing && <Field label="Status"><Select name="status" defaultValue={editing.status}>{batchStatuses.map((status) => <option key={status} value={status}>{cap(status)}</option>)}</Select></Field>}
            <details className="sm:col-span-2 rounded-lg border border-stone-200 px-4 py-3">
              <summary className="cursor-pointer text-sm font-medium text-stone-700">More details (optional)</summary>
              <div className="mt-4 grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2">
                <Field label="Session timing"><Input value={draft.sessionTiming} onChange={(event) => setDraft((current) => ({ ...current, sessionTiming: event.target.value }))} placeholder="9:00 AM – 4:00 PM" /></Field>
                <Field label="Trainer / chef"><Input value={draft.trainerName} onChange={(event) => setDraft((current) => ({ ...current, trainerName: event.target.value }))} /></Field>
                <Field label="Location"><Input value={draft.location} onChange={(event) => setDraft((current) => ({ ...current, location: event.target.value }))} /></Field>
                <Field label="Notes" className="sm:col-span-2"><Textarea name="notes" rows={2} defaultValue={editing?.notes || ""} /></Field>
              </div>
            </details>
          </>
        )}
      </FormDialog>
    </div>
  );
}
