"use client";

import { useEffect, useId, useState, useSyncExternalStore } from "react";
import { Flag, Loader2, X } from "lucide-react";
import { toast } from "sonner";

import type { ReportReasonViewModel } from "@/lib/api/modules/groups/types";
import { fetchAuthed } from "@/lib/auth/session-expired";
import { cn } from "@/lib/utils";

const MAX_REMARK = 500;
const STORAGE_KEY = "rodha:forum-reported";

// ── Reported messages (this browser session) ──────────────────────────────
// The API accepts repeat reports of the same message; hide the action once
// a message is reported so one person can't flood the moderators.

const listeners = new Set<() => void>();
let reportedCache: Set<number> | null = null;

function readReported(): Set<number> {
  if (reportedCache) return reportedCache;
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    reportedCache = new Set((raw ? (JSON.parse(raw) as number[]) : []).filter(Number.isFinite));
  } catch {
    reportedCache = new Set();
  }
  return reportedCache;
}

function markReported(messageId: number): void {
  const next = new Set(readReported());
  next.add(messageId);
  reportedCache = next;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify([...next]));
  } catch {
    // Private mode: keep it in memory only.
  }
  listeners.forEach((listener) => listener());
}

const EMPTY: ReadonlySet<number> = new Set();

/** Ids of messages this user reported in this session. */
export function useReportedMessages(): ReadonlySet<number> {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    readReported,
    () => EMPTY
  );
}

// ── Reasons (loaded once per page) ────────────────────────────────────────

let reasonsPromise: Promise<ReportReasonViewModel[]> | null = null;
function loadReasons(): Promise<ReportReasonViewModel[]> {
  reasonsPromise ??= fetchAuthed("/api/discussion-forum/report-reasons", { cache: "no-store" })
    .then(async (response) => {
      const body = (await response.json().catch(() => null)) as
        | { ok?: boolean; error?: string; data?: ReportReasonViewModel[] }
        | null;
      if (!response.ok || !body?.ok || !Array.isArray(body.data)) {
        throw new Error(body?.error || "Couldn't load report reasons.");
      }
      return body.data;
    })
    .catch((error: unknown) => {
      reasonsPromise = null;
      throw error;
    });
  return reasonsPromise;
}

type ForumReportDialogProps = {
  /** Message to report; `null` keeps the dialog closed. */
  messageId: number | null;
  /** e.g. "message", "post", "reply" (used in the copy). */
  noun?: string;
  onClose: () => void;
};

/**
 * Report a chat message, channel post or forum reply:
 * `GET /api/discussion-forum/report-reasons`, then
 * `POST /api/discussion-forum/messages/:id/report` `{ report_reason_id, remark? }`.
 */
