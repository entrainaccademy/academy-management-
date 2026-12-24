/**
 * Browser requests stay on this site and are forwarded to the backend.
 * Server requests use the backend address directly.
 */
export function apiBase() {
  const browser = process.env.NEXT_PUBLIC_API_URL || "/api";
  if (typeof window !== "undefined") return browser;
  return process.env.BACKEND_URL || "http://localhost:5000/api";
}
