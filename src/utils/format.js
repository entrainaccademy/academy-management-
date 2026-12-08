const dateFormatter = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
const longDateFormatter = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });

export function formatDate(value) { return dateFormatter.format(new Date(value)); }
export function formatLongDate(value) { return longDateFormatter.format(new Date(value)); }

/** Batch names are generated as "<course> — <start date>". Where the date is shown separately, drop it from the name. */
export function batchTitle(name) { return String(name || "").replace(/\s+[—-]\s+\d{1,2}\s+[A-Za-z]{3,9}\s+\d{4}$/, ""); }

export function titleCase(value) { return String(value || "").toLowerCase().replace(/(^|[\s(/-])([a-z])/g, (match, lead, letter) => lead + letter.toUpperCase()); }
