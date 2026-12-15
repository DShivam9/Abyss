import type { TrackItem } from "./config";

export const DEFAULT_AMBIENT_VOLUME = 0.14;

const INITIAL_FADE_IN_SECONDS = 1.4;
const PAUSE_FADE_SECONDS = 0.4;
const RESUME_FADE_SECONDS = 0.75;
const MUTE_FADE_SECONDS = 0.26;
const ANALYSER_FFT_SIZE = 128;

let sharedAudioCtx: AudioContext | null = null;
let sharedAnalyser: AnalyserNode | null = null;
let sharedFreqBuffer: Uint8Array<ArrayBuffer> | null = null;
let tickFallbackPool: HTMLAudioElement[] | null = null;
let tickFallbackIndex = 0;

/**
 * Generates a tiny 8ms PCM WAV data URL matching the dry acoustic mechanical notch click,
 * so haptic ticks remain audible via HTMLAudioElement even when AudioContext is suspended.
 */
function getTickFallbackPool(): HTMLAudioElement[] {
  if (tickFallbackPool) return tickFallbackPool;
  if (typeof window === "undefined") return [];

  const sampleRate = 22050;
  const numSamples = Math.floor(sampleRate * 0.009);
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeStr(0, "RIFF");
  view.setUint32(4, 36 + numSamples * 2, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, numSamples * 2, true);

  // Synthesize crisp 3.6kHz damped notch impulse + subtle 185->100Hz machined housing body into 16-bit PCM.
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const progress = i / numSamples;
    const clickEnv = Math.exp(-i / (numSamples * 0.18));
    const bodyEnv = Math.exp(-i / (numSamples * 0.28));
    const click = Math.sin(2 * Math.PI * 3600 * t) * 0.65 + (Math.random() * 2 - 1) * 0.35;
    const bodyFreq = 185 - 85 * progress;
    const body = Math.sin(2 * Math.PI * bodyFreq * t) * bodyEnv * 0.22;
    const sample = Math.max(-1, Math.min(1, (click * clickEnv + body) * 0.78));
    view.setInt16(44 + i * 2, Math.round(sample * 32767), true);
  }

  const blobUrl = URL.createObjectURL(new Blob([buffer], { type: "audio/wav" }));
  // ponytail: 3-slot pool handles rapid wheel ticks without overlap clipping.
  tickFallbackPool = [0, 1, 2].map(() => {
    const a = new Audio(blobUrl);
    a.volume = 0.92;
    a.preload = "auto";
    return a;
  });
  return tickFallbackPool;
}

function playFallbackTick(speedNorm = 0): void {
  const pool = getTickFallbackPool();
  if (pool.length === 0) return;
  const speed = Math.max(0, Math.min(1, speedNorm));
  const audio = pool[tickFallbackIndex % pool.length];
  tickFallbackIndex++;
  try {
    const jitter = 1 + (Math.random() * 2 - 1) * 0.03;
    audio.volume = 0.92 * (1 - speed * 0.16);
    audio.playbackRate = (0.98 + speed * 0.09) * jitter;
    audio.currentTime = 0;
    audio.play().catch(() => {});
  } catch {
    // Ignore autoplay rejection on cold incognito tabs before first gesture.
  }
}

function getSharedAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  return sharedAudioCtx;
}

function getSharedAnalyser(ctx: AudioContext): AnalyserNode {
  if (!sharedAnalyser) {
    sharedAnalyser = ctx.createAnalyser();
    sharedAnalyser.fftSize = ANALYSER_FFT_SIZE;
    sharedAnalyser.smoothingTimeConstant = 0.72;
    sharedAnalyser.connect(ctx.destination);
    sharedFreqBuffer = new Uint8Array(new ArrayBuffer(sharedAnalyser.frequencyBinCount));
  }
  return sharedAnalyser;
}

export function formatShortTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "0:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

/**
 * Synthesizes a dry acoustic mechanical detent click with a subtle machined housing thump.
 * `speedNorm` (0..1) gently brightens, tightens, and ducks rapid flicks into a silky ratchet.
 */
