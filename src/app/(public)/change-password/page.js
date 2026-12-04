import { redirect } from "next/navigation";
import { ChangePasswordForm } from "@/features/auth/change-password-form";
import { getStaffSession } from "@/services/auth";

export default async function ChangePasswordPage() {
  const user = await getStaffSession();
  if (!user) redirect("/login");
  return <main className="flex min-h-screen items-center justify-center bg-stone-50 px-4"><div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-8 shadow-sm"><h1 className="mb-2 text-2xl font-semibold">Change your password</h1><p className="mb-8 text-sm text-stone-600">{user.mustChangePassword ? "Set a private password before continuing." : "Update your staff account password."}</p><ChangePasswordForm /></div></main>;
}
