import { StaffShell } from "@/components/layout/staff-shell";
import { getStaffSession } from "@/services/auth";

export default async function StaffLayout({ children }) {
  const user = await getStaffSession();
  if (!user || user.mustChangePassword) return children;
  return <StaffShell user={user}>{children}</StaffShell>;
}