export function playHapticTick(speedNorm = 0): void {
  const speed = Math.max(0, Math.min(1, speedNorm));
  try {
    const ctx = getSharedAudioContext();
    if (!ctx || ctx.state !== "running") {
      if (ctx && ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
      // HTMLAudioElement plays immediately on MEI-trusted origins even while AudioContext is suspended.
      playFallbackTick(speed);
      return;
    }

    const now = ctx.currentTime;
    const jitter = 1 + (Math.random() * 2 - 1) * 0.03;
    const clickDur = 0.0085 - speed * 0.0022;
    const bufferSize = Math.max(16, Math.floor(ctx.sampleRate * clickDur));
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.18));
    }

    // 1. Signature dry 3.6kHz mechanical notch transient
    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime((3550 + speed * 350) * jitter, now);
    filter.Q.setValueAtTime(3.2, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.78 * (1 - speed * 0.18), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + clickDur);

    noiseSource.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noiseSource.start(now);

    // 2. Crisp 6ms machined housing body thump (190Hz -> 95Hz)
    const bodyDur = 0.006;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(190 * jitter, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + bodyDur);

    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.16 * (1 - speed * 0.22), now);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, now + bodyDur);

    osc.connect(bodyGain);
    bodyGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + bodyDur + 0.001);
  } catch {
    // Ignore Web Audio errors when autoplay policies block context creation.
  }
}

export interface AudioProgressSnapshot {
  ratio: number;
  currentTime: number;
  duration: number;
}

export interface DualDeckCallbacks {
  onProgress: (snapshot: AudioProgressSnapshot) => void;
  onPlayStateChange: (isPlaying: boolean) => void;
  onTrackComplete: () => void;
}

interface DeckNode {
  audio: HTMLAudioElement;
  sourceNode: MediaElementAudioSourceNode | null;
  fadeRafId: number;
  segmentStartSec: number;
  hasTriggeredComplete: boolean;
}

/**
 * Dual-deck HTMLAudioElement crossfade engine using smooth 120Hz cosine S-curve volume ramps.
 * Keeps audio routed directly to speakers (never trapped in a suspended AudioContext).
 */
export class DualDeckAudioEngine {
  private deckA: DeckNode | null = null;
  private deckB: DeckNode | null = null;
  private activeSlot: "A" | "B" = "A";
  private currentSrc = "";
  private isMuted = false;
  private volumeLevel = DEFAULT_AMBIENT_VOLUME;
  private isUserPaused = false;
  private hasActivated = false;
  private isFullTrackMode = false;
  private previewDurationSeconds = 15;
  private crossfadeSeconds = 2.4;
  private isDisposed = false;
  private pendingTransitionId = 0;
  private callbacks: DualDeckCallbacks;

  private gestureUnlockCleanup: (() => void) | null = null;

  constructor(callbacks: DualDeckCallbacks, previewDurationSeconds = 15) {
    this.callbacks = callbacks;
    this.previewDurationSeconds = previewDurationSeconds;
    if (typeof window !== "undefined") {
      this.deckA = this.createDeck("A");
      this.deckB = this.createDeck("B");
      // Pre-warm AudioContext on mount so navigated visits have instant audible haptic ticks on first scroll.
      const ctx = getSharedAudioContext();
      if (ctx && ctx.state === "suspended") {
        ctx.resume().catch(() => {});
        const unlockCtx = () => {
          ctx.resume().catch(() => {});
          if (ctx.state === "running") {
            this.gestureUnlockCleanup?.();
          }
        };
        const events = ["pointerdown", "keydown", "touchstart"] as const;
        events.forEach((evt) =>
          window.addEventListener(evt, unlockCtx, { passive: true, capture: true }),
        );
        this.gestureUnlockCleanup = () => {
          events.forEach((evt) => window.removeEventListener(evt, unlockCtx, { capture: true }));
          this.gestureUnlockCleanup = null;
        };
      }
    }
  }

