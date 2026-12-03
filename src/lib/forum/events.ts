import type { ForumEventViewModel } from "@/lib/api/modules/groups/types";

const IST = "Asia/Kolkata";
const dayFormat = new Intl.DateTimeFormat("en-IN", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: IST });
const timeFormat = new Intl.DateTimeFormat("en-IN", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: IST });
const monthFormat = new Intl.DateTimeFormat("en-IN", { month: "short", timeZone: IST });
const dateFormat = new Intl.DateTimeFormat("en-IN", { day: "numeric", timeZone: IST });
const dayKeyFormat = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", day: "2-digit", timeZone: IST });

export type EventPhase = "cancelled" | "ended" | "live" | "upcoming";

/** "Sat, 20 Dec 2026 · 6:00 pm – 7:30 pm" (IST; end date shown if another day). */
export function formatEventWhen(startAt: string, endAt: string | null): string {
  const start = new Date(startAt);
  if (Number.isNaN(start.getTime())) return "";
  const head = `${dayFormat.format(start)} · ${timeFormat.format(start)}`;
  if (!endAt) return head;
  const end = new Date(endAt);
  if (Number.isNaN(end.getTime())) return head;
  return dayKeyFormat.format(start) === dayKeyFormat.format(end)
    ? `${head} – ${timeFormat.format(end)}`
    : `${head} – ${dayFormat.format(end)} · ${timeFormat.format(end)}`;
}

/** Calendar tile: { month: "DEC", day: "20" }. */
export function eventDateTile(startAt: string): { month: string; day: string } {
  const start = new Date(startAt);
  if (Number.isNaN(start.getTime())) return { month: "", day: "" };
  return { month: monthFormat.format(start).toUpperCase(), day: dateFormat.format(start) };
}

/** Answers close at the end time, or at the start when there is no end. */
export function eventClosesAt(event: Pick<ForumEventViewModel, "startAt" | "endAt">): number {
  return Date.parse(event.endAt ?? event.startAt);
}

export function eventPhase(
  event: Pick<ForumEventViewModel, "status" | "startAt" | "endAt">,
  now: number | null
): EventPhase {
  if (event.status === "cancelled") return "cancelled";
  if (now == null) return "upcoming";
  if (now >= eventClosesAt(event)) return "ended";
  return now >= Date.parse(event.startAt) ? "live" : "upcoming";
}

/** "in 2 days", "in 3 h", "in 12 min", "now". */
export function formatStartsIn(startAt: string, now: number): string {
  const diff = Date.parse(startAt) - now;
  if (diff <= 0) return "now";
  const minutes = Math.round(diff / 60000);
  if (minutes < 60) return `in ${Math.max(1, minutes)} min`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `in ${hours} h`;
  const days = Math.round(hours / 24);
  return `in ${days} day${days === 1 ? "" : "s"}`;
}
