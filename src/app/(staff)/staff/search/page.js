import { notFound, redirect } from "next/navigation";
import { getStaffSession } from "@/services/auth";
import { SearchPanel } from "@/features/insights/search-panel";

export default async function SearchPage() {
  const user = await getStaffSession();
  if (!user) redirect("/login");
  if (user.mustChangePassword) redirect("/change-password");
  if (!user.permissions.includes("*") && !user.permissions.includes("search.use")) notFound();
  return <div><h1 className="font-sans text-4xl text-foreground">Advanced search</h1><p className="mb-8 mt-3 text-sm text-stone-500">Find any student across profiles, admissions, form answers and payment status.</p><SearchPanel /></div>;
}
