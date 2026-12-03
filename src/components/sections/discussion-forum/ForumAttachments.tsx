"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Download, FileText, X } from "lucide-react";

import { ForumVoiceNotePlayer } from "@/components/sections/discussion-forum/ForumVoiceNotePlayer";
import type { ForumPreviewAttachment } from "@/data/discussion-forum";
import { isForumAudioAttachment } from "@/lib/forum/attachments";
import { cn } from "@/lib/utils";

type ForumAttachmentsProps = {
  attachments: ForumPreviewAttachment[];
  /** `chat` keeps media compact inside a message bubble. */
  variant?: "post" | "chat";
  align?: "start" | "end";
  /** Colours voice-note players like the sender's bubble. */
  tone?: "mine" | "theirs";
  className?: string;
};

/** Full-screen image viewer with arrow-key / swipe-free prev-next. */
function ImageLightbox({
  images,
  index,
  onIndexChange,
  onClose,
}: {
  images: ForumPreviewAttachment[];
  index: number;
  onIndexChange: (index: number) => void;
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const current = images[index];
  const hasMany = images.length > 1;

  const step = useCallback(
    (delta: number) => {
      onIndexChange((index + delta + images.length) % images.length);
    },
    [images.length, index, onIndexChange]
  );

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key === "ArrowRight" && hasMany) step(1);
      if (event.key === "ArrowLeft" && hasMany) step(-1);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [hasMany, onClose, step]);

  if (!current) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={current.fileName}
      className="fixed inset-0 z-[60] flex flex-col bg-black/90"
    >
      <div className="flex items-center justify-between gap-3 px-4 py-3 text-white">
        <p className="min-w-0 truncate text-body-sm">
          {current.fileName}
          {hasMany ? (
            <span className="ml-2 text-white/60">
              {index + 1} / {images.length}
            </span>
          ) : null}
        </p>
        <div className="flex shrink-0 items-center gap-1">
          <a
            href={current.filePath}
            target="_blank"
            rel="noopener noreferrer"
            download
            className="inline-flex size-9 items-center justify-center rounded-lg text-white/80 transition-colors hover:bg-white/10 hover:text-white"
            aria-label="Open original"
          >
            <Download className="size-5" aria-hidden />
          </a>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            className="inline-flex size-9 items-center justify-center rounded-lg text-white/80 transition-colors hover:bg-white/10 hover:text-white"
            aria-label="Close image"
          >
            <X className="size-5" aria-hidden />
          </button>
        </div>
      </div>

      <div className="relative flex min-h-0 flex-1 items-center justify-center px-4 pb-6">
        <button
          type="button"
          className="absolute inset-0 cursor-zoom-out"
          aria-label="Close image"
          tabIndex={-1}
          onClick={onClose}
        />
        {/* Native img: attachment hosts vary (S3 / CDN). */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={current.filePath}
          alt={current.fileName}
          className="relative max-h-full max-w-full rounded-lg object-contain"
        />
        {hasMany ? (
          <>
            <button
              type="button"
              onClick={() => step(-1)}
              className="absolute left-3 top-1/2 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25"
              aria-label="Previous image"
            >
              <ChevronLeft className="size-5" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              className="absolute right-3 top-1/2 inline-flex size-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25"
              aria-label="Next image"
            >
              <ChevronRight className="size-5" aria-hidden />
            </button>
          </>
        ) : null}
      </div>
    </div>
  );
}

/** Images (click to enlarge), inline video / audio players and file chips. */
export function ForumAttachments({
  attachments,
  variant = "post",
  align = "start",
  tone = "theirs",
  className,
}: ForumAttachmentsProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  if (!attachments.length) return null;

  const images = attachments.filter((item) => item.isImage);
  const videos = attachments.filter((item) => item.isVideo);
  const isAudio = (item: ForumPreviewAttachment) =>
    !item.isImage &&
    !item.isVideo &&
    isForumAudioAttachment(item.mimeType, item.fileName, item.filePath);
  const audios = attachments.filter(isAudio);
  const files = attachments.filter((item) => !item.isImage && !item.isVideo && !isAudio(item));
  const isChat = variant === "chat";

  return (
    <div className={cn("space-y-2", isChat ? "mt-1.5" : "mt-3", className)}>
      {images.length ? (
        <ul
          className={cn(
            "grid gap-1.5",
            isChat
              ? images.length === 1
                ? "max-w-xs grid-cols-1"
                : "max-w-sm grid-cols-2"
              : "grid-cols-2 gap-2 sm:grid-cols-3",
            align === "end" && "ml-auto"
          )}
        >
          {images.map((attachment, index) => (
            <li key={attachment.id}>
              <button
                type="button"
                onClick={() => setOpenIndex(index)}
                className="block w-full cursor-zoom-in overflow-hidden rounded-[6px] border border-neutral-200 bg-section-cream focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-400"
                aria-label={`View ${attachment.fileName}`}
              >
                {/* Native img: attachment hosts vary (S3 / CDN). */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={attachment.filePath}
                  alt={attachment.fileName}
                  loading="lazy"
                  className={cn(
                    "w-full",
                    isChat && images.length === 1
                      ? "max-h-72 object-cover"
                      : "aspect-video object-cover"
                  )}
                />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {videos.length ? (
        <ul className={cn("space-y-2", align === "end" && "flex flex-col items-end")}>
          {videos.map((attachment) => (
            <li
              key={attachment.id}
              className={cn("w-full overflow-hidden rounded-[6px] border border-neutral-200 bg-black", isChat ? "max-w-sm" : "max-w-xl")}
            >
              <video
                src={attachment.filePath}
                controls
                preload="metadata"
                playsInline
                className="max-h-80 w-full"
              >
                <a href={attachment.filePath} target="_blank" rel="noopener noreferrer">
                  Download {attachment.fileName}
                </a>
              </video>
            </li>
          ))}
        </ul>
      ) : null}

      {audios.length ? (
        <ul className={cn("space-y-1.5", align === "end" && "flex flex-col items-end")}>
          {audios.map((attachment) => (
            <li key={attachment.id} className="w-full max-w-xs">
              <ForumVoiceNotePlayer
                src={attachment.filePath}
                label={attachment.fileName || "voice note"}
                tone={tone}
              />
            </li>
          ))}
        </ul>
      ) : null}

      {files.length ? (
        <ul className={cn("space-y-1.5", align === "end" && "flex flex-col items-end")}>
          {files.map((attachment) => (
            <li key={attachment.id} className="max-w-full">
              <a
                href={attachment.filePath}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex max-w-full items-center gap-2 rounded-[6px] border border-neutral-200 bg-section-cream px-2.5 py-1.5 text-caption text-neutral-700 transition-colors hover:border-orange-400 hover:text-orange-600"
              >
                <FileText className="size-3.5 shrink-0" aria-hidden />
                <span className="truncate">{attachment.fileName}</span>
                <Download className="size-3.5 shrink-0 text-neutral-400" aria-hidden />
              </a>
            </li>
          ))}
        </ul>
      ) : null}

      {openIndex !== null ? (
        <ImageLightbox
          images={images}
          index={openIndex}
          onIndexChange={setOpenIndex}
          onClose={() => setOpenIndex(null)}
        />
      ) : null}
    </div>
  );
}
