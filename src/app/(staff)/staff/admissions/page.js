import { notFound, redirect } from "next/navigation";
import { getStaffSession } from "@/services/auth";
import { AdmissionManagement } from "@/features/students/admission-management";

export default async function AdmissionsPage() { const user = await getStaffSession(); if (!user) redirect("/login"); if (user.mustChangePassword) redirect("/change-password"); const needed = ["admissions.read", "students.read", "courses.read", "batches.read"]; if (!user.permissions.includes("*") && !needed.every((permission) => user.permissions.includes(permission))) notFound(); return <div><h1 className="font-sans text-4xl text-foreground">Admissions</h1><p className="mb-8 mt-3 text-sm text-stone-500">Enroll students in available batches.</p><AdmissionManagement canManage={user.permissions.includes("*") || user.permissions.includes("admissions.manage")} /></div>; }
