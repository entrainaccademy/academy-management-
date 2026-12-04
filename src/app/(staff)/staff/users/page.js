import { notFound, redirect } from "next/navigation";
import { UserManagement } from "@/features/staff/user-management";
import { getStaffSession } from "@/services/auth";

export default async function StaffUsersPage() {
  const user = await getStaffSession();
  if (!user) redirect("/login");
  if (user.mustChangePassword) redirect("/change-password");
  if (!user.permissions.includes("*") && !(user.permissions.includes("users.manage") && user.permissions.includes("roles.manage"))) notFound();
  return <div className="max-w-6xl"><h1 className="font-sans text-4xl tracking-tight text-[#292524]">Users & roles</h1><p className="mb-9 mt-3 text-sm text-stone-500">Manage staff access. The Super Admin account is protected.</p><UserManagement /></div>;
}
