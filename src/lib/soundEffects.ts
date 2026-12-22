import type { IceStyle } from "@/engine/types";

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;

  if (!sharedCtx) {
    sharedCtx = new AudioCtx();
  }
  if (sharedCtx.state === "suspended") {
    void sharedCtx.resume().catch(() => {
      // Ignore autoplay errors until the next user gesture
    });
  }
  return sharedCtx;
}

function createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
  const length = Math.max(1, Math.floor(ctx.sampleRate * durationSec));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  // Gently pink-ish weighted noise for softer, warmer acoustic texture
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.997 * b0 + white * 0.029;
    b1 = 0.985 * b1 + white * 0.032;
    b2 = 0.95 * b2 + white * 0.048;
    data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.18) * 1.4));
  }
  return buffer;
}

/**
 * Soft crystal glass + ice clink synthesized with layered high-Q partials.
 */
export function playIceClink(style: IceStyle): void {
  if (style === "none") return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const hits =
    style === "cubes"
      ? [
          { delay: 0, pitch: 1.0, gain: 0.06 },
          { delay: 0.075, pitch: 1.14, gain: 0.042 },
          { delay: 0.16, pitch: 0.93, gain: 0.028 },
        ]
      : style === "sphere"
      ? [{ delay: 0, pitch: 0.86, gain: 0.065 }]
      : [{ delay: 0, pitch: 0.92, gain: 0.062 }];

  for (const hit of hits) {
    const start = now + hit.delay;
    const partials = [2150, 3420, 4880];
    partials.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? "sine" : "triangle";
      osc.frequency.setValueAtTime(freq * hit.pitch, start);
      osc.frequency.exponentialRampToValueAtTime(
        freq * hit.pitch * 0.985,
        start + 0.18
      );

      const peak = hit.gain / (idx + 1.15);
      const decay = idx === 0 ? 0.24 : idx === 1 ? 0.16 : 0.1;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(peak, start + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + decay);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + decay + 0.02);
    });
  }
}

/**
 * Gentle liquid pour murmur using bandpass-filtered soft noise sweeping upward.
 */
export function playPourMurmur(durationMs = 1150): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const durationSec = Math.max(0.4, durationMs / 1000);
  const now = ctx.currentTime;

  const src = ctx.createBufferSource();
  src.buffer = createNoiseBuffer(ctx, durationSec);

  const filter = ctx.createBiquadFilter();
  filter.type = "bandpass";
  filter.Q.setValueAtTime(2.6, now);
  filter.frequency.setValueAtTime(520, now);
  filter.frequency.exponentialRampToValueAtTime(1180, now + durationSec * 0.85);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.065, now + 0.16);
  gain.gain.setValueAtTime(0.06, now + durationSec * 0.65);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);

  src.start(now);
  src.stop(now + durationSec + 0.04);
}

/**
 * Faint carbonation hiss for sparkling mixers (soda, cola, ginger ale, tonic).
 */
export function playFizzHiss(): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const durationSec = 0.62;

  const src = ctx.createBufferSource();
  src.buffer = createNoiseBuffer(ctx, durationSec);

  const hp = ctx.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.setValueAtTime(4200, now);
  hp.Q.setValueAtTime(0.7, now);

  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.032, now + 0.08);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

  src.connect(hp);
  hp.connect(gain);
  gain.connect(ctx.destination);

  src.start(now);
  src.stop(now + durationSec + 0.04);
}
