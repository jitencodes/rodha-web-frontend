"use client";

import { useCallback, useEffect, useState } from "react";

import type { ReactionMasterItem } from "@/lib/api/modules/groups/types";
import { fetchAuthed } from "@/lib/auth/session-expired";

type ApiResult = {
  ok: boolean;
  data?: ReactionMasterItem[];
  error?: string;
};

/**
 * Loads the active reaction picker once (master-driven).
 * Call with `enabled` when the user can react (logged in / not archived).
 */
export function useForumReactions(enabled = true) {
  const [items, setItems] = useState<ReactionMasterItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);

  const reload = useCallback(async () => {
    if (!enabled) {
      setItems([]);
      setLoaded(false);
      return;
    }
    setLoading(true);
    try {
      const res = await fetchAuthed("/api/discussion-forum/reactions");
      const body = (await res.json().catch(() => null)) as ApiResult | null;
      if (res.ok && body?.ok && Array.isArray(body.data)) {
        setItems(body.data);
        setLoaded(true);
      }
    } catch {
      // Soft-fail: chips still show from message counts.
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  useEffect(() => {
    void reload();
  }, [reload]);

  return { items, loading, loaded, reload };
}