  private createDeck(slot: "A" | "B"): DeckNode {
    const audio = new Audio();
    audio.preload = "auto";
    audio.crossOrigin = "anonymous";
    audio.volume = 0;

    const deck: DeckNode = {
      audio,
      sourceNode: null,
      fadeRafId: 0,
      segmentStartSec: 0,
      hasTriggeredComplete: false,
    };

    audio.ontimeupdate = () => {
      if (this.isDisposed || this.activeSlot !== slot) return;
      if (!audio.duration || !Number.isFinite(audio.duration)) return;

      const leadOutSec = Math.min(this.crossfadeSeconds, 3.0);

      if (!this.isFullTrackMode && this.previewDurationSeconds > 0) {
        const windowDuration = Math.min(
          this.previewDurationSeconds,
          Math.max(1, audio.duration - deck.segmentStartSec),
        );
        const elapsed = Math.max(0, audio.currentTime - deck.segmentStartSec);
        const ratio = Math.max(0, Math.min(1, elapsed / windowDuration));

        this.callbacks.onProgress({
          ratio,
          currentTime: elapsed,
          duration: windowDuration,
        });

        if (!deck.hasTriggeredComplete && elapsed >= Math.max(2, windowDuration - leadOutSec)) {
          deck.hasTriggeredComplete = true;
          this.callbacks.onTrackComplete();
        }
      } else {
        const ratio = Math.max(0, Math.min(1, audio.currentTime / audio.duration));
        this.callbacks.onProgress({
          ratio,
          currentTime: audio.currentTime,
          duration: audio.duration,
        });

        if (!deck.hasTriggeredComplete && audio.currentTime >= audio.duration - leadOutSec) {
          deck.hasTriggeredComplete = true;
          this.callbacks.onTrackComplete();
        }
      }
    };

    audio.onended = () => {
      if (this.isDisposed || this.activeSlot !== slot || deck.hasTriggeredComplete) return;
      deck.hasTriggeredComplete = true;
      this.callbacks.onTrackComplete();
    };

    return deck;
  }

  private getActiveDeck(): DeckNode | null {
    return this.activeSlot === "A" ? this.deckA : this.deckB;
  }

  private getStandbyDeck(): DeckNode | null {
    return this.activeSlot === "A" ? this.deckB : this.deckA;
  }

  private getTargetVolume(): number {
    return this.isMuted ? 0 : Math.max(0, Math.min(1, this.volumeLevel));
  }

  public setVolume(nextVolume: number): void {
    if (this.isDisposed) return;
    this.volumeLevel = Math.max(0, Math.min(1, nextVolume));
    if (this.volumeLevel > 0 && this.isMuted) {
      this.isMuted = false;
    }
    const active = this.getActiveDeck();
    if (!active || active.audio.paused) return;
    this.fadeDeckVolume(active, this.getTargetVolume(), 0.12);
  }

  private cancelDeckFade(deck: DeckNode): void {
    if (deck.fadeRafId) {
      cancelAnimationFrame(deck.fadeRafId);
      deck.fadeRafId = 0;
    }
  }

  private fadeDeckVolume(
    deck: DeckNode,
    toVolume: number,
    durationSec: number,
    onDone?: () => void,
    fromOverride?: number,
  ): void {
    this.cancelDeckFade(deck);
    const startVol = fromOverride !== undefined ? fromOverride : deck.audio.volume;
    const durationMs = Math.max(durationSec * 1000, 40);
    const startTime = performance.now();

    const step = (now: number) => {
      if (this.isDisposed) {
        deck.fadeRafId = 0;
        return;
      }
      const progress = Math.min((now - startTime) / durationMs, 1);
      // Cosine S-curve: zero-velocity start & end for smooth lowering and rising.
      const eased = 0.5 - 0.5 * Math.cos(progress * Math.PI);
      deck.audio.volume = Math.max(0, Math.min(1, startVol + (toVolume - startVol) * eased));

      if (progress < 1) {
        deck.fadeRafId = requestAnimationFrame(step);
      } else {
        deck.fadeRafId = 0;
        onDone?.();
      }
    };

    deck.fadeRafId = requestAnimationFrame(step);
  }

  public setPreviewDuration(seconds: number): void {
    this.previewDurationSeconds = Math.max(5, seconds);
  }

