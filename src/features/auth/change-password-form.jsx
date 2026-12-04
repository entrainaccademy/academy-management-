"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/api-client";
import { staffLandingPath } from "@/lib/auth-navigation";

export function ChangePasswordForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    const nextPassword = form.get("newPassword");
    if (nextPassword !== form.get("confirmPassword")) { setError("New passwords do not match"); setBusy(false); return; }
    try {
      const data = await apiRequest("/v1/auth/change-password", { method: "POST", body: JSON.stringify({ currentPassword: form.get("currentPassword"), newPassword: nextPassword }) });
      router.replace(staffLandingPath(data.user));
      router.refresh();
    } catch (failure) { setError(failure.message); setBusy(false); }
  }
  return <form onSubmit={handleSubmit} className="space-y-5">
    <div><label htmlFor="currentPassword" className="mb-2 block text-sm font-medium">Current password</label><input id="currentPassword" name="currentPassword" type="password" autoComplete="current-password" required className="w-full rounded-lg border border-stone-300 px-3 py-2" /></div>
    <div><label htmlFor="newPassword" className="mb-2 block text-sm font-medium">New password</label><input id="newPassword" name="newPassword" type="password" autoComplete="new-password" minLength={12} required className="w-full rounded-lg border border-stone-300 px-3 py-2" /><p className="mt-1 text-xs text-stone-500">At least 12 characters, with a letter and a number.</p></div>
    <div><label htmlFor="confirmPassword" className="mb-2 block text-sm font-medium">Confirm new password</label><input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" required className="w-full rounded-lg border border-stone-300 px-3 py-2" /></div>
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    <Button type="submit" disabled={busy} className="w-full">{busy ? "Saving…" : "Change password"}</Button>
  </form>;
}
