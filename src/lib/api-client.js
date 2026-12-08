import { apiBase } from "@/lib/api-url";

export async function apiRequest(path, options = {}) {
  const response = await fetch(`${apiBase()}${path}`, {
    ...options,
    credentials: options.credentials ?? "include",
    headers: { ...(options.body ? { "Content-Type": "application/json" } : {}), ...options.headers },
    cache: options.cache ?? "no-store",
  });
  const body = await response.json();
  if (!response.ok && !(options.allowDegraded && response.status === 503)) throw new Error(body.error?.message || "Request failed");
  return body.data;
}
