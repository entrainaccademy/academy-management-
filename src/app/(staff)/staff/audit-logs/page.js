import { notFound, redirect } from "next/navigation";
import { getStaffSession } from "@/services/auth";
import { AuditLogTable } from "@/features/insights/audit-log-table";

export default async function AuditLogsPage() {
  const user = await getStaffSession();
  if (!user) redirect("/login");
  if (user.mustChangePassword) redirect("/change-password");
  if (!user.permissions.includes("*") && !user.permissions.includes("audit.read")) notFound();
  return <AuditLogTable />;
}
