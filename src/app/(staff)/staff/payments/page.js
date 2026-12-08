import { notFound, redirect } from "next/navigation";
import { getStaffSession } from "@/services/auth";
import { PaymentManagement } from "@/features/finance/payment-management";
export default async function PaymentsPage() { const user = await getStaffSession(); if (!user) redirect("/login"); if (user.mustChangePassword) redirect("/change-password"); const has = (permission) => user.permissions.includes("*") || user.permissions.includes(permission); if (!has("payments.read") || !has("admissions.read")) notFound(); return <PaymentManagement title="Payments" canManage={has("payments.manage")} canRefund={has("payments.refund")} />; }
