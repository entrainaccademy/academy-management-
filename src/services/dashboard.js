import { cookies } from "next/headers";
import { apiBase } from "@/lib/api-url";
export async function getDashboardSummary() {
  try {
    const response = await fetch(`${apiBase()}/v1/dashboard/summary`, { headers: { Cookie: (await cookies()).toString() }, cache: "no-store" });
    if (!response.ok) return null;
    return (await response.json()).data;
  } catch { return null; }
}
