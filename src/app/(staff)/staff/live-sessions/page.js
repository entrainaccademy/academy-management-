import { notFound, redirect } from "next/navigation";
import { getStaffSession } from "@/services/auth";
import { LiveMonitor } from "@/features/devices/live-monitor";
export default async function LiveSessionsPage() { const user = await getStaffSession(); if (!user) redirect("/login"); if (user.mustChangePassword) redirect("/change-password"); const has = (permission) => user.permissions.includes("*") || user.permissions.includes(permission); if (!["sessions.monitor", "devices.read", "registrations.read"].every(has)) notFound(); return <div><h1 className="font-sans text-4xl text-foreground">Live sessions</h1><p className="mb-8 mt-3 text-sm text-stone-500">Read-only view of answers saved on academy registration devices.</p><LiveMonitor /></div>; }
