import { notFound, redirect } from "next/navigation";
import { getStaffSession } from "@/services/auth";
import { StudentManagement } from "@/features/students/student-management";

export default async function StudentsPage() { const user = await getStaffSession(); if (!user) redirect("/login"); if (user.mustChangePassword) redirect("/change-password"); if (!user.permissions.includes("*") && !user.permissions.includes("students.read")) notFound(); return <div><h1 className="font-sans text-4xl text-foreground">Students</h1><p className="mb-8 mt-3 text-sm text-stone-500">One permanent profile for each student.</p><StudentManagement canManage={user.permissions.includes("*") || user.permissions.includes("students.manage")} /></div>; }
