"use client";

import { useEffect, useRef } from "react";

export function useAutoRefresh(refresh, delay = 5000) {
  const refreshRef = useRef(refresh);
  useEffect(() => { refreshRef.current = refresh; }, [refresh]);

  useEffect(() => {
    let running = false;
    const update = async () => {
      if (document.visibilityState !== "visible" || running) return;
      running = true;
      try { await refreshRef.current(); } catch { /* Keep the current data until the next refresh. */ }
      finally { running = false; }
    };
    const timer = window.setInterval(update, delay);
    document.addEventListener("visibilitychange", update);
    return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", update); };
  }, [delay]);
}
