"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, X } from "lucide-react";

const ToastContext = createContext(null);
let nextId = 1;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [dialog, setDialog] = useState(null);
  const timers = useRef(new Map());

  const dismiss = useCallback((id) => { clearTimeout(timers.current.get(id)); timers.current.delete(id); setToasts((current) => current.filter((item) => item.id !== id)); }, []);
  const push = useCallback((kind, message) => {
    if (!message) return;
    const id = nextId++;
    setToasts((current) => [...current.slice(-3), { id, kind, message }]);
    timers.current.set(id, setTimeout(() => dismiss(id), kind === "error" ? 8000 : 5000));
  }, [dismiss]);
  const confirm = useCallback((options) => new Promise((resolve) => setDialog({ ...options, resolve })), []);
  const answer = (value) => { dialog?.resolve(value); setDialog(null); };

  useEffect(() => { const active = timers.current; return () => active.forEach(clearTimeout); }, []);
  useEffect(() => {
    if (!dialog) return;
    const onKey = (event) => { if (event.key === "Escape") { dialog.resolve(false); setDialog(null); } };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dialog]);

  const api = useMemo(() => ({ success: (message) => push("success", message), error: (message) => push("error", message), confirm }), [push, confirm]);

  return <ToastContext.Provider value={api}>
    {children}
    <div aria-live="polite" className="pointer-events-none fixed right-4 top-4 z-[100] flex w-[min(92vw,380px)] flex-col gap-2">
      {toasts.map((item) => <div key={item.id} role={item.kind === "error" ? "alert" : "status"} className={`pointer-events-auto flex items-start gap-3 rounded-xl border bg-white p-4 text-sm shadow-lg ${item.kind === "error" ? "border-red-200" : "border-emerald-200"}`}>
        {item.kind === "error" ? <AlertCircle size={18} className="mt-0.5 shrink-0 text-red-600" aria-hidden="true" /> : <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-600" aria-hidden="true" />}
        <p className="flex-1 leading-5 text-stone-800">{item.message}</p>
        <button type="button" onClick={() => dismiss(item.id)} aria-label="Dismiss" className="rounded p-0.5 text-stone-400 hover:text-stone-700"><X size={16} /></button>
      </div>)}
    </div>
    {dialog && <div className="fixed inset-0 z-[110] flex items-center justify-center bg-stone-900/40 p-4" onClick={() => answer(false)}>
      <div role="alertdialog" aria-modal="true" aria-labelledby="confirm-title" onClick={(event) => event.stopPropagation()} className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <h2 id="confirm-title" className="text-lg font-semibold text-stone-900">{dialog.title || "Are you sure?"}</h2>
        {dialog.message && <p className="mt-2 text-sm leading-6 text-stone-600">{dialog.message}</p>}
        <div className="mt-6 flex justify-end gap-3">
          <button type="button" onClick={() => answer(false)} className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-stone-700 hover:bg-stone-50">Cancel</button>
          <button type="button" autoFocus onClick={() => answer(true)} className={`rounded-lg px-4 py-2 text-sm font-semibold text-white ${dialog.danger ? "bg-red-600 hover:bg-red-700" : "bg-primary hover:bg-primary-hover"}`}>{dialog.confirmLabel || "Confirm"}</button>
        </div>
      </div>
    </div>}
  </ToastContext.Provider>;
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used inside ToastProvider");
  return context;
}

/** Renders nothing; shows a toast whenever `error` or `notice` changes to a non-empty value. */
export function Notify({ error, notice }) {
  const toast = useToast();
  useEffect(() => { if (error) toast.error(error); }, [error, toast]);
  useEffect(() => { if (notice) toast.success(notice); }, [notice, toast]);
  return null;
}
