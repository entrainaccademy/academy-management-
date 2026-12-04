const dateFormatter = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
const longDateFormatter = new Intl.DateTimeFormat("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });

export function formatDate(value) { return dateFormatter.format(new Date(value)); }
export function formatLongDate(value) { return longDateFormatter.format(new Date(value)); }
