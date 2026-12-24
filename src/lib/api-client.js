import { apiBase } from "@/lib/api-url";

export async function apiRequest(path, options = {}) {
  const response = await fetch(`${apiBase()}${path}`, {
    ...options,
    credentials: options.credentials ?? "include",
    headers: { ...(options.body ? { "Content-Type": "application/json" } : {}), ...options.headers },
    cache: options.cache ?? "no-store",
  });
  const raw = await response.text();
  let body;
  try { body = JSON.parse(raw); } catch {
    throw new Error(response.ok ? "The server returned an invalid response. Please try again." : `The server could not complete the request (${response.status}). Please try again.`);
  }
  if (!response.ok && !(options.allowDegraded && response.status === 503)) throw new Error(body.error?.message || `Request failed (${response.status})`);
  return body.data;
}
