"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";

import {
  VOICE_NOTE_MAX_SECONDS,
  VOICE_NOTE_MIN_SECONDS,
  isVoiceRecordingSupported,
  voiceBlobToWavFile,
} from "@/lib/forum/voice-note";

function subscribeNoop(): () => void {
  return () => {};
}

export type VoiceRecorderStatus = "idle" | "requesting" | "recording" | "processing";

type UseVoiceRecorderOptions = {
  /** Called with the finished WAV file (after `stop()` or the time limit). */
  onRecorded: (file: File) => void | Promise<void>;
  onError: (message: string) => void;
};

function micErrorMessage(error: unknown): string {
  const name = error instanceof DOMException ? error.name : "";
  if (name === "NotAllowedError" || name === "SecurityError") {
    return "Microphone access is blocked. Allow it in your browser settings to record a voice note.";
  }
  if (name === "NotFoundError" || name === "OverconstrainedError") {
    return "No microphone was found.";
  }
  if (name === "NotReadableError") {
    return "The microphone is being used by another app.";
  }
  return "Couldn't start recording. Please try again.";
}

/**
 * Microphone recording for voice notes: start → (stop | cancel). Stopping
 * converts the recording to WAV and hands it to `onRecorded`; recordings
 * shorter than a second are dropped. Stops by itself at the time limit and
 * releases the microphone on unmount.
 */
export function useVoiceRecorder({ onRecorded, onError }: UseVoiceRecorderOptions) {
  const [status, setStatus] = useState<VoiceRecorderStatus>("idle");
  const [elapsed, setElapsed] = useState(0);
  // False on the server and during hydration, so the markup matches.
  const supported = useSyncExternalStore(subscribeNoop, isVoiceRecordingSupported, () => false);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startedAtRef = useRef(0);
  const tickRef = useRef<number | null>(null);
  const discardRef = useRef(false);
  const callbacksRef = useRef({ onRecorded, onError });
  useEffect(() => {
    callbacksRef.current = { onRecorded, onError };
  }, [onRecorded, onError]);

  const releaseMic = useCallback(() => {
    if (tickRef.current !== null) {
      window.clearInterval(tickRef.current);
      tickRef.current = null;
    }
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }, []);

  const stopRecorder = useCallback((discard: boolean) => {
    const recorder = recorderRef.current;
    if (!recorder || recorder.state === "inactive") return;
    discardRef.current = discard;
    recorder.stop();
  }, []);

  const start = useCallback(async () => {
    if (!supported || status !== "idle") return;
    setStatus("requesting");
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true },
      });
    } catch (error) {
      setStatus("idle");
      callbacksRef.current.onError(micErrorMessage(error));
      return;
    }

    streamRef.current = stream;
    chunksRef.current = [];
    discardRef.current = false;
    const recorder = new MediaRecorder(stream);
    recorderRef.current = recorder;

    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) chunksRef.current.push(event.data);
    };
    recorder.onstop = async () => {
      releaseMic();
      recorderRef.current = null;
      const seconds = (Date.now() - startedAtRef.current) / 1000;
      const chunks = chunksRef.current;
      chunksRef.current = [];
      if (discardRef.current || !chunks.length) {
        setStatus("idle");
        setElapsed(0);
        return;
      }
      if (seconds < VOICE_NOTE_MIN_SECONDS) {
        setStatus("idle");
        setElapsed(0);
        callbacksRef.current.onError("Hold on a little longer: voice notes need at least a second.");
        return;
      }
      setStatus("processing");
      try {
        const blob = new Blob(chunks, { type: recorder.mimeType || chunks[0]?.type || "audio/webm" });
        const file = await voiceBlobToWavFile(blob);
        await callbacksRef.current.onRecorded(file);
      } catch (error) {
        callbacksRef.current.onError(
          error instanceof Error ? error.message : "Couldn't prepare the voice note."
        );
      } finally {
        setStatus("idle");
        setElapsed(0);
      }
    };

    recorder.start(250);
    startedAtRef.current = Date.now();
    setElapsed(0);
    setStatus("recording");
    tickRef.current = window.setInterval(() => {
      const seconds = (Date.now() - startedAtRef.current) / 1000;
      setElapsed(seconds);
      if (seconds >= VOICE_NOTE_MAX_SECONDS) stopRecorder(false);
    }, 250);
  }, [releaseMic, status, stopRecorder, supported]);

  const stop = useCallback(() => stopRecorder(false), [stopRecorder]);
  const cancel = useCallback(() => stopRecorder(true), [stopRecorder]);

  // Leaving the page mid-recording: drop it and free the microphone.
  useEffect(
    () => () => {
      discardRef.current = true;
      const recorder = recorderRef.current;
      if (recorder && recorder.state !== "inactive") recorder.stop();
      releaseMic();
    },
    [releaseMic]
  );

  return { supported, status, elapsed, start, stop, cancel };
}
