/**
 * Voice notes for study-group chat.
 *
 * Browsers record WebM/Opus (Chrome, Firefox) or MP4/AAC (Safari), but the
 * messages API only takes audio as MP3 / M4A / WAV (and `.webm` is treated as
 * video). So the recording is decoded and re-encoded as 16 kHz mono 16-bit
 * WAV: plays everywhere, ~32 KB a second, so the 10 MB file limit allows
 * about 5 minutes.
 */

export const VOICE_NOTE_SAMPLE_RATE = 16_000;
/** Recording stops by itself at this length (keeps the WAV under 10 MB). */
export const VOICE_NOTE_MAX_SECONDS = 5 * 60;
/** Shorter taps are treated as accidental and discarded. */
export const VOICE_NOTE_MIN_SECONDS = 1;

export function isVoiceRecordingSupported(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof window.MediaRecorder !== "undefined" &&
    Boolean(navigator.mediaDevices?.getUserMedia)
  );
}

/** `m:ss` for timers and player labels. */
export function formatVoiceDuration(totalSeconds: number): string {
  const safe = Number.isFinite(totalSeconds) && totalSeconds > 0 ? Math.floor(totalSeconds) : 0;
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function writeString(view: DataView, offset: number, value: string): void {
  for (let i = 0; i < value.length; i += 1) view.setUint8(offset + i, value.charCodeAt(i));
}

/** Mono float samples → 16-bit PCM WAV. */
function encodeWav(samples: Float32Array, sampleRate: number): ArrayBuffer {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  writeString(view, 0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  writeString(view, 8, "WAVE");
  writeString(view, 12, "fmt ");
  view.setUint32(16, 16, true); // fmt chunk size
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // byte rate
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  writeString(view, 36, "data");
  view.setUint32(40, samples.length * 2, true);
  let offset = 44;
  for (let i = 0; i < samples.length; i += 1) {
    const s = Math.max(-1, Math.min(1, samples[i] ?? 0));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }
  return buffer;
}

type AudioContextCtor = typeof AudioContext;

function audioContextCtor(): AudioContextCtor {
  const w = window as typeof window & { webkitAudioContext?: AudioContextCtor };
  const Ctor = window.AudioContext ?? w.webkitAudioContext;
  if (!Ctor) throw new Error("Voice notes aren't supported in this browser.");
  return Ctor;
}

/** Recorded blob (any browser format) → WAV `File` ready to upload. */
export async function voiceBlobToWavFile(blob: Blob): Promise<File> {
  const Ctor = audioContextCtor();
  const context = new Ctor();
  let decoded: AudioBuffer;
  try {
    decoded = await context.decodeAudioData(await blob.arrayBuffer());
  } finally {
    void context.close().catch(() => undefined);
  }

  // Mix down to mono and resample in one offline render.
  const frames = Math.max(1, Math.ceil(decoded.duration * VOICE_NOTE_SAMPLE_RATE));
  const offline = new OfflineAudioContext(1, frames, VOICE_NOTE_SAMPLE_RATE);
  const source = offline.createBufferSource();
  source.buffer = decoded;
  source.connect(offline.destination);
  source.start();
  const rendered = await offline.startRendering();

  const wav = encodeWav(rendered.getChannelData(0), VOICE_NOTE_SAMPLE_RATE);
  const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  return new File([wav], `voice-note-${stamp}.wav`, { type: "audio/wav" });
}
