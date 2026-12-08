import { notFound, redirect } from "next/navigation";
import { getStaffSession } from "@/services/auth";
import { EnquiryManagement } from "@/features/enquiries/enquiry-management";

export default async function EnquiriesPage() {
  const user = await getStaffSession();
  if (!user) redirect("/login");
  if (user.mustChangePassword) redirect("/change-password");
  const has = (permission) => user.permissions.includes("*") || user.permissions.includes(permission);
  if (!has("enquiries.read")) notFound();
  return <EnquiryManagement title="Enquiries" canManage={has("enquiries.manage")} canViewId={has("enquiries.view_id")} canAdmit={has("admissions.manage")} />;
}
