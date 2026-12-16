"use client";

import { useEffect, useRef } from "react";

import {
  AUTH_LOGGED_IN_COOKIE_NAME,
  AUTH_SESSION_EXP_COOKIE_NAME,
} from "@/lib/auth/session-cookie";
import { expireSessionClient } from "@/lib/auth/session-expired";

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(
    new RegExp(`(?:^|;\\s*)${name}=([^;]*)`)
  );
  return match?.[1] ? decodeURIComponent(match[1]) : null;
}

function readSessionExpUnix(): number | null {
  const raw = readCookie(AUTH_SESSION_EXP_COOKIE_NAME);
  if (!raw) return null;
  const exp = Number.parseInt(raw, 10);
  return Number.isFinite(exp) && exp > 0 ? exp : null;
}

function isLoggedInFlag(): boolean {
  return readCookie(AUTH_LOGGED_IN_COOKIE_NAME) === "1";
}

/**
 * Auto-logout when the backend JWT `exp` elapses.
 * Cookie max-age and this timer both follow JWT exp — no hardcoded FE TTL.
 */
export function SessionExpiryWatcher() {
  const firingRef = useRef(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;
    let cancelled = false;

    async function logoutNow() {
      if (firingRef.current || cancelled) return;
      if (!isLoggedInFlag()) return;
      firingRef.current = true;
      try {
        await expireSessionClient(
          `${window.location.pathname}${window.location.search}`
        );
      } catch {
        firingRef.current = false;
      }
    }

    function schedule() {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }

      if (!isLoggedInFlag()) return;

      const exp = readSessionExpUnix();
      if (exp == null) {
        // No readable exp cookie (legacy session / partial Set-Cookie). Keep the
        // session; API 401/403 still clears it via require-student / fetchAuthed.
        return;
      }

      const msLeft = exp * 1000 - Date.now();
      if (msLeft <= 0) {
        void logoutNow();
        return;
      }

      // setTimeout is capped ~24.8d in some browsers; re-check near the end.
      const delay = Math.min(msLeft, 2_147_483_647);
      timer = setTimeout(() => {
        const remaining = exp * 1000 - Date.now();
        if (remaining <= 0) {
          void logoutNow();
          return;
        }
        schedule();
      }, delay);
    }

    schedule();

    function onVisibility() {
      if (document.visibilityState === "visible") schedule();
    }

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("focus", schedule);

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("focus", schedule);
    };
  }, []);

  return null;
}
