"use client";

import { useEffect, useState } from "react";
import { io } from "socket.io-client";
import { apiRequest } from "@/lib/api-client";
import { Notify } from "@/components/ui/toast";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { formatAnswer } from "@/utils/print-answers";

const API_ORIGIN = new URL(process.env.NEXT_PUBLIC_API_URL || "/api", typeof window === "undefined" ? "http://localhost:3000" : window.location.origin).origin;

/** Two places a registration can be happening: on an academy device, or on the student's own phone via a link. */
export function LiveMonitor({ title = "Live sessions" }) {
  const [devices, setDevices] = useState([]);
  const [online, setOnline] = useState([]);
  const [selected, setSelected] = useState(null);
  const [response, setResponse] = useState(null);
  const [revision, setRevision] = useState(0);
  const [status, setStatus] = useState("Connecting…");
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const refresh = () => {
      apiRequest("/v1/devices").then((data) => { if (active) setDevices(data.items); }).catch((failure) => { if (active) setError(failure.message); });
      apiRequest("/v1/admissions").then((data) => { if (active) setOnline(data.items.filter((item) => item.registrationStatus === "in_progress" && item.status !== "cancelled")); }).catch(() => {});
    };
    refresh();
    const timer = setInterval(refresh, 5000);
    return () => { active = false; clearInterval(timer); };
  }, []);

  useEffect(() => {
    if (!selected) return;
    let active = true;
    // Behind the Vercel proxy (same origin) only long-polling works; locally the API is on another port and WebSocket is fine.
    const proxied = API_ORIGIN === window.location.origin;
    const socket = io(API_ORIGIN, { withCredentials: true, transports: proxied ? ["polling"] : ["websocket", "polling"] });
    async function load() {
      try { const result = await apiRequest(`/v1/registration-links/${selected.enrollmentId}/response`); if (active) { setResponse(result); setRevision(result.revision); } } catch { if (active) setResponse(null); }
    }
    const watchEvent = selected.kind === "device" ? "session:watch" : "registration:watch";
    const watchId = selected.kind === "device" ? selected.sessionId : selected.enrollmentId;
    socket.on("connect", () => {
      setStatus("Connected · read-only");
      socket.emit(watchEvent, watchId, (ack) => { if (ack?.error) setError(ack.error); else { setRevision(ack.revision); load(); } });
    });
    socket.on("connect_error", () => setStatus("Disconnected · reconnecting"));
    socket.on("disconnect", () => setStatus("Disconnected · reconnecting"));
    socket.on("registration:revision", (event) => { if (active) { setRevision(event.revision); load(); if (event.status === "submitted") setStatus("Submitted"); } });
    socket.on("session:ended", () => { if (active) { setStatus("Session ended"); setSelected(null); setResponse(null); } });
    return () => { active = false; socket.emit(selected.kind === "device" ? "session:leave" : "registration:unwatch", watchId); socket.disconnect(); };
  }, [selected]);

  const choose = (next) => { setSelected(next); setResponse(null); setError(""); };
  const activeDevices = devices.filter((device) => device.session);
  const row = (key, active, onClick, name, sub, badge) => (
    <button type="button" key={key} onClick={onClick} className={`flex w-full items-center justify-between gap-3 px-5 py-4 text-left text-sm hover:bg-primary-soft ${active ? "bg-primary-soft" : ""}`}>
      <span><strong className="block text-stone-900">{name}</strong><span className="mt-0.5 block text-xs text-stone-500">{sub}</span></span>{badge}
    </button>
  );

  return (
    <div>
      <Notify error={error} />
      <PageHeader title={title} />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[340px_1fr]">
        <div className="space-y-6">
          <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
            <h2 className="border-b border-stone-100 px-5 py-4 text-base font-semibold text-stone-900">At the academy (devices)</h2>
            {activeDevices.length ? <div className="divide-y divide-stone-100">{activeDevices.map((device) => row(device.id, selected?.key === `d:${device.id}`, () => choose({ key: `d:${device.id}`, kind: "device", enrollmentId: device.session.enrollmentId, sessionId: device.session.id, label: device.name }), device.name, "Registration in progress", <Badge variant="progress">device</Badge>))}</div> : <p className="p-5 text-sm text-stone-500">No active device sessions.</p>}
          </section>
          <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
            <h2 className="border-b border-stone-100 px-5 py-4 text-base font-semibold text-stone-900">Online (student&apos;s own phone)</h2>
            {online.length ? <div className="divide-y divide-stone-100">{online.map((item) => row(item.id, selected?.key === `o:${item.id}`, () => choose({ key: `o:${item.id}`, kind: "online", enrollmentId: item.id, label: item.student.fullName }), item.student.fullName, `${item.course.name} · ${item.enrollmentId}`, <Badge variant="info">link</Badge>))}</div> : <p className="p-5 text-sm text-stone-500">No students are filling the form right now.</p>}
          </section>
        </div>

        <section className="min-h-72 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold text-stone-900">{selected ? selected.label : "Live registration"}</h2><span className="text-xs text-stone-500">{selected ? status : "Select a student"}</span></div>
          {selected && <p className="mt-1 text-xs text-stone-500">Saved revision {revision}. Updates appear as the student types; the form saves a moment after each change.</p>}
          {response ? (
            <div className="mt-6 divide-y divide-stone-100">{response.fields.filter((field) => field.type !== "section").map((field) => <div key={field.fieldId} className="grid grid-cols-1 gap-1 py-3 sm:grid-cols-2"><span className="text-sm text-stone-500">{field.label}</span><span className="text-sm font-medium text-stone-900">{formatAnswer(response.answers[field.fieldId])}</span></div>)}</div>
          ) : <p className="mt-12 text-center text-sm text-stone-500">{selected ? "Waiting for the student to start typing…" : "Choose a student on the left to watch their form fill in."}</p>}
        </section>
      </div>
    </div>
  );
}
