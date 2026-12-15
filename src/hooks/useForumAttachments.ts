"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import {
  FORUM_MAX_ATTACHMENTS,
  forumAttachmentKind,
  forumFileKey,
  validateForumAttachment,
  type ForumAttachmentKind,
  type ForumAttachmentPolicy,
} from "@/lib/forum/attachments";

export type PickedForumAttachment = {
  key: string;
  file: File;
  kind: ForumAttachmentKind;
  /** Object URL for image / video previews; null for documents. */
  previewUrl: string | null;
};

/**
 * Picked files for a composer. Every file is checked for type, size and the
 * group's image / video permission before it is added; rejects show a toast.
 */
export function useForumAttachments({
  canSendImage,
  canSendVideo,
  canSendFiles = true,
}: ForumAttachmentPolicy) {
  const [items, setItems] = useState<PickedForumAttachment[]>([]);
  // Source of truth for the mutators below; every change goes through `commit`.
  const itemsRef = useRef<PickedForumAttachment[]>([]);

  const commit = useCallback((next: PickedForumAttachment[]) => {
    itemsRef.current = next;
    setItems(next);
  }, []);

  // Revoke preview URLs on unmount.
  useEffect(
    () => () => {
      for (const item of itemsRef.current) {
        if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
      }
    },
    []
  );

  const addFiles = useCallback(
    (selected: File[]) => {
      if (!selected.length) return;
      const current = itemsRef.current;
      const keys = new Set(current.map((item) => item.key));
      const next = [...current];
      let overflow = false;

      for (const file of selected) {
        const key = forumFileKey(file);
        if (keys.has(key)) continue;
        const error = validateForumAttachment(file, {
          canSendImage,
          canSendVideo,
          canSendFiles,
        });
        if (error) {
          toast.error(error);
          continue;
        }
        if (next.length >= FORUM_MAX_ATTACHMENTS) {
          overflow = true;
          break;
        }
        const kind = forumAttachmentKind(file) ?? "file";
        next.push({
          key,
          file,
          kind,
          previewUrl: kind === "file" ? null : URL.createObjectURL(file),
        });
        keys.add(key);
      }

      if (overflow) {
        toast.info(`You can attach up to ${FORUM_MAX_ATTACHMENTS} files per message.`);
      }
      commit(next);
    },
    [canSendFiles, canSendImage, canSendVideo, commit]
  );

  const removeAt = useCallback(
    (key: string) => {
      const target = itemsRef.current.find((item) => item.key === key);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      commit(itemsRef.current.filter((item) => item.key !== key));
    },
    [commit]
  );

  const clear = useCallback(() => {
    for (const item of itemsRef.current) {
      if (item.previewUrl) URL.revokeObjectURL(item.previewUrl);
    }
    commit([]);
  }, [commit]);

  return {
    items,
    files: items.map((item) => item.file),
    isFull: items.length >= FORUM_MAX_ATTACHMENTS,
    addFiles,
    removeAt,
    clear,
  };
}
