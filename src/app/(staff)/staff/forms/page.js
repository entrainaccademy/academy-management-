import { notFound, redirect } from "next/navigation";
import { getStaffSession } from "@/services/auth";
import { FormBuilder } from "@/features/forms/form-builder";
export default async function FormsPage() { const user = await getStaffSession(); if (!user) redirect("/login"); if (user.mustChangePassword) redirect("/change-password"); if (!user.permissions.includes("*") && !user.permissions.includes("forms.read")) notFound(); return <div><h1 className="font-sans text-4xl text-foreground">Form builder</h1><p className="mb-8 mt-3 text-sm text-stone-500">Design registration and feedback forms with immutable published versions.</p><FormBuilder canManage={user.permissions.includes("*") || user.permissions.includes("forms.manage")} /></div>; }
