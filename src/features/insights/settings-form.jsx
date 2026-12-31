"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/api-client";
import { Notify } from "@/components/ui/toast";

const inputClass = "mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-primary focus:ring-2 focus:ring-primary/15";

export function SettingsForm() {
  const [profile, setProfile] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => { apiRequest("/v1/settings/academy").then((data) => setProfile(data.profile)).catch((failure) => setError(failure.message)); }, []);

  async function save(event) {
    event.preventDefault();
    setBusy(true); setError(""); setNotice("");
    const values = new FormData(event.currentTarget);
    const payload = Object.fromEntries(["academyName", "address", "phone", "email", "receiptFooter"].map((key) => [key, String(values.get(key) || "")]));
    try { const data = await apiRequest("/v1/settings/academy", { method: "PUT", body: JSON.stringify(payload) }); setProfile(data.profile); setNotice("Settings saved."); } catch (failure) { setError(failure.message); } finally { setBusy(false); }
  }

  if (!profile) return error ? <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-800">{error}</p> : <div role="status" aria-label="Loading" className="max-w-2xl space-y-5">{Array.from({ length: 5 }, (_, index) => <div key={index} className="space-y-2"><Skeleton className="h-4 w-28" /><Skeleton className="h-11 w-full rounded-lg" /></div>)}</div>;
  return <form onSubmit={save} className="max-w-2xl space-y-5 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
    <div><h2 className="text-lg font-semibold text-stone-900">Academy profile</h2><p className="mt-1 text-sm text-stone-500">Shown on printed receipts.</p></div>
    <Notify error={error} /><Notify notice={notice} />
    <label className="block text-xs font-semibold text-stone-600">Academy name<input name="academyName" required minLength={2} maxLength={120} defaultValue={profile.academyName} className={inputClass} /></label>
    <label className="block text-xs font-semibold text-stone-600">Address<textarea name="address" rows={2} maxLength={300} defaultValue={profile.address} className={inputClass} /></label>
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2"><label className="block text-xs font-semibold text-stone-600">Phone<input name="phone" maxLength={40} defaultValue={profile.phone} className={inputClass} /></label><label className="block text-xs font-semibold text-stone-600">Email<input name="email" type="email" maxLength={120} defaultValue={profile.email} className={inputClass} /></label></div>
    <label className="block text-xs font-semibold text-stone-600">Receipt footer note<textarea name="receiptFooter" rows={2} maxLength={300} defaultValue={profile.receiptFooter} className={inputClass} /></label>
    <button type="submit" disabled={busy} className="rounded-lg bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-hover disabled:opacity-50">{busy ? "Saving…" : "Save settings"}</button>
  </form>;
}