  public setFullTrackMode(fullTrack: boolean): void {
    this.isFullTrackMode = fullTrack;
    const active = this.getActiveDeck();
    if (active) {
      active.hasTriggeredComplete = false;
    }
  }

  /**
   * Called on first scroll, drag, spoke click, or key press to begin smooth playback.
   */
  public unlock(): void {
    const ctx = getSharedAudioContext();
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    this.hasActivated = true;
    if (this.isDisposed || this.isUserPaused || document.hidden) return;

    const active = this.getActiveDeck();
    if (!active || !active.audio.src) return;

    if (active.audio.paused) {
      this.cancelDeckFade(active);
      active.audio.volume = 0;
      active.audio
        .play()
        .then(() => {
          if (this.isDisposed || this.isUserPaused || document.hidden) {
            active.audio.pause();
            return;
          }
          this.callbacks.onPlayStateChange(true);
          this.fadeDeckVolume(
            active,
            this.getTargetVolume(),
            INITIAL_FADE_IN_SECONDS,
            undefined,
            0,
          );
        })
        .catch(() => {});
    }
  }

  public transitionTo(track: TrackItem, crossfadeSeconds: number): void {
    if (this.isDisposed || !track.audioSrc) return;
    const nextSrc = track.audioSrc;
    this.crossfadeSeconds = Math.max(0.4, crossfadeSeconds);

    if (this.currentSrc === nextSrc) {
      return;
    }

    const transitionId = ++this.pendingTransitionId;
    const outgoing = this.getActiveDeck();
    const incoming = this.getStandbyDeck();
    if (!outgoing || !incoming) return;

    const isFirstLoad = !this.currentSrc;
    this.currentSrc = nextSrc;

    this.cancelDeckFade(incoming);
    incoming.audio.pause();
    incoming.audio.src = nextSrc;
    incoming.audio.volume = 0;
    const rawStartSec = this.isFullTrackMode ? 0 : (track.audioStartTime ?? 0);
    incoming.segmentStartSec = rawStartSec;
    incoming.hasTriggeredComplete = false;

    const beginCrossfade = () => {
      if (this.isDisposed || transitionId !== this.pendingTransitionId) {
        incoming.audio.pause();
        return;
      }

      this.activeSlot = this.activeSlot === "A" ? "B" : "A";

      const safeStartSec =
        incoming.audio.duration && Number.isFinite(incoming.audio.duration)
          ? Math.min(
              rawStartSec,
              Math.max(0, incoming.audio.duration - Math.min(this.previewDurationSeconds, 10)),
            )
          : rawStartSec;
      incoming.segmentStartSec = safeStartSec;

      if (safeStartSec > 0) {
        try {
          incoming.audio.currentTime = safeStartSec;
        } catch {
          // Ignore if browser defers seeking until play.
        }
      }

      if (this.isUserPaused || document.hidden) {
        if (!outgoing.audio.paused) {
          this.fadeDeckVolume(outgoing, 0, PAUSE_FADE_SECONDS, () => {
            if (this.getActiveDeck() !== outgoing) outgoing.audio.pause();
          });
        }
        this.callbacks.onProgress({
          ratio: 0,
          currentTime: 0,
          duration: this.previewDurationSeconds,
        });
        return;
      }

      // Always attempt immediate playback with smooth S-curve fade-in (works automatically on MEI-trusted origins).
      incoming.audio.volume = 0;
      incoming.audio
        .play()
        .then(() => {
          if (this.isDisposed || transitionId !== this.pendingTransitionId) {
            incoming.audio.pause();
            return;
          }

          this.hasActivated = true;
          this.callbacks.onPlayStateChange(true);
          const fadeSec = isFirstLoad
            ? INITIAL_FADE_IN_SECONDS
            : Math.max(this.crossfadeSeconds, 0.6);

          // Outgoing slowly lowers while incoming slowly rises along a cosine S-curve.
          this.fadeDeckVolume(incoming, this.getTargetVolume(), fadeSec, undefined, 0);

          if (!isFirstLoad && !outgoing.audio.paused) {
            this.fadeDeckVolume(outgoing, 0, fadeSec, () => {
              if (this.getActiveDeck() !== outgoing) {
                outgoing.audio.pause();
                outgoing.audio.volume = 0;
              }
            });
          }
        })
        .catch(() => {
          outgoing.audio.pause();
          this.callbacks.onPlayStateChange(false);
        });
    };

    if (incoming.audio.readyState >= 2) {
      beginCrossfade();
    } else {
      const handleReady = () => {
        incoming.audio.removeEventListener("canplay", handleReady);
        beginCrossfade();
      };
      incoming.audio.addEventListener("canplay", handleReady, { once: true });
      incoming.audio.load();
    }
  }

