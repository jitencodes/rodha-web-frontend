"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";

import { AUTH_LOGGED_IN_COOKIE_NAME } from "@/lib/auth/session-cookie";
import { isFirebaseConfigured } from "@/lib/firebase/config";
import {
  clearCachedFcmToken,
  getFcmRegistrationToken,
  readCachedFcmToken,
  subscribeForegroundMessages,
} from "@/lib/firebase/messaging";

function isLoggedIn(): boolean {
  if (typeof document === "undefined") return false;
  return document.cookie
    .split(";")
    .some((part) => part.trim().startsWith(`${AUTH_LOGGED_IN_COOKIE_NAME}=1`));
}

async function syncTokenWithBackend(token: string): Promise<void> {
  try {
    await fetch("/api/account/fcm-token", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token, platform: "web" }),
    });
  } catch {
    // Backend may be pending; token stays cached locally.
  }
}

/**
 * Obtains an FCM token for logged-in students when Firebase env is set.
 * Safe no-op when credentials are missing or the browser blocks notifications.
 */
export function FcmProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const lastSynced = useRef<string | null>(null);

  useEffect(() => {
    if (!isFirebaseConfigured()) return;
    if (!isLoggedIn()) {
      clearCachedFcmToken();
      lastSynced.current = null;
      return;
    }

    let cancelled = false;

    void (async () => {
      const token = await getFcmRegistrationToken();
      if (cancelled || !token) return;
      if (lastSynced.current === token) return;
      lastSynced.current = token;
      await syncTokenWithBackend(token);
    })();

    return () => {
      cancelled = true;
    };
  }, [pathname]);

  useEffect(() => {
    if (!isFirebaseConfigured() || !isLoggedIn()) return;

    let unsubscribe: (() => void) | undefined;
    let cancelled = false;

    void (async () => {
      unsubscribe = await subscribeForegroundMessages((payload) => {
        if (cancelled) return;
        if (process.env.NODE_ENV === "development") {
          console.info("[fcm] foreground message", payload);
        }
      });
    })();

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [pathname]);

  useEffect(() => {
    // Warm cache read so a later sync can skip getToken when unchanged.
    if (isFirebaseConfigured() && isLoggedIn()) {
      void readCachedFcmToken();
    }
  }, []);

  return children;
}
