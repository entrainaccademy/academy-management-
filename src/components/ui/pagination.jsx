"use client";

import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/** Client-side paging: const { rows, controls } = usePaged(items, 10). `resetKey` returns to page 1 when it changes. */
export function usePaged(items, size = 10, resetKey = "") {
  const [state, setState] = useState({ key: resetKey, page: 1 });
  const pages = Math.max(1, Math.ceil(items.length / size));
  const current = Math.min(state.key === resetKey ? state.page : 1, pages);
  const setPage = (page) => setState({ key: resetKey, page });
  const rows = useMemo(() => items.slice((current - 1) * size, current * size), [items, current, size]);
  const from = items.length ? (current - 1) * size + 1 : 0;
  const to = Math.min(items.length, current * size);
  const controls = <PaginationBar from={from} to={to} total={items.length} page={current} pages={pages} onPage={setPage} />;
  return { rows, controls };
}

function pageList(page, pages) {
  if (pages <= 7) return Array.from({ length: pages }, (_, index) => index + 1);
  const list = [1];
  if (page > 3) list.push("…");
  for (let number = Math.max(2, page - 1); number <= Math.min(pages - 1, page + 1); number += 1) list.push(number);
  if (page < pages - 2) list.push("…");
  list.push(pages);
  return list;
}

export function PaginationBar({ from, to, total, page, pages, onPage }) {
  if (!total) return null;
  const arrow = "flex h-9 w-9 items-center justify-center rounded-lg text-stone-500 hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-40";
  return (
    <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 px-5 py-4 text-sm text-stone-500">
      <span>Showing {from} – {to} of {total}</span>
      <div className="flex items-center gap-1">
        <button type="button" aria-label="Previous page" disabled={page <= 1} onClick={() => onPage(page - 1)} className={arrow}><ChevronLeft size={16} /></button>
        {pageList(page, pages).map((entry, index) => entry === "…" ? <span key={`gap-${index}`} className="px-1 text-stone-400">…</span> : <button key={entry} type="button" aria-label={`Page ${entry}`} aria-current={entry === page ? "page" : undefined} onClick={() => onPage(entry)} className={entry === page ? "flex h-9 min-w-9 items-center justify-center rounded-lg bg-primary-soft px-2 font-semibold text-primary" : "flex h-9 min-w-9 items-center justify-center rounded-lg px-2 text-stone-600 hover:bg-stone-100"}>{entry}</button>)}
        <button type="button" aria-label="Next page" disabled={page >= pages} onClick={() => onPage(page + 1)} className={arrow}><ChevronRight size={16} /></button>
      </div>
    </div>
  );
}
