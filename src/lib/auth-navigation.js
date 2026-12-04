export function staffLandingPath(user) {
  const permissions = user?.permissions || [];
  if (permissions.includes("*") || permissions.includes("dashboard.read")) return "/staff";
  if (["admissions.read", "students.read", "courses.read", "batches.read"].every((permission) => permissions.includes(permission))) return "/staff/admissions";
  if (permissions.includes("students.read")) return "/staff/students";
  if (permissions.includes("payments.read") && permissions.includes("admissions.read")) return "/staff/payments";
  if (permissions.includes("forms.read")) return "/staff/forms";
  if (permissions.includes("registrations.read") && permissions.includes("admissions.read")) return "/staff/registrations";
  if (permissions.includes("devices.read") && permissions.includes("admissions.read")) return "/staff/devices";
  if (["sessions.monitor", "devices.read", "registrations.read"].every((permission) => permissions.includes(permission))) return "/staff/live-sessions";
  if (permissions.includes("batches.read") && permissions.includes("courses.read")) return "/staff/batches";
  if (permissions.includes("courses.read")) return "/staff/courses";
  if (permissions.includes("users.manage") && permissions.includes("roles.manage")) return "/staff/users";
  return "/staff/account";
}
