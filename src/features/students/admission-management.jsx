"use client";

import { TableSkeleton } from "@/components/ui/skeleton";
import { ExportButton, FilterFields, courseOptions, passesFilters, useListFilters } from "@/components/ui/list-filters";
import { PhoneInput } from "@/components/ui/phone-input";
import { useEffect, useMemo, useState } from "react";
import { Clock, Plus, Search } from "lucide-react";
import { apiRequest } from "@/lib/api-client";
import { useAutoRefresh } from "@/lib/use-auto-refresh";
import { formatDate, batchTitle, titleCase } from "@/utils/format";
import { newUuid } from "@/utils/uuid";
import { openAgreementWindow, renderAgreement } from "@/utils/agreement";
import { ACADEMY_NAME } from "@/constants/branding";
import { Notify, useToast } from "@/components/ui/toast";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Select, Textarea } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { usePaged } from "@/components/ui/pagination";
import { FormDialog } from "@/components/ui/form-dialog";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { IconButton } from "@/components/ui/icon-button";
import { RowMenu } from "@/components/ui/row-menu";

const rupees = (paise) => `₹${(paise / 100).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const statusVariant = { confirmed: "info", ongoing: "progress", postponed: "warning", completed: "success", cancelled: "danger" };
function toPaise(value) { if (!/^\d+(?:\.\d{1,2})?$/.test(String(value))) throw new Error("Enter a valid rupee amount with at most two decimal places."); return Math.round(Number(value) * 100); }
function todayLocal() { return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date()); }
function toLocalDateInput(isoString) { return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(isoString)); }
/** Converts a discount percentage (of the given fee) into the paise amount the API stores. */
function discountPaiseFromPercent(feeRupees, percent) {
  if (!/^\d+(?:\.\d{1,2})?$/.test(String(percent))) throw new Error("Enter a discount percentage with at most two decimal places.");
  const pct = Number(percent);
  if (pct > 100) throw new Error("Discount percentage cannot exceed 100.");
  return Math.round((toPaise(feeRupees) * pct) / 100);
}

export function AdmissionManagement({ title = "Admissions", canManage, enquiryId = "", studentId = "" }) {
  const { confirm } = useToast();
  const [items, setItems] = useState([]);
  const [courses, setCourses] = useState([]);
  const [batches, setBatches] = useState([]);
  const [staff, setStaff] = useState([]);
  const [salesperson, setSalesperson] = useState("");
  const [editSalesperson, setEditSalesperson] = useState("");
  const [students, setStudents] = useState([]);
  const [studentQuery, setStudentQuery] = useState("");
  const [studentMode, setStudentMode] = useState("existing");
  const [selectedCourse, setSelectedCourse] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [requestKey, setRequestKey] = useState(() => newUuid());
  const [enquiry, setEnquiry] = useState(null);
  const [profile, setProfile] = useState(null);
  const [search, setSearch] = useState("");
  const [stay, setStay] = useState("no");
  const [prefillStudent, setPrefillStudent] = useState("");
  const [selectedStudentId, setSelectedStudentId] = useState("");
  const [editingAdmission, setEditingAdmission] = useState(null);
  const [editCourse, setEditCourse] = useState("");
  const [editStay, setEditStay] = useState("no");
  const [editFee, setEditFee] = useState("");
  const [editDiscount, setEditDiscount] = useState("0");
  const [editBatch, setEditBatch] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editAdvancePayment, setEditAdvancePayment] = useState(null);
  const [editAdvanceAmount, setEditAdvanceAmount] = useState("");
  const [editAdvanceMethod, setEditAdvanceMethod] = useState("cash");
  const [editStudent, setEditStudent] = useState(null);
  const [editLoadKey, setEditLoadKey] = useState(0);
  const [feeOverride, setFeeOverride] = useState(null);
  const [discount, setDiscount] = useState("0");
  const [advancePayment, setAdvancePayment] = useState("0");
  const [splitAdvance, setSplitAdvance] = useState(false);
  const [advanceSplits, setAdvanceSplits] = useState([{ method: "cash", amount: "" }, { method: "upi", amount: "" }]);
  const [statusFilter, setStatusFilter] = useState("");
  const filters = useListFilters();
  const [viewing, setViewing] = useState(null);
  const [postponing, setPostponing] = useState(null);
  const [postponeResumeDate, setPostponeResumeDate] = useState("");

  const nextInterest = enquiry?.interests.find((entry) => !enquiry.convertedCourses.includes(entry.course.id)) || null;

  useEffect(() => { apiRequest("/v1/settings/academy").then((data) => setProfile(data.profile)).catch(() => {}); }, []);
  useEffect(() => {
    if (!enquiryId) return;
    let active = true;
    apiRequest(`/v1/enquiries/${enquiryId}`).then(async ({ enquiry: found }) => {
      if (!active) return;
      setEnquiry(found);
      const next = found.interests.find((entry) => !found.convertedCourses.includes(entry.course.id));
      if (next) setSelectedCourse(next.course.id);
      setStay(found.stay ? "yes" : "no");
      if (found.student) {
        setSelectedStudentId(found.student);
        try { const result = await apiRequest(`/v1/students?q=${encodeURIComponent(found.primaryPhone)}`); if (active) { setStudents(result.items); setStudentMode("existing"); } } catch { /* manual selection */ }
      } else setStudentMode("new");
      setDialogOpen(true);
    }).catch((failure) => { if (active) setError(failure.message); });
    return () => { active = false; };
  }, [enquiryId]);

  useEffect(() => {
    if (!studentId) return;
    let active = true;
    apiRequest(`/v1/students/${studentId}`).then(({ student }) => { if (!active || !student) return; setStudents((current) => (current.some((entry) => entry.id === student.id) ? current : [student, ...current])); setPrefillStudent(student.id); setSelectedStudentId(student.id); setStudentMode("existing"); setDialogOpen(true); }).catch((failure) => { if (active) setError(failure.message); });
    return () => { active = false; };
  }, [studentId]);

  async function refresh() { const data = await apiRequest("/v1/admissions"); setItems(data.items); }
  useAutoRefresh(refresh);
  useEffect(() => {
    let active = true;
    Promise.all([apiRequest("/v1/admissions"), apiRequest("/v1/courses?status=active"), apiRequest("/v1/batches"), apiRequest("/v1/students"), apiRequest("/v1/users/directory").catch(() => ({ items: [] }))])
      .then(([admissions, courseData, batchData, studentData, staffData]) => { if (!active) return; setItems(admissions.items); setCourses(courseData.items); setBatches(batchData.items); setStudents(studentData.items); setStaff(staffData.items); })
      .catch((failure) => { if (active) setError(failure.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const postponedCount = items.filter((item) => item.status === "postponed").length;
  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return items.filter((item) => passesFilters(filters, { courseIds: item.course.id, date: item.admissionDate }) && (!statusFilter || item.status === statusFilter) && (!needle || [item.student.fullName, item.student.studentId, item.student.primaryPhone, item.enrollmentId, item.course.name, item.batch.name].some((value) => String(value || "").toLowerCase().includes(needle))));
  }, [items, search, statusFilter, filters]);
  const { rows, controls } = usePaged(filtered, 15, `${search}|${statusFilter}|${filters.key}`);

  async function findStudent(event) {
    event.preventDefault(); setError("");
    try {
      const data = await apiRequest(`/v1/students?q=${encodeURIComponent(studentQuery)}`);
      setStudents(data.items);
      setSelectedStudentId((current) => {
        if (data.items.length === 1) return data.items[0].id;
        return data.items.some((entry) => entry.id === current) ? current : "";
      });
    } catch (failure) { setError(failure.message); }
  }

  async function submit(event) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    const values = new FormData(event.currentTarget);
    try {
      const filledSplits = advanceSplits.filter((row) => Number(row.amount) > 0).map((row) => ({ amountPaise: toPaise(row.amount), method: row.method }));
      const useSplits = toPaise(advancePayment) > 0 && splitAdvance && filledSplits.length >= 2;
      if (toPaise(advancePayment) > 0 && splitAdvance && splitTotalPaise !== toPaise(advancePayment)) throw new Error("The split amounts must add up to the advance payment.");
      const payload = {
        courseId: values.get("course"), batchId: values.get("batch"),
        admissionDate: new Date(`${values.get("admissionDate")}T12:00:00+05:30`).toISOString(),
        feeBeforeDiscountPaise: toPaise(feeValue), approvedDiscountPaise: discountPaiseFromPercent(feeValue, discount),
        advancePaymentPaise: toPaise(advancePayment),
        ...(useSplits ? { advancePaymentSplits: filledSplits } : {}),
        ...(toPaise(advancePayment) > 0 && !useSplits ? { advancePaymentMethod: splitAdvance ? filledSplits[0]?.method || "cash" : values.get("advancePaymentMethod") } : {}),
        accommodation: stay === "yes", notes: values.get("notes"), idempotencyKey: requestKey,
        ...(salesperson ? { salespersonId: salesperson } : {}),
      };
      if (studentMode === "existing") payload.existingStudentId = values.get("studentId");
      else payload.student = { fullName: values.get("fullName"), primaryPhone: values.get("primaryPhone"), alternativePhone: values.get("alternativePhone") || undefined, email: values.get("email") || "", ...(values.get("place") ? { address: String(values.get("place")) } : {}) };
      const data = await apiRequest("/v1/admissions", { method: "POST", body: JSON.stringify(payload) });
      await refresh(); setDialogOpen(false); setRequestKey(newUuid()); setAdvancePayment("0"); setDiscount("0"); setSplitAdvance(false); setAdvanceSplits([{ method: "cash", amount: "" }, { method: "upi", amount: "" }]);
      setNotice(data.repeated ? "This admission was already saved." : `Admission ${data.admission.enrollmentId} created.`);
      if (enquiry) {
        try {
          await apiRequest(`/v1/enquiries/${enquiry.id}/convert`, { method: "POST", body: JSON.stringify({ studentId: data.admission.student.id, enrollmentId: data.admission.id }) });
          setEnquiry((await apiRequest(`/v1/enquiries/${enquiry.id}`)).enquiry);
        } catch (failure) { setError(`Admission saved, but the enquiry was not updated: ${failure.message}`); }
      }
    } catch (failure) { setError(failure.message); } finally { setBusy(false); }
  }

  async function printAgreement(item) {
    const win = openAgreementWindow();
    if (!win) { setError("Allow pop-ups for this site to print the agreement."); return; }
    win.document.write("<p style=\"font-family:sans-serif;padding:24px\">Preparing agreement…</p>");
    try {
      const [extra, ledger, studentList, registration] = await Promise.all([
        apiRequest(`/v1/enquiries/agreement/${item.id}`).catch(() => ({})),
        apiRequest(`/v1/payments/ledger/${item.id}`).catch(() => null),
        apiRequest(`/v1/students?q=${encodeURIComponent(item.student.studentId)}`).catch(() => ({ items: [] })),
        apiRequest(`/v1/registration-links/${item.id}/response`).catch(() => null),
      ]);
      const student = studentList.items.find((entry) => entry.id === item.student.id);
      const course = courses.find((entry) => entry.id === item.course.id);
      const batch = batches.find((entry) => entry.id === item.batch.id);
      const answerFor = (prefix) => { const field = registration?.fields.find((entry) => entry.label.toLowerCase().startsWith(prefix)); const value = field ? registration.answers[field.fieldId] : ""; return typeof value === "string" ? value.trim() : ""; };
      renderAgreement(win, { academyName: profile?.academyName || ACADEMY_NAME, location: profile?.address || "Manieri, Kerala, India", student: item.student.fullName, idNumber: extra.idNumber || answerFor("id number"), phone: item.student.primaryPhone, place: extra.place || answerFor("city") || student?.district || student?.address || "", email: student?.email || answerFor("email"), courseName: item.course.name, duration: course?.duration || "", dailyTime: batch?.sessionTiming || "", stay: item.accommodation ?? extra.stay ?? null, finalFeePaise: ledger?.finalFeePaise ?? item.finalFeePaise, paidPaise: ledger?.netPaidPaise ?? null, balancePaise: ledger?.outstandingPaise ?? null });
    } catch (failure) { win.close(); setError(failure.message); }
  }

  async function resendEmail(item) {
    setBusy(true); setError(""); setNotice("");
    try { const data = await apiRequest(`/v1/admissions/${item.id}/resend-email`, { method: "POST" }); setNotice(`Confirmation email sent to ${data.sentTo}.`); } catch (failure) { setError(failure.message); } finally { setBusy(false); }
  }
  async function complete(item) {
    if (!(await confirm({ title: "Mark course completed?", message: `${item.student.fullName} finished ${item.course.name}. Feedback links become available for them.`, confirmLabel: "Mark completed" }))) return;
    setBusy(true); setError("");
    try { await apiRequest(`/v1/admissions/${item.id}`, { method: "PATCH", body: JSON.stringify({ status: "completed" }) }); await refresh(); setNotice("Admission marked completed."); } catch (failure) { setError(failure.message); } finally { setBusy(false); }
  }
  async function cancel(item) {
    if (!(await confirm({ title: "Cancel admission?", message: `Cancel admission ${item.enrollmentId}? The record is kept in history.`, confirmLabel: "Cancel admission", danger: true }))) return;
    setBusy(true); setError("");
    try { await apiRequest(`/v1/admissions/${item.id}`, { method: "PATCH", body: JSON.stringify({ status: "cancelled" }) }); await refresh(); setNotice("Admission cancelled."); } catch (failure) { setError(failure.message); } finally { setBusy(false); }
  }
  const openPostpone = (item) => { setPostponing(item); setPostponeResumeDate(item.resumeDate ? toLocalDateInput(item.resumeDate) : ""); };
  async function submitPostpone(event) {
    event.preventDefault(); setBusy(true); setError("");
    try {
      await apiRequest(`/v1/admissions/${postponing.id}`, { method: "PATCH", body: JSON.stringify({ status: "postponed", resumeDate: new Date(`${postponeResumeDate}T12:00:00+05:30`).toISOString() }) });
      await refresh(); setPostponing(null); setNotice("Admission postponed. Their batch seat has been freed.");
    } catch (failure) { setError(failure.message); } finally { setBusy(false); }
  }
  async function resume(item) {
    if (!(await confirm({ title: "Resume admission?", message: `Mark ${item.enrollmentId} as active again? A batch seat must still be available.`, confirmLabel: "Resume admission" }))) return;
    setBusy(true); setError("");
    try { await apiRequest(`/v1/admissions/${item.id}`, { method: "PATCH", body: JSON.stringify({ status: item.statusBeforePostpone || "confirmed" }) }); await refresh(); setNotice("Admission resumed."); } catch (failure) { setError(failure.message); } finally { setBusy(false); }
  }

  const feeFor = (courseId, stayValue) => { const course = courses.find((entry) => entry.id === courseId); if (!course) return ""; const paise = stayValue === "yes" && course.stayFeePaise != null ? course.stayFeePaise : course.standardFeePaise; return (paise / 100).toFixed(2); };
  const feeValue = feeOverride ?? feeFor(selectedCourse, stay);
  const feePaise = Math.round(Number(feeValue || 0) * 100);
  const discountPaise = Math.min(feePaise, Math.round((feePaise * Math.max(0, Number(discount || 0))) / 100));
  const finalFeePaise = Math.max(0, feePaise - discountPaise);
  const remainingPaise = Math.max(0, finalFeePaise - Math.round(Number(advancePayment || 0) * 100));
  const chooseCourse = (courseId) => { setSelectedCourse(courseId); setFeeOverride(null); };
  const chooseStay = (value) => { setStay(value); setFeeOverride(null); };
  const openNew = () => { setStudentMode("existing"); setPrefillStudent(""); setSelectedStudentId(""); setStudentQuery(""); setStay("no"); setFeeOverride(null); setDiscount("0"); setAdvancePayment("0"); setSplitAdvance(false); setAdvanceSplits([{ method: "cash", amount: "" }, { method: "upi", amount: "" }]); setSalesperson(""); setDialogOpen(true); };
  const addAnother = (item) => { setStudentMode("existing"); setPrefillStudent(item.student.id); setSelectedStudentId(item.student.id); setStudentQuery(""); setStudents((current) => (current.some((entry) => entry.id === item.student.id) ? current : [{ id: item.student.id, fullName: item.student.fullName, primaryPhone: item.student.primaryPhone, studentId: item.student.studentId }, ...current])); setSelectedCourse(""); setStay("no"); setFeeOverride(null); setDiscount("0"); setAdvancePayment("0"); setSplitAdvance(false); setAdvanceSplits([{ method: "cash", amount: "" }, { method: "upi", amount: "" }]); setSalesperson(item.salesperson?.id || ""); setDialogOpen(true); };
  const addSplitRow = () => setAdvanceSplits((current) => (current.length >= 4 ? current : [...current, { method: "other", amount: "" }]));
  const removeSplitRow = (index) => setAdvanceSplits((current) => current.filter((_, i) => i !== index));
  const updateSplitRow = (index, changes) => setAdvanceSplits((current) => current.map((row, i) => (i === index ? { ...row, ...changes } : row)));
  const splitTotalPaise = advanceSplits.reduce((sum, row) => sum + Math.round(Number(row.amount || 0) * 100), 0);
  const openEdit = async (item) => {
    setEditingAdmission(item); setEditCourse(item.course.id); setEditStay(item.accommodation ? "yes" : "no"); setEditFee((item.feeBeforeDiscountPaise / 100).toFixed(2)); setEditDiscount(item.feeBeforeDiscountPaise > 0 ? ((item.approvedDiscountPaise / item.feeBeforeDiscountPaise) * 100).toFixed(2) : "0"); setEditBatch(item.batch.id); setEditDate(toLocalDateInput(item.admissionDate)); setEditSalesperson(item.salesperson?.id || "");
    setEditAdvancePayment(null); setEditStudent(null);
    try {
      const [ledgerData, studentResult] = await Promise.all([
        apiRequest(`/v1/payments/ledger/${item.id}`),
        apiRequest(`/v1/students/${item.student.id}`).catch(() => null),
      ]);
      const advance = ledgerData.payments.find((entry) => entry.type === "payment" && entry.notes === "Advance payment at admission");
      const reversed = advance && ledgerData.payments.some((entry) => entry.correctsPayment === advance.id);
      if (advance && !reversed) { setEditAdvancePayment(advance); setEditAdvanceAmount((advance.amountPaise / 100).toFixed(2)); setEditAdvanceMethod(advance.method); }
      if (studentResult?.student) setEditStudent(studentResult.student);
    } finally { setEditLoadKey((current) => current + 1); }
  };
  const currentCourseFeeFor = (courseId, stayValue) => { const course = courses.find((entry) => entry.id === courseId); if (!course) return null; const paise = stayValue === "yes" && course.stayFeePaise != null ? course.stayFeePaise : course.standardFeePaise; return (paise / 100).toFixed(2); };
  const editableBatchesFor = (courseId, currentBatchId) => batches.filter((batch) => batch.course.id === courseId && (batch.id === currentBatchId || (["upcoming", "ongoing"].includes(batch.status) && batch.availableCapacity > 0)));
  const editFeePaise = Math.round(Number(editFee || 0) * 100);
  const editDiscountPaise = Math.min(editFeePaise, Math.round((editFeePaise * Math.min(100, Math.max(0, Number(editDiscount || 0)))) / 100));
  const editFinalFeePaise = Math.max(0, editFeePaise - editDiscountPaise);
  const editRemainingPaise = Math.max(0, editFinalFeePaise - (editingAdmission?.paidPaise || 0));
  async function saveEdit(event) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    const values = new FormData(event.currentTarget);
    try {
      await apiRequest(`/v1/admissions/${editingAdmission.id}`, { method: "PATCH", body: JSON.stringify({ courseId: editCourse, batchId: editBatch, admissionDate: new Date(`${editDate}T12:00:00+05:30`).toISOString(), accommodation: editStay === "yes", feeBeforeDiscountPaise: toPaise(editFee), approvedDiscountPaise: discountPaiseFromPercent(editFee, editDiscount), salespersonId: editSalesperson, notes: values.get("notes") }) });
      if (editStudent) await apiRequest(`/v1/students/${editStudent.id}`, { method: "PATCH", body: JSON.stringify({ fullName: values.get("fullName"), primaryPhone: values.get("primaryPhone"), alternativePhone: values.get("alternativePhone") || undefined, email: values.get("email") || "", address: values.get("place") || "" }) });
      if (editAdvancePayment) {
        const advanceChanges = {};
        const newAmountPaise = toPaise(editAdvanceAmount);
        if (newAmountPaise !== editAdvancePayment.amountPaise) advanceChanges.amountPaise = newAmountPaise;
        if (editAdvanceMethod !== editAdvancePayment.method) advanceChanges.method = editAdvanceMethod;
        if (Object.keys(advanceChanges).length) await apiRequest(`/v1/payments/${editAdvancePayment.id}`, { method: "PATCH", body: JSON.stringify({ ...advanceChanges, reason: "Updated from the admission edit form." }) });
      }
      await refresh(); setEditingAdmission(null); setNotice("Admission updated.");
    } catch (failure) { setError(failure.message); } finally { setBusy(false); }
  }
  async function remove(item) {
    if (!(await confirm({ title: "Delete admission?", message: `Delete ${item.enrollmentId} for ${item.student.fullName}? This only works if there are no payments or form answers. Otherwise cancel it instead.`, confirmLabel: "Delete admission", danger: true }))) return;
    setBusy(true); setError("");
    try { await apiRequest(`/v1/admissions/${item.id}`, { method: "DELETE" }); await refresh(); setNotice("Admission deleted."); } catch (failure) { setError(failure.message); } finally { setBusy(false); }
  }
  const availableBatches = batches.filter((batch) => batch.course.id === selectedCourse && ["upcoming", "ongoing"].includes(batch.status) && batch.availableCapacity > 0);

  return (
    <div>
      <Notify error={error} /><Notify notice={notice} />
      <PageHeader title={title}>
        {postponedCount > 0 && <Button type="button" variant="outline" className={`h-11 gap-2 px-5 border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 ${statusFilter === "postponed" ? "ring-2 ring-amber-400" : ""}`} onClick={() => setStatusFilter(statusFilter === "postponed" ? "" : "postponed")}><Clock size={16} aria-hidden="true" />Postponed ({postponedCount})</Button>}
        {canManage && <Button type="button" onClick={openNew} className="h-11 gap-2 px-5"><Plus size={16} aria-hidden="true" />New admission</Button>}
      </PageHeader>

      {enquiry && (
        <p role="status" className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Admitting from enquiry <b>{enquiry.enquiryId}</b> ({enquiry.fullName}).{nextInterest ? ` Next course: ${nextInterest.course.name}${nextInterest.batch ? ` — ${nextInterest.batch.name}` : ""}.` : " All requested courses are admitted."}
          {!dialogOpen && nextInterest && canManage && <button type="button" className="ml-3 font-semibold underline" onClick={() => { setSelectedCourse(nextInterest.course.id); setDialogOpen(true); }}>Admit next course</button>}
        </p>
      )}

      <section className="flex h-[calc(100dvh-14.5rem)] min-h-96 flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-center gap-3 border-b border-stone-100 p-4">
          <div className="relative w-full max-w-xs"><Search size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" /><Input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search name, phone, ID or course…" aria-label="Search admissions" className="h-10 pl-9" /></div>
          <Select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filter by status" className="h-10 w-40"><option value="">All statuses</option><option value="confirmed">Confirmed</option><option value="ongoing">Ongoing</option><option value="postponed">Postponed</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option></Select>
          <FilterFields filters={filters} courses={courseOptions(items, (item) => item.course)} label="Admitted" onClear={() => { setSearch(""); setStatusFilter(""); }} />
          <ExportButton filename="admissions" rows={filtered} columns={[["Admission ID", (r) => r.enrollmentId], ["Student", (r) => r.student.fullName], ["Phone", (r) => r.student.primaryPhone], ["Course", (r) => r.course.name], ["Batch", (r) => r.batch.name], ["Admitted", (r) => formatDate(r.admissionDate)], ["Fee (INR)", (r) => (r.finalFeePaise / 100).toFixed(2)], ["Stay", (r) => (r.accommodation ? "Yes" : "No")], ["Status", (r) => r.status], ["Salesperson", (r) => r.salesperson?.fullName || ""]]} />
        </div>
        {loading ? <TableSkeleton columns={7} /> : rows.length ? (
          <Table className="min-w-[900px]">
            <TableHeader><TableRow className="hover:bg-stone-50"><TableHead className="pl-5">Student</TableHead><TableHead>Phone</TableHead><TableHead>Course / batch</TableHead><TableHead>Admitted Date</TableHead><TableHead>Fee</TableHead><TableHead>Status</TableHead><TableHead className="pr-5 text-right">Actions</TableHead></TableRow></TableHeader>
            <TableBody>
              {rows.map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="pl-5"><p className="font-semibold text-stone-900">{item.student.fullName}</p><p className="text-xs text-stone-500">{item.enrollmentId}</p></TableCell><TableCell className="whitespace-nowrap">{item.student.primaryPhone ? (item.student.primaryPhone.length > 10 ? `+${item.student.primaryPhone}` : item.student.primaryPhone) : "—"}</TableCell>
                  <TableCell><p className="text-stone-800">{titleCase(item.course.name)}</p>{batchTitle(item.batch.name) !== item.course.name && <p className="text-xs text-stone-500">{titleCase(batchTitle(item.batch.name))}</p>}</TableCell>
                  <TableCell>{formatDate(item.admissionDate)}</TableCell>
                  <TableCell>{rupees(item.finalFeePaise)}<span className="block text-xs text-stone-500">Balance: {rupees(item.balancePaise ?? item.finalFeePaise)}</span>{item.accommodation && <span className="block text-xs text-stone-500">with stay</span>}</TableCell>
                  <TableCell><Badge variant={statusVariant[item.status]}>{item.status}</Badge></TableCell>
                  <TableCell className="pr-5"><div className="flex justify-end gap-2"><IconButton kind="view" onClick={() => setViewing(item)} />{canManage && item.status !== "cancelled" && <IconButton kind="edit" onClick={() => openEdit(item)} />}<RowMenu items={[
                    { label: "Agreement", onClick: () => printAgreement(item) },
                    { label: "Resend email", onClick: () => resendEmail(item), hidden: !canManage || item.status === "cancelled", disabled: busy },
                    { label: "Add course", onClick: () => addAnother(item), hidden: !canManage || item.status === "cancelled" },
                    { label: "Mark completed", onClick: () => complete(item), hidden: !canManage || !["confirmed", "ongoing"].includes(item.status), disabled: busy },
                    { label: "Postpone admission", onClick: () => openPostpone(item), hidden: !canManage || !["confirmed", "ongoing"].includes(item.status), disabled: busy },
                    { label: "Resume admission", onClick: () => resume(item), hidden: !canManage || item.status !== "postponed", disabled: busy },
                    { label: "Cancel admission", onClick: () => cancel(item), hidden: !canManage || item.status === "cancelled", disabled: busy, danger: true },
                    { label: "Delete", onClick: () => remove(item), hidden: !canManage, disabled: busy, danger: true },
                  ]} /></div></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : <p className="px-6 py-14 text-center text-sm text-stone-500">{items.length ? "No admissions match your search." : "No admissions yet."}</p>}
        {controls}
      </section>

      <FormDialog open={!!editingAdmission && canManage} onOpenChange={(open) => { if (!open) setEditingAdmission(null); }} title="Edit admission" description={editingAdmission ? `${editingAdmission.student.fullName} · ${editingAdmission.enrollmentId}` : ""} onSubmit={saveEdit} busy={busy} submitLabel="Save changes" formKey={editingAdmission ? `${editingAdmission.id}-${editLoadKey}` : "edit"}>
        <Field label="Full name"><Input name="fullName" required defaultValue={editStudent?.fullName ?? editingAdmission?.student.fullName ?? ""} /></Field>
        <Field label="Primary phone"><PhoneInput name="primaryPhone" required defaultValue={editStudent?.primaryPhone ?? editingAdmission?.student.primaryPhone ?? ""} /></Field>
        <Field label="Alternative phone"><PhoneInput name="alternativePhone" defaultValue={editStudent?.alternativePhone || ""} /></Field>
        <Field label="Email"><Input name="email" type="email" defaultValue={editStudent?.email || ""} /></Field>
        <Field label="Place (city / town)"><Input name="place" defaultValue={editStudent?.address || ""} /></Field>
        <Field label="Course"><Select value={editCourse} onChange={(event) => { setEditCourse(event.target.value); setEditBatch(""); const fee = currentCourseFeeFor(event.target.value, editStay); if (fee) setEditFee(fee); }}>{courses.map((course) => <option key={course.id} value={course.id}>{course.name}</option>)}</Select></Field>
        <Field label="Batch"><Select key={editCourse} value={editBatch} onChange={(event) => setEditBatch(event.target.value)}><option value="">Select batch</option>{editableBatchesFor(editCourse, editingAdmission?.course.id === editCourse ? editingAdmission.batch.id : "").map((batch) => <option key={batch.id} value={batch.id}>{batch.name}</option>)}</Select></Field>
        <Field label="Admission date"><Input type="date" required value={editDate} onChange={(event) => setEditDate(event.target.value)} /></Field>
        <Field label="Accommodation (stay)"><Select value={editStay} onChange={(event) => { setEditStay(event.target.value); const fee = currentCourseFeeFor(editCourse, event.target.value); if (fee) setEditFee(fee); }}><option value="no">Not needed</option><option value="yes">Needs stay</option></Select></Field>
        <Field label="Salesperson" hint="Who gets credit for this admission."><Select value={editSalesperson} onChange={(event) => setEditSalesperson(event.target.value)}><option value="">Not set</option>{staff.map((member) => <option key={member.id} value={member.id}>{member.fullName}</option>)}</Select></Field>
        <Field label="Agreed fee before discount (₹)" hint={currentCourseFeeFor(editCourse, editStay) ? `Current course fee: ₹${currentCourseFeeFor(editCourse, editStay)}` : ""}><div className="flex gap-2"><Input type="number" min="0" step="0.01" required value={editFee} onChange={(event) => setEditFee(event.target.value)} />{currentCourseFeeFor(editCourse, editStay) && <Button type="button" variant="outline" className="h-11 shrink-0 px-3" onClick={() => setEditFee(currentCourseFeeFor(editCourse, editStay))}>Use course fee</Button>}</div></Field>
        <Field label="Approved discount (%)" hint={editDiscountPaise ? `≈ ${rupees(editDiscountPaise)}` : ""}><Input type="number" min="0" max="100" step="0.01" required value={editDiscount} onChange={(event) => setEditDiscount(event.target.value)} /></Field>
        {editAdvancePayment && <Field label="Advance payment (₹)" hint="Recorded as a payment at admission. Changing it edits that payment and is logged on its history."><Input type="number" min="0.01" step="0.01" required value={editAdvanceAmount} onChange={(event) => setEditAdvanceAmount(event.target.value)} /></Field>}
        {editAdvancePayment && <Field label="Advance payment method"><Select value={editAdvanceMethod} onChange={(event) => setEditAdvanceMethod(event.target.value)}><option value="cash">Cash</option><option value="upi">UPI</option><option value="bank_transfer">Bank transfer</option><option value="card">Card</option><option value="other">Other</option></Select></Field>}
        <div className="rounded-lg bg-stone-50 p-3 text-sm sm:col-span-2"><div className="flex justify-between"><span>Discount</span><strong>{rupees(editDiscountPaise)}</strong></div><div className="mt-1 flex justify-between"><span>Final fee</span><strong>{rupees(editFinalFeePaise)}</strong></div><div className="mt-1 flex justify-between"><span>Remaining balance</span><strong>{rupees(editRemainingPaise)}</strong></div></div>
        <Field label="Add note" className="sm:col-span-2"><Textarea name="notes" rows={3} defaultValue={editingAdmission?.notes || ""} /></Field>
      </FormDialog>

      <FormDialog open={!!postponing && canManage} onOpenChange={(open) => { if (!open) setPostponing(null); }} title="Postpone admission" description={postponing ? `${postponing.student.fullName} · ${postponing.enrollmentId}` : ""} onSubmit={submitPostpone} busy={busy} submitLabel="Postpone" bodyClassName="sm:grid-cols-1">
        <p className="text-sm text-stone-600">Their batch seat is freed up until they resume. You can resume the admission any time from the row menu.</p>
        <Field label="Expected resume date"><Input type="date" required value={postponeResumeDate} onChange={(event) => setPostponeResumeDate(event.target.value)} /></Field>
      </FormDialog>

      <Dialog open={dialogOpen && canManage} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-3xl">
          <DialogHeader><DialogTitle>New admission</DialogTitle><DialogDescription>Search first to avoid creating a duplicate student profile.</DialogDescription></DialogHeader>
          <form key={`${enquiry?.id || "manual"}-${prefillStudent}-${studentMode}`} onSubmit={submit} className="flex min-h-0 flex-1 flex-col">
            <DialogBody className="grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2">
              <div className="flex gap-6 text-sm sm:col-span-2">
                <label className="flex items-center gap-2"><input type="radio" checked={studentMode === "existing"} onChange={() => setStudentMode("existing")} className="accent-primary" />Existing student</label>
                <label className="flex items-center gap-2"><input type="radio" checked={studentMode === "new"} onChange={() => setStudentMode("new")} className="accent-primary" />New student</label>
              </div>
              {studentMode === "existing" ? (
                <>
                  <Field label="Find student" className="sm:col-span-2" hint={students.length ? `${students.length} match${students.length === 1 ? "" : "es"} — pick one below.` : "Search, then pick the student below."}><div className="flex gap-2"><Input value={studentQuery} onChange={(event) => setStudentQuery(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") findStudent(event); }} placeholder="Name, phone or student ID" /><Button type="button" variant="outline" className="h-11 px-5" onClick={findStudent}>Find</Button></div></Field>
                  <Field label="Student" className="sm:col-span-2"><Select name="studentId" required value={selectedStudentId} onChange={(event) => setSelectedStudentId(event.target.value)}><option value="">Select student</option>{students.map((student) => <option key={student.id} value={student.id}>{student.fullName} · {student.primaryPhone} · {student.studentId}</option>)}</Select></Field>
                </>
              ) : (
                <>
                  <Field label="Full name"><Input name="fullName" required defaultValue={enquiry?.fullName || ""} /></Field>
                  <Field label="Primary phone"><PhoneInput name="primaryPhone" required defaultValue={enquiry?.primaryPhone || ""} /></Field>
                  <Field label="Alternative phone"><PhoneInput name="alternativePhone" /></Field>
                  <Field label="Email"><Input name="email" type="email" /></Field>
                  <Field label="Place (city / town)"><Input name="place" defaultValue={enquiry?.place || ""} /></Field>
                </>
              )}
              <Field label="Course"><Select name="course" required value={selectedCourse} onChange={(event) => chooseCourse(event.target.value)}><option value="">Select course</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.name}</option>)}</Select></Field>
              <Field label="Batch"><Select name="batch" key={selectedCourse} required defaultValue={nextInterest?.batch?.id || ""}><option value="">Select batch</option>{availableBatches.map((batch) => <option key={batch.id} value={batch.id}>{batch.name}</option>)}</Select></Field>
              <Field label="Admission date"><Input type="date" name="admissionDate" required defaultValue={todayLocal()} /></Field>
              <Field label="Accommodation (stay)"><Select value={stay} onChange={(event) => chooseStay(event.target.value)}><option value="no">Not needed</option><option value="yes">Needs stay</option></Select></Field>
              <Field label="Salesperson" hint="Who gets credit for this admission."><Select value={salesperson} onChange={(event) => setSalesperson(event.target.value)}><option value="">Not set</option>{staff.map((member) => <option key={member.id} value={member.id}>{member.fullName}</option>)}</Select></Field>
              <Field label="Agreed fee before discount (₹)" hint={selectedCourse ? "Filled from the course fee. You can change it." : ""}><Input type="number" min="0" step="0.01" name="fee" required value={feeValue} onChange={(event) => setFeeOverride(event.target.value)} /></Field>
              <Field label="Approved discount (%)" hint={discountPaise ? `≈ ${rupees(discountPaise)}` : ""}><Input type="number" min="0" max="100" step="0.01" name="discount" required value={discount} onChange={(event) => setDiscount(event.target.value)} /></Field>
              <Field label="Advance payment (₹)"><Input type="number" min="0" max={(finalFeePaise / 100).toFixed(2)} step="0.01" name="advancePayment" required value={advancePayment} onChange={(event) => setAdvancePayment(event.target.value)} /></Field>
              {Number(advancePayment) > 0 && !splitAdvance && <Field label="Advance payment method"><Select name="advancePaymentMethod" defaultValue="cash"><option value="cash">Cash</option><option value="upi">UPI</option><option value="bank_transfer">Bank transfer</option><option value="card">Card</option><option value="other">Other</option></Select></Field>}
              {Number(advancePayment) > 0 && (
                <div className="sm:col-span-2">
                  <label className="flex items-center gap-2 text-sm text-stone-700"><input type="checkbox" checked={splitAdvance} onChange={(event) => setSplitAdvance(event.target.checked)} className="accent-primary" />Paid using more than one method (e.g. part cash, part UPI)</label>
                  {splitAdvance && (
                    <div className="mt-3 space-y-2">
                      {advanceSplits.map((row, index) => (
                        <div key={index} className="flex gap-2">
                          <Select className="w-40" value={row.method} onChange={(event) => updateSplitRow(index, { method: event.target.value })}><option value="cash">Cash</option><option value="upi">UPI</option><option value="bank_transfer">Bank transfer</option><option value="card">Card</option><option value="other">Other</option></Select>
                          <Input type="number" min="0" step="0.01" placeholder="Amount (₹)" value={row.amount} onChange={(event) => updateSplitRow(index, { amount: event.target.value })} />
                          {advanceSplits.length > 2 && <Button type="button" variant="outline" className="h-11 shrink-0 px-3" onClick={() => removeSplitRow(index)}>Remove</Button>}
                        </div>
                      ))}
                      {advanceSplits.length < 4 && <Button type="button" variant="outline" className="h-10 px-4" onClick={addSplitRow}>+ Add method</Button>}
                      <p className={`text-xs ${splitTotalPaise === Math.round(Number(advancePayment || 0) * 100) ? "text-stone-500" : "text-red-600"}`}>Split total: {rupees(splitTotalPaise)} of {rupees(Math.round(Number(advancePayment || 0) * 100))}</p>
                    </div>
                  )}
                </div>
              )}
              <div className="rounded-lg bg-stone-50 p-3 text-sm sm:col-span-2"><div className="flex justify-between"><span>Discount</span><strong>{rupees(discountPaise)}</strong></div><div className="mt-1 flex justify-between"><span>Final fee</span><strong>{rupees(finalFeePaise)}</strong></div><div className="mt-1 flex justify-between"><span>Remaining balance</span><strong>{rupees(remainingPaise)}</strong></div></div>
              <Field label="Add note" className="sm:col-span-2"><Textarea name="notes" rows={3} /></Field>
            </DialogBody>
            <DialogFooter><Button type="button" variant="outline" className="h-11 px-5" onClick={() => setDialogOpen(false)}>Cancel</Button><Button type="submit" disabled={busy} className="h-11 px-6">{busy ? "Saving…" : "Create admission"}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog open={!!viewing} onOpenChange={(open) => { if (!open) setViewing(null); }}>
        <DialogContent className="max-w-xl">
          <DialogHeader><DialogTitle>{viewing?.student.fullName}</DialogTitle><DialogDescription>{viewing?.enrollmentId}</DialogDescription></DialogHeader>
          <DialogBody>{viewing && <dl className="divide-y divide-stone-100 text-sm">{[["Phone", viewing.student.primaryPhone], ["Course", titleCase(viewing.course.name)], ["Batch", titleCase(batchTitle(viewing.batch.name))], ["Admitted", formatDate(viewing.admissionDate)], ["Accommodation", viewing.accommodation ? "Included (with stay)" : "Not included"], ["Course fee", rupees(viewing.finalFeePaise)], ["Paid", rupees(viewing.paidPaise || 0)], ["Remaining balance", rupees(viewing.balancePaise ?? viewing.finalFeePaise)], ["Registration", String(viewing.registrationStatus || "").replaceAll("_", " ")], ["Status", viewing.status], ...(viewing.status === "postponed" && viewing.resumeDate ? [["Expected resume", formatDate(viewing.resumeDate)]] : []), ["Salesperson", viewing.salesperson?.fullName || "Not set"]].map(([label, value]) => <div key={label} className="grid grid-cols-2 gap-3 py-2.5"><dt className="text-stone-500">{label}</dt><dd className="font-medium capitalize text-stone-900">{value}</dd></div>)}</dl>}</DialogBody>
          <DialogFooter><Button type="button" className="h-11 px-6" onClick={() => setViewing(null)}>Close</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
