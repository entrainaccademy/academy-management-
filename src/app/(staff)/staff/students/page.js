import { notFound, redirect } from "next/navigation";
import { getStaffSession } from "@/services/auth";
import { StudentManagement } from "@/features/students/student-management";

export default async function StudentsPage() { const user = await getStaffSession(); if (!user) redirect("/login"); if (user.mustChangePassword) redirect("/change-password"); if (!user.permissions.includes("*") && !user.permissions.includes("students.read")) notFound(); return <StudentManagement title="Students" canManage={user.permissions.includes("*") || user.permissions.includes("students.manage")} canAdmit={user.permissions.includes("*") || user.permissions.includes("admissions.manage")} />; }
