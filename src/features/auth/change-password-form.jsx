"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/api-client";
import { staffLandingPath } from "@/lib/auth-navigation";
import { Notify } from "@/components/ui/toast";
import { PasswordInput } from "@/components/ui/password-input";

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
    <div><label htmlFor="currentPassword" className="mb-2 block text-sm font-medium">Current password</label><PasswordInput id="currentPassword" name="currentPassword" autoComplete="current-password" required /></div>
    <div><label htmlFor="newPassword" className="mb-2 block text-sm font-medium">New password</label><PasswordInput id="newPassword" name="newPassword" autoComplete="new-password" required /></div>
    <div><label htmlFor="confirmPassword" className="mb-2 block text-sm font-medium">Confirm new password</label><PasswordInput id="confirmPassword" name="confirmPassword" autoComplete="new-password" required /></div>
    <Notify error={error} />
    <Button type="submit" disabled={busy} className="w-full">{busy ? "Saving…" : "Change password"}</Button>
  </form>;
}
