import { notFound, redirect } from "next/navigation";
import { getStaffSession } from "@/services/auth";
import { ReportsView } from "@/features/insights/reports-view";

export default async function ReportsPage() {
  const user = await getStaffSession();
  if (!user) redirect("/login");
  if (user.mustChangePassword) redirect("/change-password");
  if (!user.permissions.includes("*") && !user.permissions.includes("reports.read")) notFound();
  return <div><h1 className="font-sans text-4xl text-foreground">Reports</h1><p className="mb-8 mt-3 text-sm text-stone-500">Admissions, fees and batch capacity at a glance.</p><ReportsView /></div>;
}
