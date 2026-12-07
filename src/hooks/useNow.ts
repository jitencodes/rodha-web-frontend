"use client";

import { useSyncExternalStore } from "react";

/**
 * Current time, refreshed every `stepMs` (rounded to the step so the value is
 * stable between renders). `null` on the server and during hydration, so
 * time-based labels never cause a hydration mismatch.
 */
export function useNow(stepMs = 30_000): number | null {
  return useSyncExternalStore(
    (onChange) => {
      const id = window.setInterval(onChange, stepMs);
      return () => window.clearInterval(id);
    },
    () => Math.floor(Date.now() / stepMs) * stepMs,
    () => null
  );
}
