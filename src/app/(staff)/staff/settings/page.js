import { notFound, redirect } from "next/navigation";
import { getStaffSession } from "@/services/auth";
import { SettingsForm } from "@/features/insights/settings-form";

export default async function SettingsPage() {
  const user = await getStaffSession();
  if (!user) redirect("/login");
  if (user.mustChangePassword) redirect("/change-password");
  if (!user.permissions.includes("*") && !user.permissions.includes("settings.manage")) notFound();
  return <div><h1 className="mb-6 font-sans text-3xl font-semibold tracking-tight text-foreground">Settings</h1><SettingsForm /></div>;
}
