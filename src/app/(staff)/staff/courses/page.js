import { notFound, redirect } from "next/navigation";
import { AcademicManagement } from "@/features/academic/academic-management";
import { getStaffSession } from "@/services/auth";

export default async function CoursesPage() {
  const user = await getStaffSession();
  if (!user) redirect("/login");
  if (user.mustChangePassword) redirect("/change-password");
  if (!user.permissions.includes("*") && !user.permissions.includes("courses.read")) notFound();
  return <div><h1 className="font-sans text-4xl tracking-tight text-foreground">Courses</h1><p className="mb-8 mt-3 text-sm text-stone-500">Manage culinary programs and their standard fees.</p><AcademicManagement kind="courses" canManage={user.permissions.includes("*") || user.permissions.includes("courses.manage")} /></div>;
}
