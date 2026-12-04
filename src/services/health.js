import { apiRequest } from "@/lib/api-client";
export function getHealth() { return apiRequest("/health", { allowDegraded: true }); }
