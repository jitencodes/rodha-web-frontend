"use client";

import { useEffect } from "react";
import { setMetaUserData } from "@/components/providers/MetaPixel";
import type { AuthUserViewModel } from "@/lib/api/modules/auth/types";
import { customerFromAuthUser } from "@/lib/tracking/meta-user";

/** Loads the logged-in profile and attaches it to later pixel events. */
export function MetaUserSync() {
  useEffect(() => {
    let cancelled = false;
    void fetch("/api/auth/me", { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) return;
        const data = (await res.json().catch(() => null)) as {
          ok?: boolean;
          user?: AuthUserViewModel;
        } | null;
        if (cancelled || !data?.ok || !data.user) return;
        setMetaUserData(customerFromAuthUser(data.user));
      })
      .catch(() => {
        // Logged out or network: leave the pixel anonymous.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return null;
}
