import { notFound, redirect } from "next/navigation";
import { getStaffSession } from "@/services/auth";
import { FeedbackManagement } from "@/features/feedback/feedback-management";
export default async function FeedbackPage() { const user = await getStaffSession(); if (!user) redirect("/login"); if (user.mustChangePassword) redirect("/change-password"); const has = (permission) => user.permissions.includes("*") || user.permissions.includes(permission); if (!has("feedback.read") || !has("admissions.read")) notFound(); return <div><h1 className="font-sans text-4xl text-foreground">Feedback</h1><p className="mb-8 mt-3 text-sm text-stone-500">Track completion and read submitted course feedback.</p><FeedbackManagement canManage={has("feedback.manage")} /></div>; }
