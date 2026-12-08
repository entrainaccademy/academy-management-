import { notFound, redirect } from "next/navigation";
import { getStaffSession } from "@/services/auth";
import { AdmissionManagement } from "@/features/students/admission-management";

export default async function AdmissionsPage({ searchParams }) { const { enquiry, student } = await searchParams; const user = await getStaffSession(); if (!user) redirect("/login"); if (user.mustChangePassword) redirect("/change-password"); const needed = ["admissions.read", "students.read", "courses.read", "batches.read"]; if (!user.permissions.includes("*") && !needed.every((permission) => user.permissions.includes(permission))) notFound(); return <AdmissionManagement title="Admissions" canManage={user.permissions.includes("*") || user.permissions.includes("admissions.manage")} enquiryId={typeof enquiry === "string" && /^[a-f\d]{24}$/i.test(enquiry) ? enquiry : ""} studentId={typeof student === "string" && /^[a-f\d]{24}$/i.test(student) ? student : ""} />; }
