"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Bell, Loader2 } from "lucide-react";

import type { NotificationViewModel } from "@/lib/api/modules/notifications/types";
import { formatForumRelativeTime } from "@/lib/forum/format";
import { fetchAuthed, isUnauthorizedStatus } from "@/lib/auth/session-expired";
import { cn } from "@/lib/utils";

type ListResponse = {
  ok?: boolean;
  items?: NotificationViewModel[];
  error?: string;
};

type AccountNotificationsDropdownProps = {
  /** Local unread hint (e.g. from a foreground FCM message). Cleared on open. */
  hasUnreadHint?: boolean;
  onOpened?: () => void;
};

export function AccountNotificationsDropdown({
  hasUnreadHint = false,
  onOpened,
}: AccountNotificationsDropdownProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<NotificationViewModel[] | null>(null);
  const [dot, setDot] = useState(hasUnreadHint);

  useEffect(() => {
    if (hasUnreadHint) setDot(true);
  }, [hasUnreadHint]);

  useEffect(() => {
    if (!open) return;
    function onPointer(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAuthed("/api/account/notifications?page=1&limit=20", {
        cache: "no-store",
      });
      if (isUnauthorizedStatus(res.status)) return;
      const body = (await res.json().catch(() => null)) as ListResponse | null;
      if (!res.ok || !body?.ok) {
        throw new Error(body?.error || "Unable to load notifications.");
      }
      setItems(Array.isArray(body.items) ? body.items : []);
      setDot(false);
      onOpened?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load notifications.");
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [onOpened]);

  useEffect(() => {
    if (!open) return;
    void load();
  }, [open, load]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        className="relative inline-flex size-10 items-center justify-center rounded-[var(--account-radius)] text-[var(--account-text)] hover:bg-[var(--account-nav-hover)]"
        aria-label="Notifications"
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={() => setOpen((v) => !v)}
      >
        <Bell className="size-5" strokeWidth={1.75} />
        {dot ? (
          <span className="absolute top-2.5 right-2.5 size-2 rounded-full bg-[var(--account-accent)]" />
        ) : null}
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label="Notifications"
          className="absolute top-full right-0 z-50 mt-2 flex w-[min(22rem,calc(100vw-2rem))] max-h-[min(28rem,70vh)] flex-col overflow-hidden rounded-[var(--account-radius)] border border-[var(--account-border)] bg-[var(--account-surface)] shadow-[var(--account-shadow)]"
        >
          <div className="flex items-center justify-between border-b border-[var(--account-border)] px-3 py-2.5">
            <p className="text-[13px] font-semibold text-[var(--account-text)]">
              Notifications
            </p>
            {loading ? (
              <Loader2
                className="size-3.5 animate-spin text-[var(--account-text-muted)]"
                aria-hidden
              />
            ) : null}
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {error ? (
              <div className="space-y-2 px-3 py-4 text-center">
                <p className="text-[12px] text-[var(--account-text-muted)]">{error}</p>
                <button
                  type="button"
                  onClick={() => void load()}
                  className="text-[12px] font-semibold text-[var(--account-accent)] hover:underline"
                >
                  Try again
                </button>
              </div>
            ) : loading && items == null ? (
              <div className="space-y-2 p-3" aria-hidden>
                {[0, 1, 2].map((row) => (
                  <div
                    key={row}
                    className="h-14 animate-pulse rounded-[var(--account-radius)] bg-[var(--account-nav-hover)]"
                  />
                ))}
              </div>
            ) : items && items.length === 0 ? (
              <p className="px-3 py-8 text-center text-[13px] text-[var(--account-text-muted)]">
                No notifications yet.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--account-border)]">
                {(items ?? []).map((item) => (
                  <li key={item.id}>
                    <div
                      className={cn(
                        "px-3 py-2.5",
                        !item.seen && "bg-[var(--account-nav-active-bg)]"
                      )}
                    >
                      <p className="text-[13px] font-medium text-[var(--account-text)]">
                        {item.title}
                      </p>
                      {item.description ? (
                        <p className="mt-0.5 line-clamp-2 text-[12px] leading-snug text-[var(--account-text-muted)]">
                          {item.description}
                        </p>
                      ) : null}
                      {item.createdAt ? (
                        <p className="mt-1 text-[11px] text-[var(--account-text-muted)]">
                          {formatForumRelativeTime(item.createdAt)}
                        </p>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
