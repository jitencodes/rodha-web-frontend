"use client";

import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { Clapperboard, ImageIcon, Paperclip, Send } from "lucide-react";
import { toast } from "sonner";

import { ForumAttachmentTray } from "@/components/sections/discussion-forum/ForumAttachmentTray";
import {
  ForumRichTextEditor,
  isForumRichTextEmpty,
} from "@/components/sections/discussion-forum/ForumRichTextEditor";
import { useForumAttachments } from "@/hooks/useForumAttachments";
import {
  FORUM_MAX_ATTACHMENTS,
  forumAttachmentAccept,
  forumAttachmentHint,
} from "@/lib/forum/attachments";
import { cn } from "@/lib/utils";

type ForumMessageComposerProps = {
  placeholder?: string;
  submitLabel?: string;
  className?: string;
  /** False hides every attach control (e.g. Create Topic sends JSON only). */
  allowAttachments?: boolean;
  /** From `GET api/app/groups/:ref` → `canSendImage` (default: on). */
  canSendImage?: boolean;
  /** From `GET api/app/groups/:ref` → `canSendVideo` (default: off). */
  canSendVideo?: boolean;
  onDraftChange?: (html: string) => void;
  onSubmit?: (payload: { html: string; files: File[] }) => void | Promise<void>;
};

const toolButton =
  "inline-flex items-center gap-1.5 rounded-[6px] px-2.5 py-1.5 text-body-sm text-neutral-600 transition-colors hover:bg-section-beige hover:text-orange-600 disabled:pointer-events-none disabled:opacity-50";

/** Light rich-text reply composer with attachments (posts via parent `onSubmit`). */
export function ForumMessageComposer({
  placeholder = "Write a reply...",
  submitLabel = "Post Reply",
  className,
  allowAttachments = true,
  canSendImage = true,
  canSendVideo = false,
  onDraftChange,
  onSubmit,
}: ForumMessageComposerProps) {
  const photoInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [content, setContent] = useState("");
  const [sending, setSending] = useState(false);
  const [dragging, setDragging] = useState(false);
  const policy = { canSendImage, canSendVideo, canSendFiles: true };
  const attachments = useForumAttachments(policy);

  const canSend =
    !sending && (!isForumRichTextEmpty(content) || attachments.items.length > 0);

  const pick = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files ?? []);
    event.target.value = "";
    attachments.addFiles(selected);
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    if (!allowAttachments) return;
    event.preventDefault();
    setDragging(false);
    attachments.addFiles(Array.from(event.dataTransfer.files ?? []));
  };

  const handleSend = async () => {
    if (!canSend) return;
    try {
      setSending(true);
      await onSubmit?.({ html: content.trim(), files: attachments.files });
      setContent("");
      attachments.clear();
      onDraftChange?.("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to post.");
    } finally {
      setSending(false);
    }
  };

  const attachDisabled = sending || attachments.isFull;

  return (
    <div
      className={cn(
        "rounded-[8px] border bg-white shadow-sm transition-colors",
        dragging ? "border-orange-400 ring-2 ring-orange-100" : "border-neutral-200",
        className
      )}
      onDragOver={(event) => {
        if (!allowAttachments || !event.dataTransfer.types.includes("Files")) return;
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
    >
      {allowAttachments ? (
        <ForumAttachmentTray
          items={attachments.items}
          onRemove={attachments.removeAt}
          disabled={sending}
          className={attachments.items.length ? "border-b border-neutral-100 px-3 py-2" : undefined}
        />
      ) : null}

      <div className="p-2">
        <ForumRichTextEditor
          value={content}
          onChange={(value) => {
            setContent(value);
            onDraftChange?.(value);
          }}
          disabled={sending}
          placeholder={placeholder}
          minHeight={88}
          allowImages={canSendImage}
        />

        <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-neutral-100 pt-2">
          {allowAttachments ? (
            <div className="flex flex-wrap items-center gap-1">
              <input
                ref={photoInputRef}
                type="file"
                multiple
                hidden
                onChange={pick}
                accept={forumAttachmentAccept({ images: true, videos: false, files: false })}
              />
              <input
                ref={videoInputRef}
                type="file"
                multiple
                hidden
                onChange={pick}
                accept={forumAttachmentAccept({ images: false, videos: true, files: false })}
              />
              <input
                ref={fileInputRef}
                type="file"
                multiple
                hidden
                onChange={pick}
                accept={forumAttachmentAccept({ images: canSendImage, videos: canSendVideo })}
              />
              {canSendImage ? (
                <button
                  type="button"
                  className={toolButton}
                  disabled={attachDisabled}
                  onClick={() => photoInputRef.current?.click()}
                >
                  <ImageIcon className="size-4" aria-hidden />
                  Photo
                </button>
              ) : null}
              {canSendVideo ? (
                <button
                  type="button"
                  className={toolButton}
                  disabled={attachDisabled}
                  onClick={() => videoInputRef.current?.click()}
                >
                  <Clapperboard className="size-4" aria-hidden />
                  Video
                </button>
              ) : null}
              <button
                type="button"
                className={toolButton}
                disabled={attachDisabled}
                onClick={() => fileInputRef.current?.click()}
              >
                <Paperclip className="size-4" aria-hidden />
                File
              </button>
              <span className="text-caption text-neutral-500">
                {attachments.items.length}/{FORUM_MAX_ATTACHMENTS} · {forumAttachmentHint(policy)}
              </span>
            </div>
          ) : (
            <span />
          )}

          <button
            type="button"
            className="btn-primary inline-flex items-center gap-2 rounded-[6px] px-3.5 py-2 text-body-sm font-semibold disabled:opacity-50"
            disabled={!canSend}
            onClick={() => void handleSend()}
          >
            <Send className="size-4" aria-hidden />
            {sending ? "Sending…" : submitLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
