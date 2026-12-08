import { notFound, redirect } from "next/navigation";
import { getStaffSession } from "@/services/auth";
import { ReportsView } from "@/features/insights/reports-view";

export default async function ReportsPage() {
  const user = await getStaffSession();
  if (!user) redirect("/login");
  if (user.mustChangePassword) redirect("/change-password");
  if (!user.permissions.includes("*") && !user.permissions.includes("reports.read")) notFound();
  return <div><h1 className="mb-6 font-sans text-3xl font-semibold tracking-tight text-foreground">Reports</h1><ReportsView /></div>;
}
