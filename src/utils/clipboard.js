/** Copies text; falls back to a hidden textarea when navigator.clipboard is unavailable (plain-HTTP pages). */
export async function copyText(text) {
  try {
    if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(text); return true; }
  } catch { /* fall through to the legacy path */ }
  const area = document.createElement("textarea");
  area.value = text; area.setAttribute("readonly", ""); area.style.position = "fixed"; area.style.opacity = "0";
  const host = document.querySelector('[role="dialog"]') || document.body;
  host.appendChild(area); area.focus(); area.select(); area.setSelectionRange(0, text.length);
  let copied = false;
  try { copied = document.execCommand("copy"); } catch { copied = false; }
  host.removeChild(area);
  return copied;
}
