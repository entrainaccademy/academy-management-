import { cookies } from "next/headers";
const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
export async function getDashboardSummary() {
  try {
    const response = await fetch(`${API_URL}/v1/dashboard/summary`, { headers: { Cookie: (await cookies()).toString() }, cache: "no-store" });
    if (!response.ok) return null;
    return (await response.json()).data;
  } catch { return null; }
}
