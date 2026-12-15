"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Loader2, Mic, Pause, Play } from "lucide-react";

import { formatVoiceDuration } from "@/lib/forum/voice-note";
import { cn } from "@/lib/utils";

/** Fired when a player starts, so any other playing note pauses. */
const PLAY_EVENT = "forum:voice-note-play";

type ForumVoiceNotePlayerProps = {
  src: string;
  /** Accessible name, e.g. the file name. */
  label: string;
  /** Own message (orange bubble) vs someone else's (white). */
  tone?: "mine" | "theirs";
  className?: string;
};

/**
 * Inline audio player for voice notes and audio attachments: play / pause,
 * seek bar and time. Plays in the chat (no download, no new tab).
 */
export function ForumVoiceNotePlayer({
  src,
  label,
  tone = "theirs",
  className,
}: ForumVoiceNotePlayerProps) {
  const id = useId();
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);
  const [duration, setDuration] = useState(0);
  const [current, setCurrent] = useState(0);

  useEffect(() => {
    const onOtherPlay = (event: Event) => {
      if ((event as CustomEvent<string>).detail !== id) audioRef.current?.pause();
    };
    window.addEventListener(PLAY_EVENT, onOtherPlay);
    return () => window.removeEventListener(PLAY_EVENT, onOtherPlay);
  }, [id]);

  const toggle = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (!audio.paused) {
      audio.pause();
      return;
    }
    window.dispatchEvent(new CustomEvent(PLAY_EVENT, { detail: id }));
    try {
      setLoading(true);
      await audio.play();
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  };

  const updateDuration = () => {
    const value = audioRef.current?.duration ?? 0;
    if (Number.isFinite(value) && value > 0) setDuration(value);
  };

  const mine = tone === "mine";
  const progress = duration > 0 ? Math.min(100, (current / duration) * 100) : 0;

  if (failed) {
    return (
      <a
        href={src}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-2 rounded-full border border-neutral-200 bg-white px-3 py-1.5 text-caption text-neutral-700 hover:border-orange-400 hover:text-orange-600"
      >
        <Mic className="size-3.5" aria-hidden />
        Couldn&apos;t play here. Open voice note
      </a>
    );
  }

  return (
    <div
      className={cn(
        "flex w-full min-w-[min(15rem,70vw)] max-w-xs items-center gap-2.5 rounded-2xl border px-2.5 py-2",
        mine ? "border-orange-200 bg-orange-50" : "border-neutral-200 bg-white",
        className
      )}
    >
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onLoadedMetadata={updateDuration}
        onDurationChange={updateDuration}
        onTimeUpdate={(event) => setCurrent(event.currentTarget.currentTime)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={(event) => {
          setPlaying(false);
          event.currentTarget.currentTime = 0;
          setCurrent(0);
        }}
        onWaiting={() => setLoading(true)}
        onPlaying={() => setLoading(false)}
        onError={() => setFailed(true)}
        className="hidden"
      />

      <button
        type="button"
        onClick={() => void toggle()}
        aria-label={playing ? `Pause ${label}` : `Play ${label}`}
        className="inline-flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-orange-500 text-white shadow-sm shadow-orange-500/30 transition-[background-color,transform] hover:bg-orange-600 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300 focus-visible:ring-offset-1"
      >
        {loading && playing ? (
          <Loader2 className="size-4 animate-spin" aria-hidden />
        ) : playing ? (
          <Pause className="size-4 fill-current" aria-hidden />
        ) : (
          <Play className="size-4 translate-x-px fill-current" aria-hidden />
        )}
      </button>

      <div className="min-w-0 flex-1">
        <input
          type="range"
          min={0}
          max={duration || 0}
          step={0.1}
          value={Math.min(current, duration || 0)}
          disabled={!duration}
          onChange={(event) => {
            const audio = audioRef.current;
            const next = Number(event.target.value);
            if (audio) audio.currentTime = next;
            setCurrent(next);
          }}
          aria-label={`Seek ${label}`}
          aria-valuetext={`${formatVoiceDuration(current)} of ${formatVoiceDuration(duration)}`}
          className="forum-voice-range block h-1.5 w-full cursor-pointer appearance-none rounded-full bg-transparent disabled:cursor-default"
          style={{
            background: `linear-gradient(to right, #f97316 ${progress}%, ${mine ? "#fed7aa" : "#e5e5e5"} ${progress}%)`,
          }}
        />
        <p className="mt-1 flex items-center gap-1 text-[11px] tabular-nums text-neutral-500">
          <Mic className="size-3 text-orange-500" aria-hidden />
          {playing || current > 0
            ? formatVoiceDuration(current)
            : duration
              ? formatVoiceDuration(duration)
              : "Voice note"}
        </p>
      </div>
    </div>
  );
}
