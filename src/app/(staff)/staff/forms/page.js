import { notFound, redirect } from "next/navigation";
import { getStaffSession } from "@/services/auth";
import { FormBuilder } from "@/features/forms/form-builder";
export default async function FormsPage() { const user = await getStaffSession(); if (!user) redirect("/login"); if (user.mustChangePassword) redirect("/change-password"); if (!user.permissions.includes("*") && !user.permissions.includes("forms.read")) notFound(); return <FormBuilder title="Form builder" canManage={user.permissions.includes("*") || user.permissions.includes("forms.manage")} />; }
