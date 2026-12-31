"use client";
import { TableSkeleton } from "@/components/ui/skeleton";
import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api-client";
import { FormPreview } from "@/features/forms/form-preview";
import { templateFor } from "@/constants/form-templates";
import { Plus } from "lucide-react";
import { Notify, useToast } from "@/components/ui/toast";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { usePaged } from "@/components/ui/pagination";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { newUuid } from "@/utils/uuid";
import { IconButton } from "@/components/ui/icon-button";

const fieldClass = "w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";
const primary = "rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#9a3412] disabled:opacity-50";
const secondary = "rounded-lg border border-stone-300 px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50";
const fieldTypes = [["short_text", "Short text"], ["long_text", "Long text"], ["number", "Number"], ["email", "Email"], ["phone", "Phone"], ["date", "Date"], ["dropdown", "Dropdown"], ["radio", "Radio"], ["checkbox", "Checkbox"], ["multi_select", "Multi-select"], ["rating", "Rating"], ["section", "Section heading"]];
const newField = (order) => ({ fieldId: `field_${newUuid().slice(0, 8)}`, label: "", type: "short_text", required: false, order, options: [], searchable: false });

export function FormBuilder({ title: pageTitle = "Form builder", canManage }) {
  const [allCourses, setAllCourses] = useState(true); const { confirm } = useToast();
  const [items, setItems] = useState([]); const [courses, setCourses] = useState([]); const [batches, setBatches] = useState([]); const [editing, setEditing] = useState(null); const [title, setTitle] = useState(""); const [type, setType] = useState("registration"); const [fields, setFields] = useState([]); const [courseIds, setCourseIds] = useState([]); const [batchIds, setBatchIds] = useState([]); const [busy, setBusy] = useState(false); const [error, setError] = useState(""); const [notice, setNotice] = useState("");
  async function refresh() { const data = await apiRequest("/v1/forms"); setItems(data.items); }
  const [loadedForms, setLoadedForms] = useState(false);
  useEffect(() => { let active = true; Promise.all([apiRequest("/v1/forms"), apiRequest("/v1/courses"), apiRequest("/v1/batches")]).then(([formData, courseData, batchData]) => { if (!active) return; setItems(formData.items); setCourses(courseData.items); setBatches(batchData.items); }).catch((failure) => { if (active) setError(failure.message); }).finally(() => { if (active) setLoadedForms(true); }); return () => { active = false; }; }, []);
  function open(form) { setEditing(form || { id: null }); setTitle(form?.title || ""); setType(form?.type || "registration"); setFields(form ? (form.draftFields || []).map((item) => ({ ...item, options: item.options || [] })) : templateFor("registration")); setAllCourses(form ? !!form.allCourses : true); setCourseIds(form?.courses || []); setBatchIds(form?.batches || []); setError(""); }
  function changePurpose(next) { setType(next); if (!editing?.id) setFields(templateFor(next)); }
  function changeField(index, patch) { setFields((current) => current.map((item, position) => position === index ? { ...item, ...patch } : item)); }
  async function save() { setBusy(true); setError(""); setNotice(""); try { const payload = { title, fields: fields.map((item, order) => ({ fieldId: item.fieldId, label: item.label, type: item.type, required: item.required, order, options: item.options, searchable: item.searchable })), allCourses, courses: allCourses ? [] : courseIds, batches: allCourses ? [] : batchIds }; if (!editing.id) payload.type = type; const data = await apiRequest(`/v1/forms${editing.id ? `/${editing.id}` : ""}`, { method: editing.id ? "PATCH" : "POST", body: JSON.stringify(payload) }); await refresh(); setEditing(null); setNotice(`Form ${editing.id ? "saved" : "created"}.`); return data.form; } catch (failure) { setError(failure.message); return null; } finally { setBusy(false); } }
  async function remove(form) { if (!(await confirm({ title: "Delete form?", message: `Delete "${form.title}" permanently? Forms that students have already used cannot be deleted; archive those instead.`, confirmLabel: "Delete form", danger: true }))) return; setBusy(true); setError(""); setNotice(""); try { await apiRequest(`/v1/forms/${form.id}`, { method: "DELETE" }); await refresh(); setNotice("Form deleted."); } catch (failure) { setError(failure.message); } finally { setBusy(false); } }
  async function publish(form) { if (!(await confirm({ message: `Publish a new immutable version of ${form.title}?`, confirmLabel: "Yes, continue", danger: false }))) return; setBusy(true); setError(""); setNotice(""); try { const data = await apiRequest(`/v1/forms/${form.id}/publish`, { method: "POST" }); await refresh(); setNotice(`Version ${data.version.version} published.`); } catch (failure) { setError(failure.message); } finally { setBusy(false); } }
  const toggle = (value, current, set) => set(current.includes(value) ? current.filter((item) => item !== value) : [...current, value]);
  const { rows, controls } = usePaged(items, 15);
  const checkbox = "flex items-center gap-2 text-sm text-stone-700";

  return (
    <div>
      <Notify error={error} /><Notify notice={notice} />
      <PageHeader title={pageTitle}>{canManage && <Button type="button" onClick={() => open(null)} className="h-11 gap-2 px-5"><Plus size={16} aria-hidden="true" />New form</Button>}</PageHeader>

      <section className="flex h-[calc(100dvh-14.5rem)] min-h-96 flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        {!loadedForms ? <TableSkeleton columns={5} /> : rows.length ? (
          <Table className="min-w-[680px]">
            <TableHeader><TableRow className="hover:bg-stone-50"><TableHead className="pl-5">Form</TableHead><TableHead>Purpose</TableHead><TableHead>Status</TableHead><TableHead>Fields</TableHead><TableHead className="pr-5 text-right">Actions</TableHead></TableRow></TableHeader>
            <TableBody>
              {rows.map((form) => (
                <TableRow key={form.id}>
                  <TableCell className="pl-5 font-semibold text-stone-900">{form.title}</TableCell>
                  <TableCell className="capitalize">{form.type}</TableCell>
                  <TableCell><Badge variant={form.status === "published" ? "success" : "default"}>{form.status}</Badge></TableCell>
                  <TableCell>{form.draftFields.length}</TableCell>
                  <TableCell className="pr-5"><div className="flex justify-end gap-2">{canManage && <><IconButton kind="edit" label="Edit draft" onClick={() => open(form)} /><Button type="button" disabled={busy || !form.draftFields.length || form.status === "archived"} onClick={() => publish(form)}>Publish</Button><IconButton kind="delete" className="text-red-700" disabled={busy} onClick={() => remove(form)} /></>}</div></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : <p className="px-6 py-14 text-center text-sm text-stone-500">No forms yet.</p>}
        {controls}
      </section>

      <Dialog open={!!editing && canManage} onOpenChange={(isOpen) => { if (!isOpen) setEditing(null); }}>
        <DialogContent className="max-w-6xl">
          <DialogHeader><DialogTitle>{editing?.id ? "Edit draft" : "New form"}</DialogTitle><DialogDescription>Published versions keep their original labels and order.</DialogDescription></DialogHeader>
          <DialogBody className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
            <div className="space-y-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Field label="Form title"><Input value={title} onChange={(event) => setTitle(event.target.value)} /></Field>
                <Field label="Purpose"><Select value={type} disabled={!!editing?.id} onChange={(event) => changePurpose(event.target.value)}><option value="registration">Registration</option><option value="feedback">Feedback</option></Select></Field>
              </div>
              <div className="rounded-lg border border-stone-200 bg-stone-50 p-4 text-sm text-stone-600">
                <p>Each student&apos;s <b>course, batch dates and fee</b> are filled in automatically from their admission, so don&apos;t add them as questions.</p>
                <label className="mt-3 flex items-center gap-2 font-medium text-stone-800"><input type="checkbox" className="accent-primary" checked={allCourses} onChange={(event) => setAllCourses(event.target.checked)} />Use this form for all courses and batches (including new ones)</label>
              </div>
              {!allCourses && (
                <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                  <fieldset><legend className="text-sm font-medium text-stone-700">Courses</legend><div className="mt-2 max-h-32 space-y-2 overflow-y-auto rounded-lg border border-stone-200 p-3">{courses.map((course) => <label key={course.id} className={checkbox}><input type="checkbox" className="accent-primary" checked={courseIds.includes(course.id)} onChange={() => toggle(course.id, courseIds, setCourseIds)} />{course.name}</label>)}</div></fieldset>
                  <fieldset><legend className="text-sm font-medium text-stone-700">Batches</legend><div className="mt-2 max-h-32 space-y-2 overflow-y-auto rounded-lg border border-stone-200 p-3">{batches.map((batch) => <label key={batch.id} className={checkbox}><input type="checkbox" className="accent-primary" checked={batchIds.includes(batch.id)} onChange={() => toggle(batch.id, batchIds, setBatchIds)} />{batch.name}</label>)}</div></fieldset>
                </div>
              )}
              <div>
                <div className="flex items-center justify-between border-b border-stone-100 pb-3"><h3 className="text-base font-semibold text-stone-900">Fields</h3><Button type="button" variant="outline" onClick={() => setFields((current) => [...current, newField(current.length)])}>+ Add field</Button></div>
                <div className="space-y-3 py-4">
                  {fields.map((item, index) => (
                    <div key={item.fieldId} className="rounded-xl border border-stone-200 bg-stone-50 p-4">
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_170px_auto]">
                        <Field label="Label"><Input value={item.label} onChange={(event) => changeField(index, { label: event.target.value })} /></Field>
                        <Field label="Type"><Select value={item.type} onChange={(event) => changeField(index, { type: event.target.value })}>{fieldTypes.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</Select></Field>
                        <Button type="button" variant="outline" className="h-11 self-end" onClick={() => setFields((current) => current.filter((_, position) => position !== index))}>Remove</Button>
                      </div>
                      {["dropdown", "radio", "multi_select"].includes(item.type) && <Field label="Options, one per line" className="mt-3"><Textarea rows={3} value={item.options.join("\n")} onChange={(event) => changeField(index, { options: event.target.value.split("\n").map((value) => value.trim()).filter(Boolean) })} /></Field>}
                      <div className="mt-3 flex flex-wrap gap-5 text-sm text-stone-700">
                        <label className="flex items-center gap-2"><input type="checkbox" className="accent-primary" checked={item.required} onChange={(event) => changeField(index, { required: event.target.checked })} />Required</label>
                        <label className="flex items-center gap-2"><input type="checkbox" className="accent-primary" checked={item.searchable} onChange={(event) => changeField(index, { searchable: event.target.checked })} />Searchable</label>
                      </div>
                    </div>
                  ))}
                  {!fields.length && <p className="py-6 text-center text-sm text-stone-500">Add a field to begin designing the form.</p>}
                </div>
              </div>
            </div>
            <aside className="lg:sticky lg:top-0 lg:self-start"><FormPreview title={title} fields={fields} /></aside>
          </DialogBody>
          <DialogFooter><Button type="button" variant="outline" className="h-11 px-5" onClick={() => setEditing(null)}>Cancel</Button><Button type="button" className="h-11 px-6" disabled={busy || !title.trim()} onClick={save}>{busy ? "Saving…" : "Save draft"}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
