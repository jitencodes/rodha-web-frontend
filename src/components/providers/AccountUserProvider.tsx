"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useAtomValue, useSetAtom } from "jotai";
import { useHydrateAtoms } from "jotai/utils";
import { userHasState } from "@/lib/api/modules/auth/mapper";
import type { AuthUserViewModel } from "@/lib/api/modules/auth/types";
import { detectCurrentState } from "@/lib/geo/detect-current-state";
import { getGoogleMapsApiKey } from "@/lib/constants";
import { setMetaUserData } from "@/components/providers/MetaPixel";
import { detectedLocationAtom, userAtom } from "@/lib/store/user";
import { customerFromAuthUser } from "@/lib/tracking/meta-user";

function HydrateUser({
  user,
  children,
}: {
  user: AuthUserViewModel | null;
  children: ReactNode;
}) {
  const setUser = useSetAtom(userAtom);

  useEffect(() => {
    setUser(user);
    if (user) setMetaUserData(customerFromAuthUser(user));
  }, [user, setUser]);

  return <>{children}</>;
}

function DetectCurrentState() {
  const user = useAtomValue(userAtom);
  const setDetected = useSetAtom(detectedLocationAtom);
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    if (!getGoogleMapsApiKey()) return;
    if (!user || userHasState(user)) return;
    started.current = true;
    void detectCurrentState().then((location) => {
      if (location) setDetected(location);
    });
  }, [user, setDetected]);

  return null;
}

/**
 * Seeds `userAtom` from `/auth/me` into the surrounding Jotai store.
 *
 * Renders inside `WebsiteStoreProvider` and must NOT mount its own
 * `<Provider>`: a nested store shadows `categoriesAtom` /
 * `selectedWebsiteCategoryIdAtom`, which hid the account ExamSwitcher and
 * pinned the selected category to the default.
 */
export function AccountUserProvider({
  user,
  children,
}: {
  user: AuthUserViewModel | null;
  children: ReactNode;
}) {
  useHydrateAtoms([[userAtom, user]]);

  return (
    <HydrateUser user={user}>
      <DetectCurrentState />
      {children}
    </HydrateUser>
  );
}
