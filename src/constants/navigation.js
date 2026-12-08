import { LayoutDashboard, UserRoundPlus, UsersRound, BookOpen, CalendarDays, ClipboardCheck, Wallet, MessageSquareText, ListTodo, TabletSmartphone, Radio, Search, ChartNoAxesCombined, ShieldCheck, Settings2, ScrollText, CircleUserRound } from "lucide-react";

export const navigationGroups = [
  { label: "OVERVIEW", items: [
    { label: "Dashboard", href: "/staff", icon: LayoutDashboard, permission: "dashboard.read", available: true },
  ] },
  { label: "ACADEMIC", items: [
    { label: "Admissions", href: "/staff/admissions", icon: UserRoundPlus, permissions: ["admissions.read", "students.read", "courses.read", "batches.read"], available: true },
    { label: "Students", href: "/staff/students", icon: UsersRound, permission: "students.read", available: true },
    { label: "Courses", href: "/staff/courses", icon: BookOpen, permission: "courses.read", available: true },
    { label: "Batches", href: "/staff/batches", icon: CalendarDays, permissions: ["batches.read", "courses.read"], available: true },
  ] },
  { label: "RECORDS", items: [
    { label: "Registrations", href: "/staff/registrations", icon: ClipboardCheck, permissions: ["registrations.read", "admissions.read"], available: true },
    { label: "Payments", href: "/staff/payments", icon: Wallet, permissions: ["payments.read", "admissions.read"], available: true },
    { label: "Feedback", href: "/staff/feedback", icon: MessageSquareText, permissions: ["feedback.read", "admissions.read"], available: true },
    { label: "Form builder", href: "/staff/forms", icon: ListTodo, permission: "forms.read", available: true },
  ] },
  { label: "LIVE OPERATIONS", items: [
    { label: "Devices", href: "/staff/devices", icon: TabletSmartphone, permissions: ["devices.read", "admissions.read"], available: true },
    { label: "Live sessions", href: "/staff/live-sessions", icon: Radio, permissions: ["sessions.monitor", "devices.read", "registrations.read"], available: true },
  ] },
  { label: "INSIGHTS", items: [
    { label: "Advanced search", href: "/staff/search", icon: Search, permission: "search.use", available: true },
    { label: "Reports", href: "/staff/reports", icon: ChartNoAxesCombined, permission: "reports.read", available: true },
  ] },
  { label: "ADMINISTRATION", items: [
    { label: "Users & roles", href: "/staff/users", icon: ShieldCheck, permissions: ["users.manage", "roles.manage"], available: true },
    { label: "Audit logs", href: "/staff/audit-logs", icon: ScrollText, permission: "audit.read", available: true },
    { label: "Settings", href: "/staff/settings", icon: Settings2, permission: "settings.manage", available: true },
  ] },
  { label: "ACCOUNT", items: [
    { label: "My account", href: "/staff/account", icon: CircleUserRound, available: true },
  ] },
];

export function canViewNavigationItem(user, item) {
  if (user.permissions.includes("*")) return true;
  if (item.permissions) return item.permissions.every((permission) => user.permissions.includes(permission));
  return !item.permission || user.permissions.includes(item.permission);
}
