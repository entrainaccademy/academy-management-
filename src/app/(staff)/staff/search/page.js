import { notFound, redirect } from "next/navigation";
import { getStaffSession } from "@/services/auth";
import { SearchPanel } from "@/features/insights/search-panel";

export default async function SearchPage() {
  const user = await getStaffSession();
  if (!user) redirect("/login");
  if (user.mustChangePassword) redirect("/change-password");
  if (!user.permissions.includes("*") && !user.permissions.includes("search.use")) notFound();
  return <div><h1 className="mb-6 font-sans text-3xl font-semibold tracking-tight text-foreground">Advanced search</h1><SearchPanel /></div>;
}
