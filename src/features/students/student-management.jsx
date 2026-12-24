"use client";

import { TableSkeleton } from "@/components/ui/skeleton";
import { ExportButton, FilterFields, courseOptions, passesFilters, useListFilters } from "@/components/ui/list-filters";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { apiRequest } from "@/lib/api-client";
import { useAutoRefresh } from "@/lib/use-auto-refresh";
import { Notify, useToast } from "@/components/ui/toast";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Textarea } from "@/components/ui/input";
import { PhoneInput } from "@/components/ui/phone-input";
import { Field } from "@/components/ui/label";
import { FormDialog } from "@/components/ui/form-dialog";
import { usePaged } from "@/components/ui/pagination";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { IconButton } from "@/components/ui/icon-button";
import { RowMenu } from "@/components/ui/row-menu";

const FIELDS = [["fullName", "Full name", true], ["primaryPhone", "Primary phone", true], ["alternativePhone", "Alternative phone"], ["email", "Email"], ["address", "Address"], ["district", "District"], ["state", "State"], ["country", "Country"]];

export function StudentManagement({ title = "Students", canManage, canAdmit }) {
  const { confirm } = useToast();
  const router = useRouter();
  const [items, setItems] = useState([]);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async (q = "") => { const data = await apiRequest(`/v1/students?q=${encodeURIComponent(q)}`); setItems(data.items); }, []);
  useEffect(() => {
    let active = true;
    apiRequest("/v1/students").then((data) => { if (active) setItems(data.items); }).catch((failure) => { if (active) setError(failure.message); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  useAutoRefresh(() => load(query));
  const filters = useListFilters();
  const visible = items.filter((item) => passesFilters(filters, { date: item.createdAt }));
  const { rows, controls } = usePaged(visible, 15, filters.key);

  async function search(event) {
    event.preventDefault(); setError(""); setLoading(true);
    try { await load(query); } catch (failure) { setError(failure.message); } finally { setLoading(false); }
  }
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    const values = new FormData(event.currentTarget);
    const payload = Object.fromEntries([...FIELDS.map(([name]) => name), "notes"].map((key) => [key, String(values.get(key) || "")]));
    if (!payload.alternativePhone) delete payload.alternativePhone;
    try {
      await apiRequest(`/v1/students${editing ? `/${editing.id}` : ""}`, { method: editing ? "PATCH" : "POST", body: JSON.stringify(payload) });
      await load(query); setDialogOpen(false); setEditing(null); setNotice(`Student ${editing ? "updated" : "created"}.`);
    } catch (failure) { setError(failure.message); } finally { setBusy(false); }
  }
  const openDialog = (student) => { setEditing(student); setDialogOpen(true); };
  const phoneKey = (student) => String(student.primaryPhone || "").replace(/\D/g, "").slice(-10);
  const groups = items.reduce((map, student) => map.set(phoneKey(student), [...(map.get(phoneKey(student)) || []), student]), new Map());
  const originalOf = (student) => { const group = groups.get(phoneKey(student)) || []; return group.length > 1 ? [...group].sort((a, b) => String(a.studentId).localeCompare(String(b.studentId)))[0] : null; };
  const isDuplicate = (student) => { const keep = originalOf(student); return !!keep && keep.id !== student.id; };
  async function merge(student) {
    const keep = originalOf(student);
    if (!keep || keep.id === student.id) return;
    if (!(await confirm({ title: "Merge duplicate student?", message: `Move all admissions and payments of ${student.fullName} (${student.studentId}) to ${keep.fullName} (${keep.studentId}), then delete ${student.studentId}.`, confirmLabel: "Merge" }))) return;
    setBusy(true); setError(""); setNotice("");
    try { await apiRequest(`/v1/students/${student.id}/merge`, { method: "POST", body: JSON.stringify({ intoStudentId: keep.id }) }); await load(query); setNotice("Duplicate merged."); } catch (failure) { setError(failure.message); } finally { setBusy(false); }
  }
  async function remove(student) {
    if (!(await confirm({ title: "Delete student?", message: `Delete ${student.fullName} (${student.studentId})? This only works if the student has no admissions.`, confirmLabel: "Delete student", danger: true }))) return;
    setBusy(true); setError(""); setNotice("");
    try { await apiRequest(`/v1/students/${student.id}`, { method: "DELETE" }); await load(query); setNotice("Student deleted."); } catch (failure) { setError(failure.message); } finally { setBusy(false); }
  }

  return (
    <div>
      <Notify error={error} /><Notify notice={notice} />
      <PageHeader title={title}>{canManage && <Button type="button" onClick={() => openDialog(null)} className="h-11 gap-2 px-5"><Plus size={16} aria-hidden="true" />New student</Button>}</PageHeader>

      <section className="flex h-[calc(100dvh-14.5rem)] min-h-96 flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        <form onSubmit={search} className="flex flex-wrap items-center gap-3 border-b border-stone-100 p-4">
          <div className="relative w-full max-w-xs"><Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" /><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search name, phone or ID…" aria-label="Search students" className="h-10 pl-9" /></div>
          <Button type="submit" variant="outline" className="h-10">Search</Button>
          <FilterFields filters={filters} label="Added" onClear={() => { setQuery(""); load("").catch(() => {}); }} />
          <ExportButton filename="students" rows={visible} columns={[["Student ID", (r) => r.studentId], ["Name", (r) => r.fullName], ["Phone", (r) => r.primaryPhone], ["Email", (r) => r.email], ["City / address", (r) => r.address], ["District", (r) => r.district], ["State", (r) => r.state]]} />
        </form>
        {loading ? <TableSkeleton columns={4} /> : rows.length ? (
          <Table className="min-w-[620px]">
            <TableHeader><TableRow className="hover:bg-stone-50"><TableHead className="pl-5">Student</TableHead><TableHead>Phone</TableHead><TableHead>Email</TableHead><TableHead className="pr-5 text-right">Action</TableHead></TableRow></TableHeader>
            <TableBody>{rows.map((item) => (
              <TableRow key={item.id}>
                <TableCell className="pl-5"><p className="font-semibold text-stone-900">{item.fullName}</p><p className="text-xs text-stone-500">{item.studentId}</p></TableCell>
                <TableCell>{item.primaryPhone}{isDuplicate(item) && <Badge variant="warning" className="ml-2">duplicate</Badge>}</TableCell>
                <TableCell>{item.email || "—"}</TableCell>
                <TableCell className="pr-5"><div className="flex justify-end gap-2">{canManage && <IconButton kind="edit" onClick={() => openDialog(item)} />}<RowMenu items={[
                  { label: "Add admission", onClick: () => router.push(`/staff/admissions?student=${item.id}`), hidden: !canAdmit },
                  { label: "Merge into original", onClick: () => merge(item), hidden: !canManage || !isDuplicate(item), disabled: busy },
                  { label: "Delete", onClick: () => remove(item), hidden: !canManage, disabled: busy, danger: true },
                ]} /></div></TableCell>
              </TableRow>
            ))}</TableBody>
          </Table>
        ) : <p className="px-6 py-14 text-center text-sm text-stone-500">No matching students found.</p>}
        {controls}
      </section>

      <FormDialog open={dialogOpen && canManage} onOpenChange={setDialogOpen} title={editing ? "Edit student" : "New student"} description="One permanent profile for each student." onSubmit={submit} busy={busy} submitLabel={editing ? "Save changes" : "Create student"} formKey={editing?.id || "new"}>
        {FIELDS.map(([name, label, required]) => <Field key={name} label={label}>{name.endsWith("Phone") ? <PhoneInput name={name} required={!!required} defaultValue={editing?.[name] || ""} /> : <Input name={name} required={!!required} type={name === "email" ? "email" : "text"} defaultValue={editing?.[name] || ""} />}</Field>)}
        <Field label="Add note" className="sm:col-span-2"><Textarea name="notes" rows={3} defaultValue={editing?.notes || ""} /></Field>
      </FormDialog>
    </div>
  );
}
