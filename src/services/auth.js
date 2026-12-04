import { cookies } from "next/headers";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

export async function getStaffSession() {
  const cookieHeader = (await cookies()).toString();
  if (!cookieHeader) return null;
  try {
    const response = await fetch(`${API_URL}/v1/auth/me`, { headers: { Cookie: cookieHeader }, cache: "no-store" });
    if (!response.ok) return null;
    return (await response.json()).data.user;
  } catch { return null; }
}
