"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";

import { FORUM_HOME_PATH } from "@/lib/forum/paths";
import {
  connectRealtime,
  revokeOpenGroupChat,
  setPersonalHandlers,
} from "@/lib/realtime/socket";

/** One Socket.IO connection for the logged-in user, including personal group events. */
export function RealtimeProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const pathnameRef = useRef(pathname);

  useEffect(() => {
    pathnameRef.current = pathname;
  }, [pathname]);

  useEffect(() => {
    // Group lists only render under the forum; elsewhere nothing to refresh.
    const refreshForum = () => {
      if (pathnameRef.current.startsWith(FORUM_HOME_PATH)) router.refresh();
    };
    setPersonalHandlers({
      onUserAdded: refreshForum,
      onUserRemoved: (groupId) => {
        revokeOpenGroupChat(groupId);
        refreshForum();
      },
    });
    return () => setPersonalHandlers(null);
  }, [router]);

  useEffect(() => {
    void connectRealtime();
  }, [pathname]);

  return children;
}
