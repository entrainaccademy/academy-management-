"use client";
import { TableSkeleton } from "@/components/ui/skeleton";
import { useEffect, useState } from "react";
import { WhatsAppIcon } from "@/components/ui/whatsapp-icon";
import { apiRequest } from "@/lib/api-client";
import { useAutoRefresh } from "@/lib/use-auto-refresh";
import { Notify, useToast } from "@/components/ui/toast";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { PaginationBar, usePaged } from "@/components/ui/pagination";
import { Input } from "@/components/ui/input";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatDate, titleCase } from "@/utils/format";
import { copyText } from "@/utils/clipboard";
import { RowMenu } from "@/components/ui/row-menu";
import { IconButton } from "@/components/ui/icon-button";
import { openPrintWindow, renderAnswersPrint } from "@/utils/print-answers";
import { ACADEMY_NAME } from "@/constants/branding";
import { formatAnswer } from "@/utils/print-answers";
const primary = "rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-white hover:bg-[#9a3412] disabled:opacity-50";
const secondary = "rounded-lg border border-stone-300 px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 disabled:opacity-50";
export function RegistrationManagement({ title = "Registrations", canManage, canVerify, children }) {
  const { confirm } = useToast();
  const [batches, setBatches] = useState([]);
  const [batchQuery, setBatchQuery] = useState("");
  const [selectedBatch, setSelectedBatch] = useState(null);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [studentsLoading, setStudentsLoading] = useState(false);
  const [query, setQuery] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");
  const [bulk, setBulk] = useState(null);
  const [linkStudent, setLinkStudent] = useState(null);
  const [viewingId, setViewingId] = useState(""); const [items, setItems] = useState([]); const [loaded, setLoaded] = useState(false); const [link, setLink] = useState(""); const [busy, setBusy] = useState(false); const [error, setError] = useState(""); const [notice, setNotice] = useState(""); const [response, setResponse] = useState(null); async function refresh() {
    if (!selectedBatch) return;
    const params = new URLSearchParams({ batchId: selectedBatch.id, page: String(page) });
    if (appliedQuery) params.set("q", appliedQuery);
    const [admissions, batchData] = await Promise.all([apiRequest(`/v1/admissions?${params}`), apiRequest("/v1/admissions/registration-batches")]);
    setItems(admissions.items); setTotal(admissions.total); setBatches(batchData.items);
  }
  useEffect(() => {
    let active = true;
    apiRequest("/v1/admissions/registration-batches").then((data) => { if (active) setBatches(data.items); }).catch((failure) => { if (active) setError(failure.message); }).finally(() => { if (active) setLoaded(true); });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    if (!selectedBatch) return;
    let active = true;
    const params = new URLSearchParams({ batchId: selectedBatch.id, page: String(page) });
    if (appliedQuery) params.set("q", appliedQuery);
    apiRequest(`/v1/admissions?${params}`).then((data) => { if (active) { setItems(data.items); setTotal(data.total); } }).catch((failure) => { if (active) setError(failure.message); }).finally(() => { if (active) setStudentsLoading(false); });
    return () => { active = false; };
  }, [selectedBatch, page, appliedQuery]);
  async function view(item) { setError(""); try { setResponse(await apiRequest(`/v1/registration-links/${item.id}/response`)); setViewingId(item.id); } catch (failure) { setError(failure.message); } } async function generate(item) { setBusy(true); setError(""); setNotice(""); setLink(""); try { const result = await apiRequest(`/v1/registration-links/${item.id}/link`, { method: "POST" }); setLinkStudent(item); setLink(`${window.location.origin}/register/${result.token}`); setNotice(`Link for ${item.student.fullName} expires in 7 days. Copy it now; it will not be shown again.`); } catch (failure) { setError(/Publish a registration form/i.test(failure.message) ? "No published registration form covers this student's course or batch yet. Open Form builder, create a Registration form, assign it to this course, and click Publish. Then try Create link again." : failure.message); } finally { setBusy(false); } } async function revoke(item) { if (!(await confirm({ message: `Revoke registration links for ${item.student.fullName}?`, confirmLabel: "Yes, continue", danger: true }))) return; setBusy(true); setError(""); try { await apiRequest(`/v1/registration-links/${item.id}/revoke`, { method: "POST" }); setLink(""); setNotice("Links revoked."); } catch (failure) { setError(failure.message); } finally { setBusy(false); } } async function review(item, status) { setBusy(true); setError(""); try { await apiRequest(`/v1/registration-links/${item.id}/review`, { method: "PATCH", body: JSON.stringify({ status }) }); await refresh(); setNotice("Registration status updated."); } catch (failure) { setError(failure.message); } finally { setBusy(false); } } useEffect(() => {
    if (!response || !viewingId) return;
    const timer = setInterval(() => { apiRequest(`/v1/registration-links/${viewingId}/response`).then((fresh) => setResponse((current) => (current && fresh.revision !== current.revision ? fresh : current))).catch(() => {}); }, 4000);
    return () => clearInterval(timer);
  }, [response, viewingId]);
  useAutoRefresh(refresh);
  function printAnswers() {
    const win = openPrintWindow();
    if (!win) { setError("Allow pop-ups for this site to print."); return; }
    renderAnswersPrint(win, { academyName: ACADEMY_NAME, heading: "Student registration", subtitle: `${response.studentName} · ${response.enrollmentId} · ${response.courseName}`, fields: response.fields, answers: response.answers });
  }
  const rows = items;
  const visibleBatches = batches.filter((batch) => `${batch.name} ${batch.courseName}`.toLowerCase().includes(batchQuery.trim().toLowerCase()));
  const { rows: batchRows, controls: batchControls } = usePaged(visibleBatches, 12, batchQuery);
  const pending = items.filter((item) => item.status !== "cancelled" && !["submitted", "under_review", "verified"].includes(item.registrationStatus));
  const selectBatch = (batch) => { setSelectedBatch(batch); setItems([]); setTotal(0); setPage(1); setQuery(""); setAppliedQuery(""); setStudentsLoading(true); };
  const whatsapp = (item, url) => { const digits = String(item.student.primaryPhone || "").replace(/\D/g, ""); const phone = digits.length === 10 ? `91${digits}` : digits; return `https://wa.me/${phone}?text=${encodeURIComponent(`Hello ${item.student.fullName}, please complete your registration for ${item.course.name}: ${url}`)}`; };
  async function bulkLinks() {
    if (!(await confirm({ title: "Create links for this batch?", message: `Create a private registration link for each of ${pending.length} student(s) who haven't submitted yet?`, confirmLabel: "Create links" }))) return;
    setBusy(true); setError(""); setNotice(""); setBulk({ rows: [], running: true });
    const created = [];
    for (const item of pending) {
      try { const result = await apiRequest(`/v1/registration-links/${item.id}/link`, { method: "POST" }); created.push({ item, url: `${window.location.origin}/register/${result.token}` }); } catch (failure) { created.push({ item, error: failure.message }); }
      setBulk({ rows: [...created], running: true });
    }
    setBulk({ rows: created, running: false }); setBusy(false);
  }
  async function copyAll() { const text = bulk.rows.filter((row) => row.url).map((row) => `${row.item.student.fullName}: ${row.url}`).join("\n"); setNotice(""); setNotice((await copyText(text)) ? "All links copied." : "Could not copy automatically."); }
  return (
    <div>
      <Notify error={error} /><Notify notice={notice} />
      <PageHeader title={title} />
      {children}
      {!selectedBatch ? (
        <section className="flex h-[calc(100dvh-12rem)] min-h-96 flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-orange-200 bg-orange-50 px-5 py-4"><div><h2 className="text-lg font-bold text-orange-950">Batches</h2><p className="text-xs text-orange-900/70">Choose a batch to view its students and registration progress.</p></div><Input value={batchQuery} onChange={(event) => setBatchQuery(event.target.value)} placeholder="Search batch or course" aria-label="Search batches" className="h-10 w-full max-w-xs bg-white" /></div>
          {!loaded ? <TableSkeleton columns={5} /> : batchRows.length ? <Table showScrollbar className="min-w-[700px]"><TableHeader className="[&_th]:!border-orange-200 [&_th]:!bg-orange-50 [&_th]:!font-bold [&_th]:!text-orange-950"><TableRow className="hover:bg-orange-50"><TableHead className="pl-5">Batch</TableHead><TableHead>Course</TableHead><TableHead>Start date</TableHead><TableHead>Students</TableHead><TableHead>Awaiting registration</TableHead><TableHead className="pr-5 text-right">Action</TableHead></TableRow></TableHeader><TableBody>{batchRows.map((batch) => <TableRow key={batch.id} role="button" tabIndex={0} aria-label={`View students in ${batch.name}`} onClick={() => selectBatch(batch)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); selectBatch(batch); } }} className="cursor-pointer border-b-2 !border-stone-200 even:bg-stone-50/60 hover:!bg-orange-50 focus-visible:bg-orange-50 focus-visible:outline-2 focus-visible:outline-primary"><TableCell className="pl-5 font-semibold text-stone-900">{batch.name}</TableCell><TableCell>{titleCase(batch.courseName)}</TableCell><TableCell>{formatDate(batch.startDate)}</TableCell><TableCell>{batch.total}</TableCell><TableCell><Badge variant={batch.pending ? "warning" : "success"}>{batch.pending ? `${batch.pending} pending` : "All done"}</Badge></TableCell><TableCell className="pr-5 text-right font-semibold text-primary">View students →</TableCell></TableRow>)}</TableBody></Table> : <p className="px-5 py-12 text-center text-sm text-stone-500">{batchQuery ? "No batches match your search." : "No admitted batches yet."}</p>}
          {batchControls}
        </section>
      ) : <section className="flex h-[calc(100dvh-12rem)] min-h-96 flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center gap-3 border-b border-orange-200 bg-orange-50 p-4">
          <Button type="button" variant="outline" onClick={() => setSelectedBatch(null)}>← Batches</Button>
          <div className="mr-auto border-l-4 border-primary pl-3"><h2 className="text-lg font-bold text-orange-950">{selectedBatch.name}</h2><p className="text-sm font-medium text-orange-900/75">{titleCase(selectedBatch.courseName)} · {selectedBatch.total} students</p></div>
          <form onSubmit={(event) => { event.preventDefault(); setStudentsLoading(true); setPage(1); setAppliedQuery(query.trim()); }} className="flex gap-2"><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search student or ID" aria-label="Search students in batch" className="h-10 w-48" /><Button type="submit" variant="outline">Search</Button></form>
          {canManage && <Button type="button" disabled={busy || !pending.length} onClick={bulkLinks}>Create links for this page ({pending.length})</Button>}
        </div>
        {studentsLoading ? <TableSkeleton columns={4} /> : rows.length ? (
          <Table showScrollbar className="min-w-[760px]">
            <TableHeader className="[&_th]:!border-orange-200 [&_th]:!bg-orange-50 [&_th]:!font-bold [&_th]:!text-orange-950"><TableRow className="hover:bg-orange-50"><TableHead className="pl-5">Student</TableHead><TableHead>Course</TableHead><TableHead>Registration</TableHead><TableHead className="pr-5 text-right">Actions</TableHead></TableRow></TableHeader>
            <TableBody>
              {rows.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="pl-5"><p className="font-semibold text-stone-900">{item.student.fullName}</p><p className="text-xs text-stone-500">{item.enrollmentId}</p></TableCell>
                  <TableCell>{titleCase(item.course.name)}</TableCell>
                  <TableCell><Badge variant={item.registrationStatus === "verified" ? "success" : item.registrationStatus === "correction_required" ? "danger" : item.registrationStatus === "pending" ? "warning" : "info"}>{item.registrationStatus.replaceAll("_", " ")}</Badge></TableCell>
                  <TableCell className="pr-5"><div className="flex justify-end gap-2">
                    <IconButton kind="view" label="View answers" disabled={busy} onClick={() => view(item)} />
                    {canManage && item.status !== "cancelled" && !["submitted", "under_review", "verified"].includes(item.registrationStatus) && <button type="button" title={`Share registration link with ${item.student.fullName} on WhatsApp`} aria-label={`Share registration link with ${item.student.fullName} on WhatsApp`} disabled={busy} onClick={() => generate(item)} className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-green-300 bg-white text-green-700 hover:bg-green-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-green-600 disabled:opacity-50"><WhatsAppIcon /></button>}
                    <RowMenu items={[
                      { label: "Create link", onClick: () => generate(item), hidden: !canManage || item.status === "cancelled", disabled: busy },
                      { label: "Revoke link", onClick: () => revoke(item), hidden: !canManage || item.status === "cancelled", disabled: busy },
                      { label: "Review", onClick: () => review(item, "under_review"), hidden: !canVerify || item.registrationStatus !== "submitted", disabled: busy },
                      { label: "Verify", onClick: () => review(item, "verified"), hidden: !canVerify || !["submitted", "under_review"].includes(item.registrationStatus), disabled: busy },
                      { label: "Request correction", onClick: () => review(item, "correction_required"), hidden: !canVerify || !["submitted", "under_review"].includes(item.registrationStatus), disabled: busy },
                    ]} />
                  </div></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : <p className="px-6 py-14 text-center text-sm text-stone-500">No admissions to register yet.</p>}
        <PaginationBar from={total ? (page - 1) * 15 + 1 : 0} to={Math.min(total, page * 15)} total={total} page={page} pages={Math.max(1, Math.ceil(total / 15))} onPage={(next) => { setStudentsLoading(true); setPage(next); }} />
      </section>}

      <Dialog open={!!bulk} onOpenChange={(open) => { if (!open && !bulk?.running) setBulk(null); }}>
        <DialogContent className="max-w-3xl">
          <DialogHeader><DialogTitle>Registration links</DialogTitle><DialogDescription>{bulk?.running ? "Creating links…" : "Links are shown once. Copy them or send each on WhatsApp now."}</DialogDescription></DialogHeader>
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

      <Dialog open={!!link} onOpenChange={(open) => { if (!open) setLink(""); }}>
        <DialogContent className="max-w-xl">
          <DialogHeader><DialogTitle>Private registration link</DialogTitle><DialogDescription>Shown once. Copy it now and send it to the student.</DialogDescription></DialogHeader>
          <DialogBody><p className="break-all rounded-lg bg-stone-50 p-3 font-mono text-sm text-stone-900">{link}</p></DialogBody>
          <DialogFooter><Button type="button" variant="outline" className="h-11 px-5" onClick={() => setLink("")}>Close</Button>{linkStudent && <Button asChild className="h-11 px-5"><a href={whatsapp(linkStudent, link)} target="_blank" rel="noreferrer"><WhatsAppIcon size={16} /> WhatsApp</a></Button>}<Button type="button" className="h-11 px-6" onClick={async () => { setNotice(""); setNotice((await copyText(link)) ? "Link copied." : "Could not copy automatically. Select the link and copy it by hand."); }}>Copy link</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!response} onOpenChange={(open) => { if (!open) { setResponse(null); setViewingId(""); } }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>Registration answers</DialogTitle><DialogDescription>{response?.studentName} · {response?.enrollmentId} · revision {response?.revision} · refreshes automatically</DialogDescription></DialogHeader>
          <DialogBody>{response && <dl className="divide-y divide-stone-100">{response.fields.filter((field) => field.type !== "section").map((field) => <div key={field.fieldId} className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-2"><dt className="text-sm text-stone-500">{field.label}</dt><dd className="text-sm font-medium text-stone-900">{formatAnswer(response.answers[field.fieldId])}</dd></div>)}</dl>}</DialogBody>
          <DialogFooter><Button type="button" variant="outline" className="h-11 px-5" onClick={printAnswers}>Print / Save as PDF</Button><Button type="button" className="h-11 px-6" onClick={() => setResponse(null)}>Close</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
