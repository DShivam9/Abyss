let sharedAudioContext: AudioContext | null = null;

export function unlockAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;

  if (!sharedAudioContext) {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      sharedAudioContext = new AudioCtx();
    }
  }

  if (sharedAudioContext && sharedAudioContext.state === "suspended") {
    sharedAudioContext.resume().catch(() => {});
  }

  return sharedAudioContext;
}

if (typeof window !== "undefined") {
  const handleFirstGesture = () => {
    unlockAudioContext();
    window.removeEventListener("pointerdown", handleFirstGesture);
    window.removeEventListener("keydown", handleFirstGesture);
  };

  window.addEventListener("pointerdown", handleFirstGesture, { passive: true });
  window.addEventListener("keydown", handleFirstGesture, { passive: true });
}

/** Play a subtle nylon sprocket detent tick whose pitch tracks interaction intensity. */
export function playSprocketTick(velocityRatio = 0): void {
  const ctx = unlockAudioContext();
  if (!ctx || ctx.state !== "running") return;

  const clampedSpeed = Math.max(0, Math.min(1, velocityRatio));
  const now = ctx.currentTime;

  const oscillator = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const gain = ctx.createGain();

  const baseFrequencyHz = 680 + clampedSpeed * 280;
  oscillator.type = "triangle";
  oscillator.frequency.setValueAtTime(baseFrequencyHz, now);

  filter.type = "bandpass";
  filter.frequency.setValueAtTime(baseFrequencyHz + 60, now);
  filter.Q.value = 2.2;

  const peakGain = 0.042 + clampedSpeed * 0.018;
  gain.gain.setValueAtTime(0.0008, now);
  gain.gain.linearRampToValueAtTime(peakGain, now + 0.0012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.007);

  oscillator.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  oscillator.start(now);
  oscillator.stop(now + 0.008);
}