  public togglePlayPause(): void {
    if (this.isDisposed) return;
    const ctx = getSharedAudioContext();
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    const active = this.getActiveDeck();
    if (!active || !active.audio.src) return;

    if (active.audio.paused) {
      const firstPlay = !this.hasActivated;
      this.hasActivated = true;
      this.isUserPaused = false;
      this.cancelDeckFade(active);
      active.audio.volume = 0;
      const fadeSec = firstPlay ? INITIAL_FADE_IN_SECONDS : RESUME_FADE_SECONDS;
      active.audio
        .play()
        .then(() => {
          if (this.isDisposed) return;
          this.callbacks.onPlayStateChange(true);
          this.fadeDeckVolume(active, this.getTargetVolume(), fadeSec, undefined, 0);
        })
        .catch(() => {});
    } else {
      this.isUserPaused = true;
      this.callbacks.onPlayStateChange(false);
      this.fadeDeckVolume(active, 0, PAUSE_FADE_SECONDS, () => {
        if (this.isUserPaused) active.audio.pause();
      });
    }
  }

  public setMuted(muted: boolean): void {
    if (this.isDisposed) return;
    this.isMuted = muted;
    const active = this.getActiveDeck();
    if (!active || active.audio.paused) return;
    this.fadeDeckVolume(active, this.getTargetVolume(), MUTE_FADE_SECONDS);
  }

  public seek(ratio: number): void {
    if (this.isDisposed) return;
    const active = this.getActiveDeck();
    if (!active || !active.audio.duration || !Number.isFinite(active.audio.duration)) return;

    const clamped = Math.max(0, Math.min(1, ratio));
    active.hasTriggeredComplete = false;

    if (!this.isFullTrackMode && this.previewDurationSeconds > 0) {
      const windowDuration = Math.min(
        this.previewDurationSeconds,
        Math.max(1, active.audio.duration - active.segmentStartSec),
      );
      active.audio.currentTime = active.segmentStartSec + clamped * windowDuration;
      this.callbacks.onProgress({
        ratio: clamped,
        currentTime: clamped * windowDuration,
        duration: windowDuration,
      });
    } else {
      active.audio.currentTime = clamped * active.audio.duration;
      this.callbacks.onProgress({
        ratio: clamped,
        currentTime: active.audio.currentTime,
        duration: active.audio.duration,
      });
    }
  }

  /**
   * Lazily connects an AnalyserNode only after AudioContext is running (never traps audio in suspended state).
   */
  private attachAnalyserIfRunning(deck: DeckNode): void {
    if (deck.sourceNode) return;
    const ctx = getSharedAudioContext();
    if (!ctx || ctx.state !== "running") return;
    try {
      const analyser = getSharedAnalyser(ctx);
      const source = ctx.createMediaElementSource(deck.audio);
      source.connect(analyser);
      deck.sourceNode = source;
    } catch {
      // Ignore if element is already connected or browser restricts media source.
    }
  }

  public getActiveWindowDuration(): number {
    const active = this.getActiveDeck();
    if (!active || !active.audio.duration || !Number.isFinite(active.audio.duration)) {
      return this.previewDurationSeconds;
    }
    if (!this.isFullTrackMode && this.previewDurationSeconds > 0) {
      return Math.min(
        this.previewDurationSeconds,
        Math.max(1, active.audio.duration - active.segmentStartSec),
      );
    }
    return active.audio.duration;
  }

