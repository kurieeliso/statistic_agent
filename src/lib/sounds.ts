/**
 * Lightweight WebAudio-based notification sounds.
 *
 * Generates short, semantically distinct tones for each task lifecycle event
 * so a user can tell *what happened* without looking at the screen:
 *
 *   • task_created   — short rising two-note "whoosh"  (neutral, attention)
 *   • task_updated   — single soft tick                (subtle, easily ignored)
 *   • task_completed — bright C-major triad arpeggio   (success)
 *   • task_failed    — descending minor second buzz    (error)
 *   • task_cancelled — muted single low blip           (neutral close)
 *
 * No external assets — everything is synthesised on the fly via OscillatorNodes,
 * so it works offline and doesn't bloat the bundle.
 */

export type SoundEvent =
  | "task_created"
  | "task_updated"
  | "task_completed"
  | "task_failed"
  | "task_cancelled";

const STORAGE_KEY = "sound:enabled";
const VOLUME_KEY = "sound:volume";

let ctx: AudioContext | null = null;
function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (ctx) return ctx;
  const AC =
    (window.AudioContext as typeof AudioContext | undefined) ??
    ((window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext as typeof AudioContext | undefined);
  if (!AC) return null;
  try {
    ctx = new AC();
  } catch {
    ctx = null;
  }
  return ctx;
}

export function isSoundEnabled(): boolean {
  if (typeof window === "undefined") return false;
  const raw = window.localStorage.getItem(STORAGE_KEY);
  // Default: enabled
  return raw === null ? true : raw === "1";
}

export function setSoundEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, enabled ? "1" : "0");
  // Make sure the AudioContext is resumed once the user toggles it on —
  // browsers require a user gesture to start audio.
  if (enabled) {
    const c = getCtx();
    if (c && c.state === "suspended") void c.resume();
  }
}

export function getVolume(): number {
  if (typeof window === "undefined") return 0.25;
  const raw = window.localStorage.getItem(VOLUME_KEY);
  const n = raw == null ? 0.25 : Number(raw);
  if (!Number.isFinite(n)) return 0.25;
  return Math.max(0, Math.min(1, n));
}

export function setVolume(v: number): void {
  if (typeof window === "undefined") return;
  const clamped = Math.max(0, Math.min(1, v));
  window.localStorage.setItem(VOLUME_KEY, String(clamped));
}

interface ToneSpec {
  freq: number;
  /** When to start, in seconds relative to "now". */
  start: number;
  /** Duration of the tone in seconds. */
  duration: number;
  /** Oscillator waveform. Default: sine. */
  type?: OscillatorType;
  /** Peak gain (multiplied by master volume). Default: 1. */
  gain?: number;
}

function playSequence(tones: ToneSpec[]) {
  const c = getCtx();
  if (!c) return;
  if (c.state === "suspended") {
    // Resume best-effort — if it's blocked we just lose this one sound.
    void c.resume().catch(() => {});
  }
  const master = c.createGain();
  const vol = getVolume();
  master.gain.value = vol;
  master.connect(c.destination);

  const now = c.currentTime;
  for (const t of tones) {
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = t.type ?? "sine";
    osc.frequency.value = t.freq;

    const startAt = now + t.start;
    const endAt = startAt + t.duration;
    const peak = (t.gain ?? 1) * 0.9;

    // Quick attack, exponential-ish decay for a soft, "UI-friendly" tone.
    g.gain.setValueAtTime(0.0001, startAt);
    g.gain.exponentialRampToValueAtTime(peak, startAt + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, endAt);

    osc.connect(g);
    g.connect(master);
    osc.start(startAt);
    osc.stop(endAt + 0.02);
  }
}

const PALETTE: Record<SoundEvent, ToneSpec[]> = {
  // Rising two-note pulse — "something started".
  task_created: [
    { freq: 523.25, start: 0, duration: 0.09, type: "triangle", gain: 0.6 }, // C5
    { freq: 783.99, start: 0.08, duration: 0.12, type: "triangle", gain: 0.6 }, // G5
  ],
  // Almost subliminal click — used for in-flight updates.
  task_updated: [
    { freq: 1320, start: 0, duration: 0.04, type: "sine", gain: 0.25 },
  ],
  // Cheerful C-major arpeggio — "done".
  task_completed: [
    { freq: 523.25, start: 0.0, duration: 0.12, type: "triangle", gain: 0.55 }, // C5
    { freq: 659.25, start: 0.09, duration: 0.12, type: "triangle", gain: 0.55 }, // E5
    { freq: 783.99, start: 0.18, duration: 0.22, type: "triangle", gain: 0.6 }, // G5
  ],
  // Two-tone descending sawtooth — clearly "bad".
  task_failed: [
    { freq: 349.23, start: 0.0, duration: 0.18, type: "sawtooth", gain: 0.45 }, // F4
    { freq: 261.63, start: 0.16, duration: 0.28, type: "sawtooth", gain: 0.5 }, // C4
  ],
  // Soft low blip — neutral close.
  task_cancelled: [
    { freq: 311.13, start: 0, duration: 0.16, type: "sine", gain: 0.4 }, // Eb4
  ],
};

/** Play the canonical sound for a task event. No-op if sound is disabled. */
export function playEventSound(event: SoundEvent): void {
  if (!isSoundEnabled()) return;
  const spec = PALETTE[event];
  if (!spec) return;
  playSequence(spec);
}

/** Play a short preview — used by the settings/toggle UI. */
export function playPreview(): void {
  playSequence(PALETTE.task_completed);
}
