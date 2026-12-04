import { notFound, redirect } from "next/navigation";
import { AcademicManagement } from "@/features/academic/academic-management";
import { getStaffSession } from "@/services/auth";

export default async function BatchesPage() {
  const user = await getStaffSession();
  if (!user) redirect("/login");
  if (user.mustChangePassword) redirect("/change-password");
  if (!user.permissions.includes("*") && !(user.permissions.includes("batches.read") && user.permissions.includes("courses.read"))) notFound();
  return <div><h1 className="font-sans text-4xl tracking-tight text-foreground">Batches</h1><p className="mb-8 mt-3 text-sm text-stone-500">Schedule sessions and track available capacity.</p><AcademicManagement kind="batches" canManage={user.permissions.includes("*") || user.permissions.includes("batches.manage")} /></div>;
}
