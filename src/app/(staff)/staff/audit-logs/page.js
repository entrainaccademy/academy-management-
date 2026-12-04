import { notFound, redirect } from "next/navigation";
import { getStaffSession } from "@/services/auth";
import { AuditLogTable } from "@/features/insights/audit-log-table";

export default async function AuditLogsPage() {
  const user = await getStaffSession();
  if (!user) redirect("/login");
  if (user.mustChangePassword) redirect("/change-password");
  if (!user.permissions.includes("*") && !user.permissions.includes("audit.read")) notFound();
  return <div><h1 className="font-sans text-4xl text-foreground">Audit logs</h1><p className="mb-8 mt-3 text-sm text-stone-500">A record of who changed what, and when.</p><AuditLogTable /></div>;
}
