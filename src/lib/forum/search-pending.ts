"use client";

import { useSyncExternalStore } from "react";

/**
 * "A forum search is on its way" flag, shared by every search box (header
 * and page) and every results list. Set on the first keystroke so the list
 * shows a shimmer at once; cleared when the new results have rendered.
 */
let pending = false;
const listeners = new Set<() => void>();

export function setForumSearchPending(next: boolean): void {
  if (pending === next) return;
  pending = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useForumSearchPending(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => pending,
    () => false
  );
}
