"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/api-client";
import { staffLandingPath } from "@/lib/auth-navigation";

const inputClass = "w-full rounded-lg border border-stone-300 bg-surface py-4 pl-11 pr-3 text-sm text-foreground placeholder:text-muted focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-primary";

export function LoginForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(event.currentTarget);
    try {
      const data = await apiRequest("/v1/auth/login", { method: "POST", body: JSON.stringify({ email: form.get("email"), password: form.get("password") }) });
      router.replace(data.user.mustChangePassword ? "/change-password" : staffLandingPath(data.user));
      router.refresh();
    } catch (failure) { setError(failure.message); setBusy(false); }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="relative">
        <label htmlFor="email" className="sr-only">Email address</label>
        <Mail aria-hidden="true" size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-foreground" />
        <input id="email" name="email" type="email" autoComplete="username" placeholder="Your Email" required className={inputClass} />
      </div>
      <div className="relative">
        <label htmlFor="password" className="sr-only">Password</label>
        <Lock aria-hidden="true" size={18} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-foreground" />
        <input id="password" name="password" type={showPassword ? "text" : "password"} autoComplete="current-password" placeholder="Your Password" required className={`${inputClass} pr-11`} />
        <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 -translate-y-1/2 rounded p-1 text-muted hover:text-foreground">
          {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-danger">{error}</p>}
      <Button type="submit" disabled={busy} className="mt-2 w-full rounded-lg bg-primary py-4 text-base font-semibold hover:bg-primary-hover">{busy ? <><Loader2 size={16} className="mr-2 animate-spin" aria-hidden="true" />Signing in…</> : "Sign in"}</Button>
    </form>
  );
}
