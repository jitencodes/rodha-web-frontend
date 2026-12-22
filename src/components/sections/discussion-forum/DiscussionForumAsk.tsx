"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { DropdownSelect } from "@/components/ui/DropdownSelect";
import { Tag } from "@/components/ui/Tag";
import { ForumMessageComposer } from "@/components/sections/discussion-forum/ForumMessageComposer";
import { isForumRichTextEmpty } from "@/components/sections/discussion-forum/ForumRichTextEditor";
import { Input } from "@/components/ui/Input";
import type { ForumPreviewQuestion } from "@/data/discussion-forum";
import type { ForumTopicTagViewModel } from "@/lib/api/modules/groups/types";
import { fetchAuthed } from "@/lib/auth/session-expired";
import { forumTopicPath } from "@/lib/forum/paths";

export type ForumAskGroupOption = { id: number; name: string; slug: string };

type DiscussionForumAskProps = {
  /** Groups the user can post in. One entry = fixed group (no picker). */
  groups: ForumAskGroupOption[];
  initialGroupId?: number;
  /** Where Cancel goes. */
  cancelHref: string;
};

/**
 * Create Topic form — `POST api/app/groups/:groupRef/topics` via
 * `/api/discussion-forum/topics`. Fields match the API: title + content, plus
 * optional tag ids from the selected forum's admin tags (no image upload until
 * the backend supports it).
 */
export function DiscussionForumAsk({
  groups,
  initialGroupId,
  cancelHref,
}: DiscussionForumAskProps) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [groupId, setGroupId] = useState<number | "">(
    initialGroupId ?? (groups.length === 1 ? groups[0].id : "")
  );
  const selectedGroup = groups.find((group) => group.id === groupId) ?? null;
  const showPicker = groups.length > 1;
  const groupOptions = groups.map((group) => ({ value: String(group.id), label: group.name }));

  // Tags are per forum: keyed by group so switching forums drops stale options / picks.
  const [loadedTags, setLoadedTags] = useState<{
    groupId: number;
    tags: ForumTopicTagViewModel[];
  } | null>(null);
  const [picked, setPicked] = useState<{ groupId: number; ids: number[] } | null>(null);
  const tagOptions =
    selectedGroup && loadedTags?.groupId === selectedGroup.id ? loadedTags.tags : [];
  const pickedIds =
    selectedGroup && picked?.groupId === selectedGroup.id ? picked.ids : [];

  const selectedGroupId = selectedGroup?.id ?? null;
  useEffect(() => {
    if (selectedGroupId === null) return;
    const id = selectedGroupId;
    const controller = new AbortController();
    fetch(`/api/discussion-forum/groups/${id}/tags`, { signal: controller.signal })
      .then((response) => (response.ok ? response.json() : null))
      .then((body: { ok?: boolean; data?: ForumTopicTagViewModel[] } | null) => {
        setLoadedTags({ groupId: id, tags: body?.ok && Array.isArray(body.data) ? body.data : [] });
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoadedTags({ groupId: id, tags: [] });
      });
    return () => controller.abort();
  }, [selectedGroupId]);

  const toggleTag = (tagId: number) => {
    if (!selectedGroup) return;
    const ids = pickedIds.includes(tagId)
      ? pickedIds.filter((id) => id !== tagId)
      : [...pickedIds, tagId];
    setPicked({ groupId: selectedGroup.id, ids });
  };

  return (
    <div className="rounded-xl border border-orange-100 bg-white p-4 shadow-sm sm:p-6">
      <h1 className="text-h3 font-bold tracking-tight text-neutral-900">Create a topic</h1>
      <p className="mt-1 text-body-sm text-neutral-600">
        {selectedGroup && !showPicker
          ? `Posting in ${selectedGroup.name}. Ask clearly so mentors and peers can help faster.`
          : "Ask clearly so mentors and peers can help faster."}
      </p>

      <div className="mt-6 space-y-4">
        {showPicker ? (
          <DropdownSelect
            label="Forum"
            variant="light"
            placeholder="Select a forum…"
            options={groupOptions}
            value={groupId === "" ? "" : String(groupId)}
            onChange={(value) => setGroupId(value ? Number(value) : "")}
            triggerWidth="full"
            menuWidth="trigger"
          />
        ) : null}

        <div>
          <label
            htmlFor="topic-title"
            className="mb-1.5 block text-body-sm font-medium text-neutral-700"
          >
            Title
          </label>
          <Input
            id="topic-title"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Be specific, e.g. How to solve train crossing TSD problems?"
            variant="light"
            className="h-10"
          />
        </div>

        {tagOptions.length ? (
          <fieldset>
            <legend className="mb-1.5 block text-body-sm font-medium text-neutral-700">
              Tags <span className="font-normal text-neutral-500">(optional)</span>
            </legend>
            <div className="flex flex-wrap gap-2">
              {tagOptions.map((tag) => (
                <Tag
                  key={tag.id}
                  variant="light"
                  active={pickedIds.includes(tag.id)}
                  onClick={() => toggleTag(tag.id)}
                  className="px-3 py-1 text-caption"
                >
                  #{tag.name}
                </Tag>
              ))}
            </div>
          </fieldset>
        ) : null}

        <div>
          <p className="mb-1.5 block text-body-sm font-medium text-neutral-700">Details</p>
          <ForumMessageComposer
            placeholder="Write your question details..."
            submitLabel="Post Topic"
            allowAttachments={false}
            onSubmit={async ({ html }) => {
              if (!selectedGroup) {
                toast.error("Choose a forum for your topic.");
                throw new Error("Choose a forum for your topic.");
              }
              if (!title.trim()) {
                toast.error("Title is required.");
                throw new Error("Title is required.");
              }
              if (isForumRichTextEmpty(html)) {
                toast.error("Write some details before posting.");
                throw new Error("Write some details before posting.");
              }

              const response = await fetchAuthed("/api/discussion-forum/topics", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  groupId: selectedGroup.id,
                  title: title.trim(),
                  content: html.trim(),
                  forum_slug: selectedGroup.slug,
                  tags: pickedIds.filter((id) => tagOptions.some((tag) => tag.id === id)),
                }),
              });

              const body = (await response.json().catch(() => null)) as {
                ok?: boolean;
                error?: string;
                data?: ForumPreviewQuestion;
              } | null;

              if (!response.ok || !body?.ok || !body.data?.slug) {
                throw new Error(body?.error || "Unable to create topic.");
              }

              toast.success("Topic posted.");
              router.push(forumTopicPath(selectedGroup.slug, body.data.slug));
              router.refresh();
            }}
          />
        </div>

        <Link
          href={cancelHref}
          prefetch={false}
          className="inline-flex items-center rounded-[6px] border border-neutral-300 bg-white px-5 py-2.5 text-body-sm font-medium text-neutral-700 transition-colors hover:border-orange-400 hover:text-orange-600"
        >
          Cancel
        </Link>
      </div>
    </div>
  );
}
