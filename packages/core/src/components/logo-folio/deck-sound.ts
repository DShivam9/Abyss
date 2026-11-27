// Soft, warm Web Audio UI haptics (zero external assets, zero harsh impact transients)

let audioCtx: AudioContext | null = null;

function getAudioContext(resumeOnGesture = true): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) return null;

  if (!audioCtx) {
    audioCtx = new Ctor();
  }
  if (resumeOnGesture && audioCtx.state === "suspended") {
    void audioCtx.resume();
  }
  return audioCtx;
}

function jitter(value: number, spread = 0.02): number {
  return value * (1 + (Math.random() * 2 - 1) * spread);
}

function playSoftTone(
  ctx: AudioContext,
  startAt: number,
  freq: number,
  attackSec: number,
  decaySec: number,
  peakGain: number,
  cutoffHz = 1200
) {
  const osc = ctx.createOscillator();
  osc.type = "sine";
  osc.frequency.setValueAtTime(jitter(freq), startAt);

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(cutoffHz, startAt);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.linearRampToValueAtTime(peakGain, startAt + attackSec);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + attackSec + decaySec);

  osc.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startAt);
  osc.stop(startAt + attackSec + decaySec + 0.01);
}

// Soft upward 2-note bloom when lifting a mark into focus
export function playSelectSound(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  playSoftTone(ctx, now, 330, 0.012, 0.13, 0.04, 1250);
  playSoftTone(ctx, now + 0.024, 440, 0.014, 0.15, 0.032, 1300);
}

// Feather-light muted tap when stepping between marks
export function playStepSound(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  playSoftTone(ctx, now, 420, 0.007, 0.055, 0.036, 1000);
}

// Warm downward 2-note settle when closing back to the resting fan
export function playCloseSound(): void {
  const ctx = getAudioContext();
  if (!ctx) return;
  const now = ctx.currentTime;
  playSoftTone(ctx, now, 330, 0.014, 0.11, 0.034, 800);
  playSoftTone(ctx, now + 0.028, 220, 0.018, 0.16, 0.038, 720);
}

// Two-beat entrance sound synced with solo center arrival + outer wing unfurl
export function playUnfurlSound(): void {
  const ctx = getAudioContext(false);
  if (!ctx) return;

  const scheduleNotes = () => {
    if (ctx.state !== "running") return;
    const now = ctx.currentTime;
    // Beat 1: center anchor lands
    playSoftTone(ctx, now + 0.08, 294, 0.018, 0.16, 0.044, 1000);
    // Beat 2: 6 wings fan out smoothly
    playSoftTone(ctx, now + 0.52, 330, 0.016, 0.16, 0.04, 1150);
    playSoftTone(ctx, now + 0.585, 392, 0.016, 0.17, 0.036, 1200);
    playSoftTone(ctx, now + 0.65, 494, 0.02, 0.22, 0.032, 1250);
  };

  if (ctx.state === "running") {
    scheduleNotes();
    return;
  }

  // Only attempt resume if the tab already has user activation (e.g. navigated from gallery)
  const hasActivated =
    typeof navigator !== "undefined" &&
    "userActivation" in navigator &&
    (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } })
      .userActivation?.hasBeenActive;

  if (!hasActivated) return;

  const startedAt = performance.now();
  void ctx.resume().then(() => {
    // Skip if browser delayed unlock past the entrance beat
    if (performance.now() - startedAt < 180) {
      scheduleNotes();
    }
  });
}
