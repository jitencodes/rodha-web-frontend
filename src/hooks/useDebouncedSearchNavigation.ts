"use client";

import { useCallback, useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";

const DEFAULT_DELAY_MS = 400;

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
 */
export function useDebouncedSearchNavigation(delayMs = DEFAULT_DELAY_MS) {
  const router = useRouter();
  const pathname = usePathname();
  const timerRef = useRef<number | null>(null);

  const cancel = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const navigate = useCallback(
    (href: string, action: string) => {
      cancel();
      if (pathname === action) router.replace(href, { scroll: false });
      else router.push(href);
    },
    [cancel, pathname, router]
  );

  const schedule = useCallback(
    (href: string, action: string) => {
      cancel();
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        navigate(href, action);
      }, delayMs);
    },
    [cancel, delayMs, navigate]
  );

  useEffect(() => cancel, [cancel]);

  return { schedule, navigate, cancel };
}
