"use client";

import { FileText, Film, X } from "lucide-react";

import type { PickedForumAttachment } from "@/hooks/useForumAttachments";
import { formatFileSize } from "@/lib/forum/attachments";
import { cn } from "@/lib/utils";

type ForumAttachmentTrayProps = {
  items: PickedForumAttachment[];
  onRemove: (key: string) => void;
  disabled?: boolean;
  className?: string;
};

/** Thumbnails of the files picked in a composer, each with a remove button. */
export function ForumAttachmentTray({
  items,
  onRemove,
  disabled = false,
  className,
}: ForumAttachmentTrayProps) {
  if (!items.length) return null;

  return (
    <ul className={cn("flex flex-wrap gap-2", className)} aria-label="Attachments">
      {items.map((item) => (
        <li
          key={item.key}
          className="group relative flex items-center overflow-hidden rounded-[6px] border border-section-beige bg-section-cream"
        >
          {item.kind === "image" && item.previewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- local object URL
            <img src={item.previewUrl} alt={item.file.name} className="size-16 object-cover" />
          ) : item.kind === "video" && item.previewUrl ? (
            <div className="relative size-16 bg-black">
              <video src={item.previewUrl} muted preload="metadata" className="size-full object-cover" />
              <Film className="absolute bottom-1 left-1 size-3.5 text-white drop-shadow" aria-hidden />
            </div>
          ) : (
            <div className="flex h-16 max-w-56 items-center gap-2 px-3">
              <FileText className="size-4 shrink-0 text-neutral-500" aria-hidden />
              <div className="min-w-0">
                <p className="truncate text-caption font-medium text-neutral-800" title={item.file.name}>
                  {item.file.name}
                </p>
                <p className="text-caption text-neutral-500">{formatFileSize(item.file.size)}</p>
              </div>
            </div>
          )}
          {item.kind !== "file" ? (
            <span className="absolute inset-x-0 bottom-0 truncate bg-black/55 px-1 text-[10px] text-white">
              {formatFileSize(item.file.size)}
            </span>
          ) : null}
          <button
            type="button"
            onClick={() => onRemove(item.key)}
            disabled={disabled}
            className="absolute right-0.5 top-0.5 inline-flex size-5 items-center justify-center rounded-full bg-neutral-900/70 text-white transition-colors hover:bg-neutral-900 disabled:opacity-50"
            aria-label={`Remove ${item.file.name}`}
          >
            <X className="size-3" aria-hidden />
          </button>
        </li>
      ))}
    </ul>
  );
}
