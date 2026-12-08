import { cookies } from "next/headers";

import { apiBase } from "@/lib/api-url";

export async function getStaffSession() {
  const cookieHeader = (await cookies()).toString();
  if (!cookieHeader) return null;
  try {
    const response = await fetch(`${apiBase()}/v1/auth/me`, { headers: { Cookie: cookieHeader }, cache: "no-store" });
    if (!response.ok) return null;
    return (await response.json()).data.user;
  } catch { return null; }
}
