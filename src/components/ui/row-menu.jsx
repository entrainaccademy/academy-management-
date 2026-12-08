"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { MoreHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";

/** "⋯" button with a dropdown of row actions. items: [{ label, onClick, danger, disabled, hidden }]. Renders in a portal so table scrolling never clips it. */
export function RowMenu({ items, label = "More actions" }) {
  const visible = items.filter((item) => item && !item.hidden);
  const [spot, setSpot] = useState(null);
  const button = useRef(null);

  useEffect(() => {
    if (!spot) return undefined;
    const close = () => setSpot(null);
    const onKey = (event) => { if (event.key === "Escape") close(); };
    window.addEventListener("scroll", close, true); window.addEventListener("resize", close); window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("scroll", close, true); window.removeEventListener("resize", close); window.removeEventListener("keydown", onKey); };
  }, [spot]);

  if (!visible.length) return null;
  const toggle = () => {
    if (spot) { setSpot(null); return; }
    const rect = button.current.getBoundingClientRect();
    const height = visible.length * 38 + 16;
    const up = rect.bottom + height > window.innerHeight - 8;
    setSpot({ right: window.innerWidth - rect.right, top: up ? undefined : rect.bottom + 6, bottom: up ? window.innerHeight - rect.top + 6 : undefined });
  };

  return (
    <>
      <button ref={button} type="button" title={label} aria-label={label} aria-expanded={!!spot} onClick={toggle} className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-stone-300 bg-white text-stone-600 transition-colors hover:bg-stone-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"><MoreHorizontal size={16} aria-hidden="true" /></button>
      {spot && createPortal(
        <>
          <div className="fixed inset-0 z-[60]" onClick={() => setSpot(null)} />
          <div role="menu" style={{ right: spot.right, top: spot.top, bottom: spot.bottom }} className="fixed z-[61] min-w-48 rounded-xl border border-stone-200 bg-white p-1.5 shadow-lg">
            {visible.map((item) => <button key={item.label} type="button" role="menuitem" disabled={item.disabled} onClick={() => { setSpot(null); item.onClick(); }} className={cn("block w-full rounded-md px-3 py-2 text-left text-sm hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-50", item.danger ? "text-red-700 hover:bg-red-50" : "text-stone-700")}>{item.label}</button>)}
          </div>
        </>, document.body)}
    </>
  );
}