export function ForumReportDialog({ messageId, noun = "message", onClose }: ForumReportDialogProps) {
  const titleId = useId();
  const open = messageId != null;
  const [reasons, setReasons] = useState<ReportReasonViewModel[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reasonId, setReasonId] = useState<number | null>(null);
  const [remark, setRemark] = useState("");
  const [sending, setSending] = useState(false);
  const [shownFor, setShownFor] = useState<number | null>(null);

  // Fresh form for each message (render-time sync).
  if (messageId !== shownFor) {
    setShownFor(messageId);
    setReasonId(null);
    setRemark("");
  }

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    loadReasons()
      .then((list) => {
        if (cancelled) return;
        setReasons(list);
        setLoadError(list.length ? null : "No report reasons are set up yet.");
      })
      .catch((error: unknown) => {
        if (!cancelled) setLoadError(error instanceof Error ? error.message : "Couldn't load report reasons.");
      });
    return () => {
      cancelled = true;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !sending) onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose, sending]);

  if (!open) return null;

  const submit = async () => {
    if (reasonId == null || sending) return;
    try {
      setSending(true);
      const response = await fetchAuthed(`/api/discussion-forum/messages/${messageId}/report`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ report_reason_id: reasonId, remark: remark.trim() || undefined }),
      });
      const body = (await response.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!response.ok || !body?.ok) throw new Error(body?.error || "Unable to send the report.");
      markReported(messageId);
      toast.success("Thanks for reporting. Our team will review it.");
      onClose();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to send the report.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-3 sm:p-4">
      <button
        type="button"
        className="absolute inset-0 bg-black/50"
        aria-label="Close"
        tabIndex={-1}
        onClick={() => !sending && onClose()}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-xl bg-white shadow-2xl"
      >
        <header className="flex items-center justify-between gap-3 border-b border-neutral-100 px-5 py-3.5">
          <h2 id={titleId} className="inline-flex items-center gap-2 text-body font-bold text-neutral-900">
            <Flag className="size-4 text-red-500" aria-hidden />
            Report this {noun}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={sending}
            className="inline-flex size-8 items-center justify-center rounded-lg text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900"
            aria-label="Close"
          >
            <X className="size-4" aria-hidden />
          </button>
        </header>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <p className="text-body-sm text-neutral-600">
            Tell us what&apos;s wrong. Reports are private: the author isn&apos;t told who reported it.
          </p>

          {loadError ? (
            <p className="rounded-lg bg-red-50 px-3 py-2.5 text-caption text-red-700">{loadError}</p>
          ) : !reasons ? (
            <p className="flex items-center gap-2 text-caption text-neutral-500">
              <Loader2 className="size-4 animate-spin text-orange-500" aria-hidden />
              Loading reasons…
            </p>
          ) : (
            <fieldset>
              <legend className="mb-2 text-caption font-semibold text-neutral-700">Reason</legend>
              <div className="space-y-1.5">
                {reasons.map((reason) => (
                  <label
                    key={reason.id}
                    className={cn(
                      "flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2.5 transition-colors",
                      reasonId === reason.id
                        ? "border-orange-400 bg-orange-50"
                        : "border-neutral-200 hover:border-orange-200 hover:bg-orange-50/40"
                    )}
                  >
                    <input
                      type="radio"
                      name="report-reason"
                      value={reason.id}
                      checked={reasonId === reason.id}
                      onChange={() => setReasonId(reason.id)}
                      className="mt-0.5 size-4 accent-orange-500"
                    />
                    <span className="min-w-0">
                      <span className="block text-body-sm font-medium text-neutral-900">{reason.label}</span>
                      {reason.description ? (
                        <span className="mt-0.5 block text-caption text-neutral-500">{reason.description}</span>
                      ) : null}
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          <label className="block">
            <span className="mb-1.5 block text-caption font-semibold text-neutral-700">
              Details <span className="font-normal text-neutral-500">(optional)</span>
            </span>
            <textarea
              value={remark}
              onChange={(event) => setRemark(event.target.value.slice(0, MAX_REMARK))}
              rows={3}
              placeholder="Anything that helps us review it"
              className="w-full resize-y rounded-lg border border-neutral-200 px-3 py-2 text-body-sm text-neutral-900 placeholder:text-neutral-400 focus:border-orange-400 focus:outline-none focus:ring-2 focus:ring-orange-100"
            />
            <span className="mt-1 block text-right text-[11px] tabular-nums text-neutral-400">
              {remark.length}/{MAX_REMARK}
            </span>
          </label>
        </div>

        <footer className="flex justify-end gap-2 border-t border-neutral-100 px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            disabled={sending}
            className="h-9 rounded-lg border border-neutral-300 bg-white px-4 text-body-sm font-semibold text-neutral-700 transition-colors hover:bg-neutral-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => void submit()}
            disabled={reasonId == null || sending}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-red-600 px-4 text-body-sm font-semibold text-white transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {sending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Flag className="size-4" aria-hidden />}
            Report
          </button>
        </footer>
      </div>
    </div>
  );
}
