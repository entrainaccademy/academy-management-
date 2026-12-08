/** Human-friendly grouping of the backend permission keys. Every key in backend/src/constants/permissions.js appears once. */
export const PERMISSION_GROUPS = [
  { label: "Dashboard", items: [["dashboard.read", "View"]] },
  { label: "Students", items: [["students.read", "View"], ["students.manage", "Add / edit / delete"]] },
  { label: "Admissions", items: [["admissions.read", "View"], ["admissions.manage", "Add / edit / delete"]] },
  { label: "Courses", items: [["courses.read", "View"], ["courses.manage", "Add / edit / delete"]] },
  { label: "Batches", items: [["batches.read", "View"], ["batches.manage", "Add / edit / delete"]] },
  { label: "Registrations", items: [["registrations.read", "View"], ["registrations.manage", "Create links"], ["registrations.verify", "Verify forms"]] },
  { label: "Payments", items: [["payments.read", "View"], ["payments.manage", "Record payments"], ["payments.refund", "Refunds & reversals"]] },
  { label: "Feedback", items: [["feedback.read", "View"], ["feedback.manage", "Create links"]] },
  { label: "Form builder", items: [["forms.read", "View"], ["forms.manage", "Create / edit / publish"]] },
  { label: "Devices & live", items: [["devices.read", "View devices"], ["devices.manage", "Add / pair devices"], ["sessions.monitor", "Watch live"], ["sessions.manage", "Start sessions"]] },
  { label: "Enquiries", items: [["enquiries.read", "View"], ["enquiries.manage", "Add / edit"], ["enquiries.view_id", "See full Aadhaar"]] },
  { label: "Search & reports", items: [["search.use", "Advanced search"], ["reports.read", "Reports"]] },
  { label: "Users & roles", items: [["users.read", "View users"], ["users.manage", "Manage users"], ["roles.read", "View roles"], ["roles.manage", "Manage roles"]] },
  { label: "Audit & settings", items: [["audit.read", "Audit logs"], ["settings.manage", "Settings"]] },
  { label: "Imports & documents", items: [["imports.manage", "Imports"], ["documents.read", "View documents"], ["documents.manage", "Manage documents"]] },
];

/** Permissions that only make sense together: ticking the key also ticks everything listed. */
export const REQUIRES = {
  "students.manage": ["students.read"], "admissions.manage": ["admissions.read"], "courses.manage": ["courses.read"], "batches.manage": ["batches.read"],
  "registrations.manage": ["registrations.read"], "registrations.verify": ["registrations.read"], "payments.manage": ["payments.read"], "payments.refund": ["payments.manage"],
  "feedback.manage": ["feedback.read"], "forms.manage": ["forms.read"], "devices.manage": ["devices.read"], "sessions.manage": ["sessions.monitor"],
  "enquiries.manage": ["enquiries.read"], "enquiries.view_id": ["enquiries.read"], "users.manage": ["users.read"], "roles.manage": ["roles.read"], "documents.manage": ["documents.read"],
  // pages that list admissions also need students, courses and batches
  "admissions.read": ["students.read", "courses.read", "batches.read"],
  "payments.read": ["admissions.read"], "registrations.read": ["admissions.read"], "feedback.read": ["admissions.read"], "devices.read": ["admissions.read"],
  "sessions.monitor": ["devices.read", "registrations.read"],
};

const SALES = ["dashboard.read", "students.read", "students.manage", "admissions.read", "admissions.manage", "courses.read", "batches.read", "registrations.read", "registrations.manage", "payments.read", "feedback.read", "search.use"];

export const PRESETS = [
  { label: "Sales executive", permissions: SALES },
  { label: "Front desk", permissions: [...SALES, "payments.manage", "feedback.manage", "devices.read", "sessions.monitor", "sessions.manage"] },
  { label: "Accounts", permissions: ["dashboard.read", "students.read", "admissions.read", "courses.read", "batches.read", "payments.read", "payments.manage", "payments.refund", "reports.read", "search.use"] },
  { label: "Manager", permissions: PERMISSION_GROUPS.flatMap((group) => group.items.map(([key]) => key)).filter((key) => !/^(users|roles)\./.test(key) && !["settings.manage", "imports.manage", "documents.read", "documents.manage"].includes(key)) },
  { label: "View only", permissions: PERMISSION_GROUPS.flatMap((group) => group.items.map(([key]) => key)).filter((key) => /\.(read|use|monitor)$/.test(key) && !/^(users|roles)\./.test(key)) },
];

/** Applies the dependency rules: add everything a permission needs (repeatedly, since requirements chain). */
export function withRequirements(list) {
  const result = new Set(list);
  let changed = true;
  while (changed) { changed = false; for (const key of [...result]) for (const needed of REQUIRES[key] || []) if (!result.has(needed)) { result.add(needed); changed = true; } }
  return result;
}

/** Removes a permission and everything that depends on it. */
export function withoutDependents(list, removed) {
  const result = new Set(list); result.delete(removed);
  let changed = true;
  while (changed) { changed = false; for (const key of [...result]) if ((REQUIRES[key] || []).some((needed) => !result.has(needed))) { result.delete(key); changed = true; } }
  return result;
}
