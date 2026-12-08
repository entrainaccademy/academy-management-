import { notFound, redirect } from "next/navigation";
import { AcademicManagement } from "@/features/academic/academic-management";
import { getStaffSession } from "@/services/auth";

export default async function BatchesPage() {
  const user = await getStaffSession();
  if (!user) redirect("/login");
  if (user.mustChangePassword) redirect("/change-password");
  if (!user.permissions.includes("*") && !(user.permissions.includes("batches.read") && user.permissions.includes("courses.read"))) notFound();
  return <AcademicManagement title="Batches" kind="batches" canManage={user.permissions.includes("*") || user.permissions.includes("batches.manage")} />;
}
