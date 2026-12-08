/**
 * Where API calls go. In the browser: NEXT_PUBLIC_API_URL ("/api" in production, so requests stay on the site's own address and Vercel forwards them).
 * On the Next.js server: BACKEND_URL, the real backend address (for example https://your-service.onrender.com/api).
 */
export function apiBase() {
  const browser = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";
  if (typeof window !== "undefined") return browser;
  return process.env.BACKEND_URL || browser;
}
