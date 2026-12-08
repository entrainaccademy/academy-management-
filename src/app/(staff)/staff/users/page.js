import { notFound, redirect } from "next/navigation";
import { UserManagement } from "@/features/staff/user-management";
import { getStaffSession } from "@/services/auth";

export default async function StaffUsersPage() {
  const user = await getStaffSession();
  if (!user) redirect("/login");
  if (user.mustChangePassword) redirect("/change-password");
  if (!user.permissions.includes("*") && !(user.permissions.includes("users.manage") && user.permissions.includes("roles.manage"))) notFound();
  return <UserManagement title="Users & roles" />;
}
