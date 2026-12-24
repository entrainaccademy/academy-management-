import { notFound, redirect } from "next/navigation";
import { getStaffSession } from "@/services/auth";
import { SettingsForm } from "@/features/insights/settings-form";

export default async function SettingsPage() {
  const user = await getStaffSession();
  if (!user) redirect("/login");
  if (user.mustChangePassword) redirect("/change-password");
  if (!user.permissions.includes("*") && !user.permissions.includes("settings.manage")) notFound();
  return <div>
    <h1 className="mb-6 font-sans text-3xl font-semibold tracking-tight text-foreground">Settings</h1>
    <SettingsForm />
    <section className="mt-6 max-w-2xl rounded-2xl border border-stone-200 bg-white p-6 shadow-sm" aria-labelledby="registration-guide-title">
      <h2 id="registration-guide-title" className="text-lg font-semibold text-stone-900">How registration works</h2>
      <ol className="mt-4 space-y-3 text-sm text-stone-700">
        <li><strong>1. Build the form.</strong> Create and publish a Registration form in Form builder.</li>
        <li><strong>2. Admit the student.</strong> Select their course and batch during admission.</li>
        <li><strong>3. Share the link.</strong> Open Registrations, choose the batch, then create and share the student’s private link. Links expire after 7 days.</li>
        <li><strong>4. Review.</strong> Check the submitted answers and verify the registration.</li>
      </ol>
    </section>
  </div>;
}
