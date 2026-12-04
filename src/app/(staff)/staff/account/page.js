import Link from "next/link";
import { redirect } from "next/navigation";
import { SignOutButton } from "@/features/auth/sign-out-button";
import { getStaffSession } from "@/services/auth";

export default async function AccountPage() {
  const user = await getStaffSession();
  if (!user) redirect("/login");
  if (user.mustChangePassword) redirect("/change-password");
  return <div className="max-w-3xl"><h1 className="font-sans text-4xl tracking-tight text-[#292524]">My account</h1><p className="mt-3 text-sm text-stone-500">Your staff identity and access.</p><section className="mt-9 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm"><div className="border-b border-stone-100 px-7 py-6"><h2 className="text-base font-semibold text-stone-900">Profile details</h2></div><dl className="divide-y divide-stone-100 px-7"><div className="grid gap-1 py-5 sm:grid-cols-[160px_1fr]"><dt className="text-sm text-stone-500">Full name</dt><dd className="text-sm font-medium text-stone-900">{user.fullName}</dd></div><div className="grid gap-1 py-5 sm:grid-cols-[160px_1fr]"><dt className="text-sm text-stone-500">Email address</dt><dd className="text-sm font-medium text-stone-900">{user.email}</dd></div><div className="grid gap-1 py-5 sm:grid-cols-[160px_1fr]"><dt className="text-sm text-stone-500">Roles</dt><dd className="text-sm font-medium text-stone-900">{user.roles?.map((role) => role.name).join(", ") || "No roles assigned"}</dd></div></dl></section><section className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white px-7 py-6 shadow-sm"><div><h2 className="font-semibold text-stone-900">Security</h2><p className="mt-1 text-sm text-stone-500">Update your password or end this session.</p></div><div className="flex items-center gap-4"><Link href="/change-password" className="text-sm font-semibold text-[#c2410c] hover:underline">Change password</Link><SignOutButton /></div></section></div>;
}
