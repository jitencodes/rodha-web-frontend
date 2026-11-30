"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Archive, Loader2, Megaphone, UserPlus, Users } from "lucide-react";
import { toast } from "sonner";

import { fetchAuthed } from "@/lib/auth/session-expired";
import { forumSpaceListPath, type ForumSpaceKind } from "@/lib/forum/paths";

type ForumSpaceJoinCardProps = {
  groupId: number;
  groupName: string;
  kind: ForumSpaceKind;
  isArchived: boolean;
};

/** Invite-link landing for a non-member: join, then the page reloads as the chat. */
export function ForumSpaceJoinCard({ groupId, groupName, kind, isArchived }: ForumSpaceJoinCardProps) {
  const router = useRouter();
  const [joining, setJoining] = useState(false);
  const isChannel = kind === "channel";
  const noun = isChannel ? "channel" : "study group";
  const Icon = isChannel ? Megaphone : Users;

  const join = async () => {
    try {
      setJoining(true);
      const response = await fetchAuthed(`/api/discussion-forum/groups/${groupId}/join`, {
        method: "POST",
      });
      const body = (await response.json().catch(() => null)) as { ok?: boolean; error?: string } | null;
      if (!response.ok || !body?.ok) {
        throw new Error(body?.error || `Unable to join this ${noun}.`);
      }
      toast.success(`You joined ${groupName}.`);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : `Unable to join this ${noun}.`);
      setJoining(false);
    }
  };

  return (
    <div className="mx-auto mt-6 max-w-md rounded-xl border border-orange-100 bg-white px-6 py-8 text-center shadow-sm">
      <span className="mx-auto inline-flex size-14 items-center justify-center rounded-2xl bg-orange-100 text-orange-600">
        <Icon className="size-7" aria-hidden />
      </span>
      <h1 className="mt-4 text-h4 font-bold text-neutral-900">{groupName}</h1>
      {isArchived ? (
        <>
          <p className="mt-2 inline-flex items-center gap-1.5 text-body-sm text-neutral-600">
            <Archive className="size-4" aria-hidden />
            This {noun} is archived and isn&apos;t accepting new members.
          </p>
          <div className="mt-5">
            <Link
              href={forumSpaceListPath(kind)}
              className="inline-flex h-10 items-center rounded-lg border border-neutral-300 px-4 text-body-sm font-medium text-neutral-700 transition-colors hover:border-orange-400 hover:text-orange-600"
            >
              Back to {isChannel ? "channels" : "study groups"}
            </Link>
          </div>
        </>
      ) : (
        <>
          <p className="mt-2 text-body-sm text-neutral-600">
            You&apos;ve been invited to this {noun}. Join to{" "}
            {isChannel ? "get its announcements" : "chat with its members and mentors"}.
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => void join()}
              disabled={joining}
              className="btn-primary inline-flex h-10 items-center gap-2 rounded-lg px-5 text-body-sm font-semibold disabled:opacity-60"
            >
              {joining ? (
                <Loader2 className="size-4 animate-spin" aria-hidden />
              ) : (
                <UserPlus className="size-4" aria-hidden />
              )}
              {joining ? "Joining…" : `Join ${noun}`}
            </button>
            <Link
              href={forumSpaceListPath(kind)}
              className="inline-flex h-10 items-center rounded-lg border border-neutral-300 px-4 text-body-sm font-medium text-neutral-700 transition-colors hover:border-orange-400 hover:text-orange-600"
            >
              Not now
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
