import { notFound, redirect } from "next/navigation";
import { AcademicManagement } from "@/features/academic/academic-management";
import { getStaffSession } from "@/services/auth";

export default async function CoursesPage() {
  const user = await getStaffSession();
  if (!user) redirect("/login");
  if (user.mustChangePassword) redirect("/change-password");
  if (!user.permissions.includes("*") && !user.permissions.includes("courses.read")) notFound();
  return <AcademicManagement title="Courses" kind="courses" canManage={user.permissions.includes("*") || user.permissions.includes("courses.manage")} />;
}
