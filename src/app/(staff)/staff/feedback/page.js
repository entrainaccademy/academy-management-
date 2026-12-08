import { notFound, redirect } from "next/navigation";
import { getStaffSession } from "@/services/auth";
import { FeedbackManagement } from "@/features/feedback/feedback-management";
export default async function FeedbackPage() { const user = await getStaffSession(); if (!user) redirect("/login"); if (user.mustChangePassword) redirect("/change-password"); const has = (permission) => user.permissions.includes("*") || user.permissions.includes(permission); if (!has("feedback.read") || !has("admissions.read")) notFound(); return <FeedbackManagement title="Feedback" canManage={has("feedback.manage")} canComplete={has("admissions.manage")} />; }
