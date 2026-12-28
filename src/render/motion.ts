/**
 * Cartoon timing, shared so every animation moves with the same personality: anticipation
 * before the move, overshoot after it, squash on contact.
 */
export const clamp01 = (k: number) => Math.max(0, Math.min(1, k));

/** 0..1 → 0..1 with a small wind-up below zero first (anticipation). */
export function anticipate(k: number, amt = 0.25): number {
  k = clamp01(k);
  const s = 1.70158 * (1 + amt * 2);
  return k * k * ((s + 1) * k - s);
}

/** 0..1 → 0..1, overshooting past 1 then settling (easeOutBack). */
export function overshoot(k: number, amt = 1.7): number {
  k = clamp01(k) - 1;
  return 1 + k * k * ((amt + 1) * k + amt);
}

/** A springy settle: 0 → 1 with a decaying wobble. */
export function spring(k: number, wobbles = 2.5, decay = 5): number {
  k = Math.max(0, k);
  return 1 - Math.exp(-decay * k) * Math.cos(wobbles * Math.PI * 2 * k * 0.5);
}

/** Squash pulse for an impact: 1 at contact, decaying wobble to 0. */
export function squashPulse(t: number, dur = 0.35): number {
  if (t < 0 || t > dur) return 0;
  const k = t / dur;
  return Math.cos(k * Math.PI * 2.5) * (1 - k);
}

export const easeOut = (k: number) => 1 - (1 - clamp01(k)) ** 3;
export const easeIn = (k: number) => clamp01(k) ** 3;
export const easeInOut = (k: number) => { k = clamp01(k); return k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2; };

/** Local progress of item i of n in a staggered sequence over total progress k. */
export function stagger(k: number, i: number, n: number, overlap = 0.5): number {
  const span = 1 / (n - (n - 1) * overlap || 1);
  const start = i * span * (1 - overlap);
  return clamp01((k - start) / span);
}