  /**
   * Returns live FFT frequency levels when AudioContext is running, with smooth envelope fallback.
   */
  public getFrequencyLevels(target: Float32Array): boolean {
    if (this.isDisposed || this.isMuted) {
      target.fill(0);
      return false;
    }
    const active = this.getActiveDeck();
    if (!active || active.audio.paused) {
      target.fill(0);
      return false;
    }

    this.attachAnalyserIfRunning(active);
    const barCount = target.length;

    if (
      active.sourceNode &&
      sharedAnalyser &&
      sharedFreqBuffer &&
      sharedAudioCtx?.state === "running"
    ) {
      sharedAnalyser.getByteFrequencyData(sharedFreqBuffer);
      const usableBins = Math.min(sharedFreqBuffer.length, 46);
      const refVol = Math.max(this.volumeLevel, 0.08);
      const gainCompensation = Math.min(3.2, 1 / Math.max(active.audio.volume / refVol, 0.35));

      for (let i = 0; i < barCount; i++) {
        // Symmetrical bass-centered spectrum: energetic lows/mids in center, shimmering highs at edges.
        const distFromCenter = Math.abs((i / (barCount - 1)) * 2 - 1);
        const binIndex = Math.min(
          usableBins - 1,
          Math.floor(1 + distFromCenter * (usableBins - 5)),
        );
        const neighborBin = Math.min(usableBins - 1, binIndex + 1);
        const raw = ((sharedFreqBuffer[binIndex] + sharedFreqBuffer[neighborBin]) * 0.5) / 255;
        const shaped = Math.pow(raw, 1.05) * 2.1 * gainCompensation;
        const envelope = 1 - distFromCenter * 0.22;
        target[i] = Math.max(0.06, Math.min(1, shaped * envelope));
      }
      return true;
    }

    // Musical fallback envelope while AudioContext is warming up.
    const t = active.audio.currentTime;
    const refVol = Math.max(this.volumeLevel, 0.08);
    const amp = Math.min(1, Math.max(0.18, active.audio.volume / refVol));
    for (let i = 0; i < barCount; i++) {
      const norm = i / (barCount - 1);
      const centerWeight = 1 - Math.abs(norm * 2 - 1) * 0.45;
      const waveA = 0.5 + 0.5 * Math.sin(t * 5.2 + i * 0.54);
      const waveB = 0.5 + 0.5 * Math.sin(t * 8.6 - i * 0.82 + 1.1);
      const energy = (waveA * 0.55 + waveB * 0.45) * centerWeight * amp;
      target[i] = Math.max(0.06, Math.min(1, energy));
    }

    return true;
  }

  public handleVisibilityChange(hidden: boolean): void {
    if (this.isDisposed) return;
    const active = this.getActiveDeck();
    if (!active || !active.audio.src) return;

    if (hidden) {
      if (!active.audio.paused) {
        this.fadeDeckVolume(active, 0, PAUSE_FADE_SECONDS, () => {
          if (document.hidden) active.audio.pause();
        });
      }
    } else if (this.hasActivated && !this.isUserPaused) {
      active.audio.volume = 0;
      active.audio
        .play()
        .then(() => {
          if (this.isDisposed || document.hidden || this.isUserPaused) return;
          this.callbacks.onPlayStateChange(true);
          this.fadeDeckVolume(active, this.getTargetVolume(), RESUME_FADE_SECONDS, undefined, 0);
        })
        .catch(() => {});
    }
  }

  public destroy(): void {
    this.isDisposed = true;
    this.gestureUnlockCleanup?.();
    this.pendingTransitionId++;

    [this.deckA, this.deckB].forEach((deck) => {
      if (!deck) return;
      this.cancelDeckFade(deck);
      deck.audio.pause();
      deck.audio.removeAttribute("src");
      deck.audio.load();
      deck.audio.ontimeupdate = null;
      deck.audio.onended = null;
      try {
        deck.sourceNode?.disconnect();
      } catch {
        // Ignore disconnect errors during teardown.
      }
    });
    this.deckA = null;
    this.deckB = null;
  }
}
