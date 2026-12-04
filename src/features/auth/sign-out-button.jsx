"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { apiRequest } from "@/lib/api-client";

export function SignOutButton() {
  const router = useRouter();
  const [error, setError] = useState("");
  async function signOut() {
    try { await apiRequest("/v1/auth/logout", { method: "POST" }); router.replace("/login"); router.refresh(); }
    catch (failure) { setError(failure.message); }
  }
  return <div><Button variant="outline" onClick={signOut}>Sign out</Button>{error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}</div>;
}
