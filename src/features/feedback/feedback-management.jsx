"use client";

import { TableSkeleton } from "@/components/ui/skeleton";
import { ExportButton, FilterFields, courseOptions, passesFilters, useListFilters } from "@/components/ui/list-filters";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api-client";
import { useAutoRefresh } from "@/lib/use-auto-refresh";
import { Notify, useToast } from "@/components/ui/toast";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/input";
import { usePaged } from "@/components/ui/pagination";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { copyText } from "@/utils/clipboard";
import { RowMenu } from "@/components/ui/row-menu";
import { IconButton } from "@/components/ui/icon-button";
import { formatAnswer } from "@/utils/print-answers";
import { batchTitle, titleCase } from "@/utils/format";

const statusVariant = { confirmed: "info", ongoing: "progress", completed: "success", cancelled: "danger" };

export function FeedbackManagement({ title = "Feedback", canManage, canComplete }) {
  const { confirm } = useToast();
  const [items, setItems] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [batchFilter, setBatchFilter] = useState("");
  const filters = useListFilters();
  const [link, setLink] = useState("");
  const [linkStudent, setLinkStudent] = useState(null);
  const [bulk, setBulk] = useState(null);
  const [response, setResponse] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  async function refresh() { setItems((await apiRequest("/v1/admissions")).items); }
  useEffect(() => {
    let active = true;
    apiRequest("/v1/admissions").then((data) => { if (active) setItems(data.items); }).catch((failure) => { if (active) setError(failure.message); }).finally(() => { if (active) setLoaded(true); });
    return () => { active = false; };
  }, []);

  useAutoRefresh(refresh);
  const batchOptions = [...new Map(items.map((item) => [item.batch.id, item.batch.name])).entries()];
  const filtered = items.filter((item) => (!batchFilter || item.batch.id === batchFilter) && passesFilters(filters, { courseIds: item.course.id, date: item.admissionDate }));
  const { rows, controls } = usePaged(filtered, 15, `${batchFilter}|${filters.key}`);
  const toComplete = filtered.filter((item) => ["confirmed", "ongoing"].includes(item.status));
  const needsLink = filtered.filter((item) => item.status === "completed" && item.feedbackStatus !== "submitted");
  const whatsapp = (item, url) => { const digits = String(item.student.primaryPhone || "").replace(/\D/g, ""); const phone = digits.length === 10 ? `91${digits}` : digits; return `https://wa.me/${phone}?text=${encodeURIComponent(`Hello ${item.student.fullName}, thank you for attending ${item.course.name}. Please share your feedback: ${url}`)}`; };

  async function setCompleted(list) {
    setBusy(true); setError(""); setNotice("");
    let done = 0;
    try {
      for (const item of list) { await apiRequest(`/v1/admissions/${item.id}`, { method: "PATCH", body: JSON.stringify({ status: "completed" }) }); done += 1; }
      await refresh(); setNotice(`${done} admission${done === 1 ? "" : "s"} marked completed.`);
    } catch (failure) { setError(failure.message); if (done) await refresh(); } finally { setBusy(false); }
  }
  async function completeOne(item) {
    if (!(await confirm({ title: "Mark course completed?", message: `${item.student.fullName} finished ${item.course.name}. Feedback links become available for them.`, confirmLabel: "Mark completed" }))) return;
    await setCompleted([item]);
  }
  async function completeBatch() {
    if (!(await confirm({ title: "Mark batch completed?", message: `Mark all ${toComplete.length} active admissions in this batch as completed?`, confirmLabel: "Mark completed" }))) return;
    await setCompleted(toComplete);
  }
  async function generate(item) {
    setBusy(true); setError(""); setLink("");
    try { const result = await apiRequest(`/v1/feedback-links/${item.id}/link`, { method: "POST" }); setLinkStudent(item); setLink(`${window.location.origin}/feedback/${result.token}`); setNotice("Copy this private link now. It expires in 7 days and will not be shown again."); } catch (failure) { setError(failure.message); } finally { setBusy(false); }
  }
  async function bulkLinks() {
    if (!(await confirm({ title: "Create feedback links?", message: `Create a private feedback link for each of ${needsLink.length} student(s)?`, confirmLabel: "Create links" }))) return;
    setBusy(true); setError(""); setNotice(""); setBulk({ rows: [], running: true });
    const created = [];
    for (const item of needsLink) {
      try { const result = await apiRequest(`/v1/feedback-links/${item.id}/link`, { method: "POST" }); created.push({ item, url: `${window.location.origin}/feedback/${result.token}` }); } catch (failure) { created.push({ item, error: failure.message }); }
      setBulk({ rows: [...created], running: true });
    }
    setBulk({ rows: created, running: false }); setBusy(false);
  }
  async function copyAll() { const text = bulk.rows.filter((row) => row.url).map((row) => `${row.item.student.fullName}: ${row.url}`).join("\n"); setNotice(""); setNotice((await copyText(text)) ? "All links copied." : "Could not copy automatically."); }
  async function view(item) { setError(""); try { setResponse(await apiRequest(`/v1/feedback-links/${item.id}/response`)); } catch (failure) { setError(failure.message); } }
  async function revoke(item) {
    setBusy(true); setError("");
    try { await apiRequest(`/v1/feedback-links/${item.id}/revoke`, { method: "POST" }); setLink(""); setNotice("Feedback link revoked."); } catch (failure) { setError(failure.message); } finally { setBusy(false); }
  }

  return (
    <div>
      <Notify error={error} /><Notify notice={notice} />
      <PageHeader title={title} />

      <section className="flex h-[calc(100dvh-14.5rem)] min-h-96 flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 p-4">
          <Select value={batchFilter} onChange={(event) => setBatchFilter(event.target.value)} aria-label="Filter by batch" className="h-10 w-72 max-w-full"><option value="">All batches</option>{batchOptions.map(([id, name]) => <option key={id} value={id}>{name}</option>)}</Select>
          <FilterFields filters={filters} courses={courseOptions(items, (item) => item.course)} label="Admitted" onClear={() => setBatchFilter("")} />
          <ExportButton filename="feedback" rows={filtered} columns={[["Admission ID", (r) => r.enrollmentId], ["Student", (r) => r.student.fullName], ["Phone", (r) => r.student.primaryPhone], ["Course", (r) => r.course.name], ["Course status", (r) => r.status], ["Feedback", (r) => r.feedbackStatus]]} />
          {batchFilter && (
            <div className="flex flex-wrap gap-2">
              {canComplete && <Button type="button" variant="outline" disabled={busy || !toComplete.length} onClick={completeBatch}>Mark batch completed ({toComplete.length})</Button>}
              {canManage && <Button type="button" disabled={busy || !needsLink.length} onClick={bulkLinks}>Create feedback links ({needsLink.length})</Button>}
            </div>
          )}
        </div>
        {!loaded ? <TableSkeleton columns={5} /> : rows.length ? (
          <Table className="min-w-[820px]">
            <TableHeader><TableRow className="hover:bg-stone-50"><TableHead className="pl-5">Student</TableHead><TableHead>Course</TableHead><TableHead>Course status</TableHead><TableHead>Feedback</TableHead><TableHead className="pr-5 text-right">Actions</TableHead></TableRow></TableHeader>
            <TableBody>
              {rows.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="pl-5"><p className="font-semibold text-stone-900">{item.student.fullName}</p><p className="text-xs text-stone-500">{item.enrollmentId}</p></TableCell>
                  <TableCell><p>{titleCase(item.course.name)}</p>{batchTitle(item.batch.name) !== item.course.name && <p className="text-xs text-stone-500">{titleCase(batchTitle(item.batch.name))}</p>}</TableCell>
                  <TableCell><Badge variant={statusVariant[item.status]}>{item.status}</Badge></TableCell>
                  <TableCell><Badge variant={item.feedbackStatus === "submitted" ? "success" : item.feedbackStatus === "in_progress" ? "info" : "warning"}>{item.feedbackStatus.replaceAll("_", " ")}</Badge></TableCell>
                  <TableCell className="pr-5">
                    <div className="flex justify-end gap-2">
                      {item.feedbackStatus === "submitted" && <IconButton kind="view" label="View answers" onClick={() => view(item)} />}
                      {canManage && item.status === "completed" && item.feedbackStatus !== "submitted" && <button type="button" title={`Share feedback link with ${item.student.fullName} on WhatsApp`} aria-label={`Share feedback link with ${item.student.fullName} on WhatsApp`} disabled={busy} onClick={() => generate(item)} className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-green-300 bg-white text-green-700 hover:bg-green-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 disabled:opacity-50"><WhatsAppIcon /></button>}
                      <RowMenu items={[
                        { label: "Mark completed", onClick: () => completeOne(item), hidden: !canComplete || !["confirmed", "ongoing"].includes(item.status), disabled: busy },
                        { label: "Create link", onClick: () => generate(item), hidden: !canManage || item.status !== "completed" || item.feedbackStatus === "submitted", disabled: busy },
                        { label: "Revoke link", onClick: () => revoke(item), hidden: !canManage || item.status !== "completed" || item.feedbackStatus === "submitted", disabled: busy },
                      ]} />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : <p className="px-6 py-14 text-center text-sm text-stone-500">No admissions found.</p>}
        {controls}
      </section>

      <Dialog open={!!link} onOpenChange={(open) => { if (!open) setLink(""); }}>
        <DialogContent className="max-w-xl">
          <DialogHeader><DialogTitle>Private feedback link</DialogTitle><DialogDescription>Shown once. Copy it now and send it to the student.</DialogDescription></DialogHeader>
          <DialogBody><p className="break-all rounded-lg bg-stone-50 p-3 font-mono text-sm text-stone-900">{link}</p></DialogBody>
          <DialogFooter><Button type="button" variant="outline" className="h-11 px-5" onClick={() => setLink("")}>Close</Button>{linkStudent && <Button asChild className="h-11 px-5"><a href={whatsapp(linkStudent, link)} target="_blank" rel="noreferrer"><WhatsAppIcon size={16} /> WhatsApp</a></Button>}<Button type="button" className="h-11 px-6" onClick={async () => { setNotice(""); setNotice((await copyText(link)) ? "Link copied." : "Could not copy automatically. Select the link and copy it by hand."); }}>Copy link</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!bulk} onOpenChange={(open) => { if (!open && !bulk?.running) setBulk(null); }}>
        <DialogContent className="max-w-3xl">
          <DialogHeader><DialogTitle>Feedback links</DialogTitle><DialogDescription>{bulk?.running ? "Creating links…" : "Links are shown once. Copy them or send each on WhatsApp now."}</DialogDescription></DialogHeader>
          <DialogBody className="p-0">
            <Table>
              <TableHeader><TableRow className="hover:bg-stone-50"><TableHead className="pl-6">Student</TableHead><TableHead>Phone</TableHead><TableHead className="pr-6 text-right">Send</TableHead></TableRow></TableHeader>
              <TableBody>{bulk?.rows.map((row) => (
                <TableRow key={row.item.id}>
                  <TableCell className="pl-6 font-medium">{row.item.student.fullName}</TableCell>
                  <TableCell>{row.item.student.primaryPhone}</TableCell>
                  <TableCell className="pr-6"><div className="flex justify-end gap-2">{row.url ? <><Button type="button" variant="outline" onClick={async () => { setNotice(""); setNotice((await copyText(row.url)) ? `Link copied for ${row.item.student.fullName}.` : "Could not copy automatically."); }}>Copy link</Button><Button asChild><a href={whatsapp(row.item, row.url)} target="_blank" rel="noreferrer">WhatsApp</a></Button></> : <span className="text-xs text-red-700">{row.error}</span>}</div></TableCell>
                </TableRow>
              ))}</TableBody>
            </Table>
          </DialogBody>
          <DialogFooter><Button type="button" variant="outline" className="h-11 px-5" disabled={bulk?.running || !bulk?.rows.some((row) => row.url)} onClick={copyAll}>Copy all</Button><Button type="button" className="h-11 px-6" disabled={bulk?.running} onClick={() => setBulk(null)}>Close</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!response} onOpenChange={(open) => { if (!open) setResponse(null); }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>Submitted feedback</DialogTitle><DialogDescription>{response?.studentName} · {response?.courseName}</DialogDescription></DialogHeader>
          <DialogBody>{response && <dl className="divide-y divide-stone-100">{response.fields.filter((field) => field.type !== "section").map((field) => <div key={field.fieldId} className="grid gap-1 py-3 sm:grid-cols-2"><dt className="text-sm text-stone-500">{field.label}</dt><dd className="text-sm font-medium text-stone-900">{formatAnswer(response.answers[field.fieldId])}</dd></div>)}</dl>}</DialogBody>
          <DialogFooter><Button type="button" className="h-11 px-6" onClick={() => setResponse(null)}>Close</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
