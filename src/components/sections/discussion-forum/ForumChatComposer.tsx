"use client";

import {
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type DragEvent,
  type KeyboardEvent,
} from "react";
import {
  Clapperboard,
  ImageIcon,
  Loader2,
  Mic,
  Paperclip,
  SendHorizontal,
  Square,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import { ForumAttachmentTray } from "@/components/sections/discussion-forum/ForumAttachmentTray";
import { useForumAttachments } from "@/hooks/useForumAttachments";
import { useVoiceRecorder } from "@/hooks/useVoiceRecorder";
import { forumAttachmentAccept, forumAttachmentHint } from "@/lib/forum/attachments";
import { VOICE_NOTE_MAX_SECONDS, formatVoiceDuration } from "@/lib/forum/voice-note";
import { cn } from "@/lib/utils";

const MAX_TEXTAREA_PX = 168;
const MAX_MESSAGE_LENGTH = 4000;

type ForumChatComposerProps = {
  canSendImage: boolean;
  canSendVideo: boolean;
  placeholder?: string;
  /** Show the mic button (study groups only; not channels or the forum). */
  allowVoiceNotes?: boolean;
  onTyping?: () => void;
  onStopTyping?: () => void;
  /** Throw to keep the draft (the error message is shown as a toast). */
  onSubmit: (payload: { text: string; files: File[] }) => Promise<void>;
};

const iconButton =
  "inline-flex size-9 shrink-0 items-center justify-center rounded-full text-neutral-500 transition-colors hover:bg-orange-50 hover:text-orange-600 disabled:pointer-events-none disabled:opacity-40";

function isTouchDevice(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
}

/**
 * Chat composer: auto-growing text box, Enter to send (Shift+Enter for a new
 * line; touch keyboards always insert a new line), photo / video / file
 * pickers shown only when the group allows them, paste and drag-and-drop.
 */
export function ForumChatComposer({
  canSendImage,
  canSendVideo,
  placeholder = "Write a message…",
  allowVoiceNotes = false,
  onTyping,
  onStopTyping,
  onSubmit,
}: ForumChatComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [dragging, setDragging] = useState(false);
  const policy = { canSendImage, canSendVideo, canSendFiles: true };
  const attachments = useForumAttachments(policy);

  const voice = useVoiceRecorder({
    // A voice note is sent on its own, right after recording stops.
    onRecorded: async (file) => {
      try {
        setSending(true);
        await onSubmit({ text: "", files: [file] });
      } catch (error) {
        toast.error(error instanceof Error ? error.message : "Unable to send the voice note.");
      } finally {
        setSending(false);
      }
    },
    onError: (message) => toast.error(message),
  });
  const recording = voice.status === "recording" || voice.status === "processing";
  const showMic = allowVoiceNotes && voice.supported;

  const trimmed = text.trim();
  const canSend = !sending && (trimmed.length > 0 || attachments.items.length > 0);
  const attachDisabled = sending || attachments.isFull;

  useLayoutEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, MAX_TEXTAREA_PX)}px`;
  }, [text]);

  const send = async () => {
    if (!canSend) return;
    if (trimmed.length > MAX_MESSAGE_LENGTH) {
      toast.error(`Messages can be up to ${MAX_MESSAGE_LENGTH} characters.`);
      return;
    }
    try {
      setSending(true);
      onStopTyping?.();
      await onSubmit({ text: trimmed, files: attachments.files });
      setText("");
      attachments.clear();
      requestAnimationFrame(() => textareaRef.current?.focus());
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Unable to send message.");
    } finally {
      setSending(false);
    }
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    if (isTouchDevice()) return;
    event.preventDefault();
    void send();
  };

  const onPaste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    const files = Array.from(event.clipboardData.files ?? []);
    if (!files.length) return;
    event.preventDefault();
    attachments.addFiles(files);
  };

  const pick = (event: ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(event.target.files ?? []);
    event.target.value = "";
    attachments.addFiles(selected);
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setDragging(false);
    attachments.addFiles(Array.from(event.dataTransfer.files ?? []));
  };

  return (
    <div
      className={cn(
        "rounded-2xl border bg-white transition-colors",
        dragging ? "border-orange-400 ring-2 ring-orange-100" : "border-neutral-200"
      )}
      onDragOver={(event) => {
        if (!event.dataTransfer.types.includes("Files")) return;
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
    >
      <ForumAttachmentTray
        items={attachments.items}
        onRemove={attachments.removeAt}
        disabled={sending}
        className={attachments.items.length ? "border-b border-neutral-100 px-3 pb-2 pt-3" : undefined}
      />

      {recording ? (
        <div className="flex items-center gap-2 p-1.5" role="status" aria-live="polite">
          <button
            type="button"
            onClick={voice.cancel}
            disabled={voice.status !== "recording"}
            className={cn(iconButton, "hover:bg-red-50 hover:text-red-600")}
            aria-label="Discard voice note"
            title="Discard"
          >
            <Trash2 className="size-5" aria-hidden />
          </button>
          <div className="flex min-w-0 flex-1 items-center gap-2.5 px-1">
            {voice.status === "recording" ? (
              <>
                <span className="relative flex size-2.5 shrink-0" aria-hidden>
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-red-400 opacity-75" />
                  <span className="relative inline-flex size-2.5 rounded-full bg-red-500" />
                </span>
                <span className="text-body-sm font-semibold tabular-nums text-neutral-900">
                  {formatVoiceDuration(voice.elapsed)}
                </span>
                <span className="truncate text-caption text-neutral-500">
                  Recording… max {formatVoiceDuration(VOICE_NOTE_MAX_SECONDS)}
                </span>
              </>
            ) : (
              <span className="inline-flex items-center gap-2 text-caption text-neutral-600">
                <Loader2 className="size-4 animate-spin text-orange-500" aria-hidden />
                Sending voice note…
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={voice.stop}
            disabled={voice.status !== "recording"}
            className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-orange-500 px-4 text-body-sm font-semibold text-white shadow-sm shadow-orange-500/30 transition-[background-color,transform] hover:bg-orange-600 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60"
            aria-label="Stop and send voice note"
          >
            <Square className="size-3.5 fill-current" aria-hidden />
            Send
          </button>
        </div>
      ) : (
        <div className="flex items-end gap-1 p-1.5">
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
              className={iconButton}
              disabled={attachDisabled}
              onClick={() => photoInputRef.current?.click()}
              aria-label="Send a photo"
              title="Photo (up to 10 MB)"
            >
              <ImageIcon className="size-5" aria-hidden />
            </button>
          ) : null}
          {canSendVideo ? (
            <button
              type="button"
              className={iconButton}
              disabled={attachDisabled}
              onClick={() => videoInputRef.current?.click()}
              aria-label="Send a video"
              title="Video: MP4, MOV or WebM, up to 25 MB"
            >
              <Clapperboard className="size-5" aria-hidden />
            </button>
          ) : null}
          <button
            type="button"
            className={iconButton}
            disabled={attachDisabled}
            onClick={() => fileInputRef.current?.click()}
            aria-label="Attach a file"
            title={forumAttachmentHint(policy)}
          >
            <Paperclip className="size-5" aria-hidden />
          </button>
          {showMic ? (
            <button
              type="button"
              className={iconButton}
              disabled={sending || voice.status !== "idle"}
              onClick={() => {
                onStopTyping?.();
                void voice.start();
              }}
              aria-label="Record a voice note"
              title="Voice note"
            >
              {voice.status === "requesting" ? (
                <Loader2 className="size-5 animate-spin" aria-hidden />
              ) : (
                <Mic className="size-5" aria-hidden />
              )}
            </button>
          ) : null}

          <label htmlFor="forum-chat-input" className="sr-only">
            {placeholder}
          </label>
          <textarea
            id="forum-chat-input"
            ref={textareaRef}
            rows={1}
            value={text}
            disabled={sending}
            maxLength={MAX_MESSAGE_LENGTH + 200}
            onChange={(event) => {
              setText(event.target.value);
              if (event.target.value.trim()) onTyping?.();
              else onStopTyping?.();
            }}
            onBlur={() => onStopTyping?.()}
            onKeyDown={onKeyDown}
            onPaste={onPaste}
            placeholder={placeholder}
            className="max-h-42 min-h-9 min-w-0 flex-1 resize-none bg-transparent px-2 py-2 text-body-sm leading-5 text-neutral-900 placeholder:text-neutral-400 focus:outline-none disabled:opacity-60"
          />

          <button
            type="button"
            onClick={() => void send()}
            disabled={!canSend}
            className="inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-orange-500 text-white shadow-sm shadow-orange-500/30 transition-[background-color,transform] hover:bg-orange-600 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:bg-neutral-200 disabled:text-neutral-400 disabled:shadow-none"
            aria-label="Send message"
            title="Send (Enter)"
          >
            {sending ? (
              <Loader2 className="size-5 animate-spin" aria-hidden />
            ) : (
              <SendHorizontal className="size-5 translate-x-px" aria-hidden />
            )}
          </button>
        </div>
      )}
    </div>
  );
}
