import { LOGO_PATH } from "@/constants/branding";

/** The Entrain Academy logo as HTML for print windows. `height` is in px. */
export function logoHtml(height = 56, path = LOGO_PATH, margin = "0 0 14px") {
  return `<img src="${window.location.origin}${path}" alt="Entrain Academy" style="display:block;height:${height}px;width:auto;margin:${margin}">`;
}
