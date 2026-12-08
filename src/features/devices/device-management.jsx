"use client";
import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api-client";
import { Plus } from "lucide-react";
import { copyText } from "@/utils/clipboard";
import { Notify, useToast } from "@/components/ui/toast";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Select } from "@/components/ui/input";
import { Field } from "@/components/ui/label";
import { FormDialog } from "@/components/ui/form-dialog";
import { Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { IconButton } from "@/components/ui/icon-button";
const primary = "rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-white hover:bg-[#9a3412] disabled:opacity-50";
const secondary = "rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50 disabled:opacity-50";
export function DeviceManagement({ title = "Devices", canManage, canAssign, children }) {
  const { confirm } = useToast();
  const [addOpen, setAddOpen] = useState(false); const [devices, setDevices] = useState([]); const [admissions, setAdmissions] = useState([]); const [pairing, setPairing] = useState(null); const [name, setName] = useState(""); const [selected, setSelected] = useState({}); const [busy, setBusy] = useState(false); const [error, setError] = useState(""); const [notice, setNotice] = useState(""); async function refresh() { const [deviceData, admissionData] = await Promise.all([apiRequest("/v1/devices"), apiRequest("/v1/admissions")]); setDevices(deviceData.items); setAdmissions(admissionData.items); } useEffect(() => { let active = true; Promise.all([apiRequest("/v1/devices"), apiRequest("/v1/admissions")]).then(([deviceData, admissionData]) => { if (active) { setDevices(deviceData.items); setAdmissions(admissionData.items); } }).catch((failure) => { if (active) setError(failure.message); }); return () => { active = false; }; }, []); async function create(event) { event.preventDefault(); setBusy(true); setError(""); try { const data = await apiRequest("/v1/devices", { method: "POST", body: JSON.stringify({ name }) }); setPairing(data); setName(""); setAddOpen(false); await refresh(); } catch (failure) { setError(failure.message); } finally { setBusy(false); } } useEffect(() => { const timer = setInterval(() => { apiRequest("/v1/devices").then((data) => setDevices(data.items)).catch(() => {}); }, 5000); return () => clearInterval(timer); }, []); async function repair(device) { setBusy(true); setError(""); try { const result = await apiRequest(`/v1/devices/${device.id}/pairing-code`, { method: "POST" }); setPairing(result); } catch (failure) { setError(failure.message); } finally { setBusy(false); } }
  async function remove(device) { if (!(await confirm({ title: "Delete device?", message: `Delete ${device.name}? This removes it from the list. If it has registration history it will be kept as revoked instead.`, confirmLabel: "Delete device", danger: true }))) return; setBusy(true); setError(""); setNotice(""); try { await apiRequest(`/v1/devices/${device.id}`, { method: "DELETE" }); await refresh(); setNotice(`${device.name} deleted.`); } catch (failure) { setError(failure.message); } finally { setBusy(false); } } async function action(device, kind) { setBusy(true); setError(""); setNotice(""); try { if (kind === "revoke" && !(await confirm({ message: `Permanently revoke ${device.name}?`, confirmLabel: "Yes, continue", danger: true }))) return; const path = kind === "assign" ? "assign" : kind; const body = kind === "assign" ? JSON.stringify({ enrollmentId: selected[device.id] }) : undefined; await apiRequest(`/v1/devices/${device.id}/${path}`, { method: "POST", body }); await refresh(); setNotice(kind === "assign" ? "Registration assigned. The kiosk will open it shortly." : kind === "terminate" ? "Session ended; kiosk returned to welcome." : "Device revoked."); } catch (failure) { setError(failure.message); } finally { setBusy(false); } } const pairingLink = (pairing) => `${window.location.origin}/kiosk?device=${encodeURIComponent(pairing.device.deviceId)}&code=${encodeURIComponent(pairing.pairingCode)}`;
  const statusVariant = { available: "success", registration_in_progress: "progress", offline: "default", disabled: "danger" };
  return (
    <div>
      <Notify error={error} /><Notify notice={notice} />
      <PageHeader title={title}>{canManage && <Button type="button" onClick={() => setAddOpen(true)} className="h-11 gap-2 px-5"><Plus size={16} aria-hidden="true" />Add device</Button>}</PageHeader>
      {children}

      <section className="flex h-[calc(100dvh-14.5rem)] min-h-96 flex-col overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
        {devices.length ? (
          <Table className="min-w-[760px]">
            <TableHeader><TableRow className="hover:bg-stone-50"><TableHead className="pl-5">Device</TableHead><TableHead>Status</TableHead><TableHead>Registration session</TableHead><TableHead className="pr-5 text-right">Actions</TableHead></TableRow></TableHeader>
            <TableBody>
              {devices.map((device) => (
                <TableRow key={device.id} className="align-top">
                  <TableCell className="pl-5"><p className="font-semibold text-stone-900">{device.name}</p><p className="text-xs text-stone-500">{device.deviceId}</p></TableCell>
                  <TableCell><Badge variant={statusVariant[device.status]}>{device.status.replaceAll("_", " ")}</Badge>{device.status === "offline" && <p className="mt-1 max-w-[220px] text-xs text-amber-700">Not connected. On the device, open /kiosk and keep the screen on and the page open.</p>}</TableCell>
                  <TableCell>
                    {canAssign && device.status === "available" ? (
                      <Select className="h-10 min-w-[220px]" aria-label={`Admission for ${device.name}`} value={selected[device.id] || ""} onChange={(event) => setSelected((current) => ({ ...current, [device.id]: event.target.value }))}><option value="">Choose admission</option>{admissions.filter((item) => item.status !== "cancelled" && item.registrationStatus !== "verified").map((item) => <option key={item.id} value={item.id}>{item.student.fullName} · {item.enrollmentId}</option>)}</Select>
                    ) : <p className="text-sm text-stone-500">{device.session ? `Active enrollment ${device.session.enrollmentId}` : "—"}</p>}
                  </TableCell>
                  <TableCell className="pr-5"><div className="flex flex-wrap justify-end gap-2">
                    {canAssign && device.status === "available" && <Button disabled={busy || !selected[device.id]} onClick={() => action(device, "assign")}>Start</Button>}
                    {canAssign && device.session && <Button variant="outline" disabled={busy} onClick={() => action(device, "terminate")}>End</Button>}
                    {canManage && device.status !== "disabled" && <Button variant="outline" disabled={busy} onClick={() => repair(device)}>New pairing code</Button>}
                    {canManage && device.status !== "disabled" && <Button variant="outline" disabled={busy} onClick={() => action(device, "revoke")}>Revoke</Button>}
                    {canManage && !device.session && <IconButton kind="delete" className="text-red-700" disabled={busy} onClick={() => remove(device)} />}
                  </div></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : <p className="px-6 py-14 text-center text-sm text-stone-500">No devices added yet.</p>}
      </section>

      <FormDialog open={addOpen && canManage} onOpenChange={setAddOpen} title="Add device" description="You get a Device ID and a one-time pairing code to enter on the device." onSubmit={create} busy={busy} submitLabel="Add device" bodyClassName="sm:grid-cols-1" size="max-w-lg">
        <Field label="Device name"><Input value={name} onChange={(event) => setName(event.target.value)} required minLength={2} placeholder="Tablet 01" /></Field>
      </FormDialog>

      <Dialog open={!!pairing} onOpenChange={(open) => { if (!open) setPairing(null); }}>
        <DialogContent className="max-w-lg">
          <DialogHeader><DialogTitle>Pair {pairing?.device.name}</DialogTitle><DialogDescription>Easiest: open the pairing link below on that device. Or open <span className="font-mono">{typeof window !== "undefined" ? window.location.origin : ""}/kiosk</span> and type the two values.</DialogDescription></DialogHeader>
          <DialogBody className="space-y-3">
            <p className="text-sm">Device ID: <strong className="font-mono">{pairing?.device.deviceId}</strong></p>
            <p className="text-sm">One-time code: <strong className="font-mono">{pairing?.pairingCode}</strong></p>
            <div className="rounded-lg bg-stone-50 p-3"><p className="text-xs font-medium text-stone-600">Pairing link</p><p className="mt-1 break-all font-mono text-xs text-stone-900">{pairing ? pairingLink(pairing) : ""}</p><Button type="button" variant="outline" className="mt-3" onClick={async () => { setNotice(""); setNotice((await copyText(pairingLink(pairing))) ? "Pairing link copied." : "Could not copy automatically."); }}>Copy pairing link</Button></div>
            <p className="text-xs text-stone-500">The code does not expire and is shown only here. Once the device is paired it stays paired.</p>
          </DialogBody>
          <DialogFooter><Button type="button" className="h-11 px-6" onClick={() => setPairing(null)}>Done</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
