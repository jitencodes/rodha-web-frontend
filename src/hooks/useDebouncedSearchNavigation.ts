"use client";

import { useCallback, useEffect, useRef, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";

import { setForumSearchPending } from "@/lib/forum/search-pending";

const DEFAULT_DELAY_MS = 250;

/** `action?q=…&extra…` — empty values are left out. */
export function buildSearchHref(
  action: string,
  query: string,
  extra?: Record<string, string>
): string {
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(extra ?? {})) {
    if (value) params.set(name, value);
  }
  const q = query.trim();
  if (q) params.set("q", q);
  const qs = params.toString();
  return qs ? `${action}?${qs}` : action;
}

/**
 * Search-as-you-type for GET search pages: navigates to `action?q=…` after
 * the user stops typing. Replaces the history entry while already on the
 * results page (no entry per keystroke); pushes when it leaves the page.
 *
 * Feels instant: the shared pending flag goes on at the first keystroke (the
 * results list shows a shimmer) and goes off when the new results rendered
 * (the navigation runs in a transition).
 */
export function useDebouncedSearchNavigation(delayMs = DEFAULT_DELAY_MS) {
  const router = useRouter();
  const pathname = usePathname();
  const [isNavigating, startTransition] = useTransition();
  const timerRef = useRef<number | null>(null);
  const navigatedRef = useRef(false);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  /** Drop a scheduled search (e.g. the text is back to the current query). */
  const cancel = useCallback(() => {
    clearTimer();
    if (!navigatedRef.current) setForumSearchPending(false);
  }, [clearTimer]);

  const navigate = useCallback(
    (href: string, action: string) => {
      clearTimer();
      setForumSearchPending(true);
      navigatedRef.current = true;
      startTransition(() => {
        if (pathname === action) router.replace(href, { scroll: false });
        else router.push(href);
      });
    },
    [clearTimer, pathname, router]
  );

  const schedule = useCallback(
    (href: string, action: string) => {
      clearTimer();
      setForumSearchPending(true);
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        navigate(href, action);
      }, delayMs);
    },
    [clearTimer, delayMs, navigate]
  );

  // The transition ends once the new page (results) has rendered.
  useEffect(() => {
    if (isNavigating || !navigatedRef.current || timerRef.current !== null) return;
    navigatedRef.current = false;
    setForumSearchPending(false);
  }, [isNavigating]);

  useEffect(
    () => () => {
      clearTimer();
      setForumSearchPending(false);
    },
    [clearTimer]
  );

  return { schedule, navigate, cancel };
}
