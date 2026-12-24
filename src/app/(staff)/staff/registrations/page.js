import { notFound, redirect } from "next/navigation";
import { getStaffSession } from "@/services/auth";
import { RegistrationManagement } from "@/features/registration/registration-management";

export default async function RegistrationsPage() {
  const user = await getStaffSession();
  if (!user) redirect("/login");
  if (user.mustChangePassword) redirect("/change-password");
  const has = (permission) => user.permissions.includes("*") || user.permissions.includes(permission);
  if (!has("registrations.read") || !has("admissions.read")) notFound();
  return <RegistrationManagement title="Registrations" canManage={has("registrations.manage")} canVerify={has("registrations.verify")} />;
}
