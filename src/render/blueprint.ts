/**
 * Drafting primitives: hatches, dimension lines, rubber stamps. Everything is drawn in the
 * current transform, in pixels.
 */
import { DISPLAY, MONO } from './palette';

/** Diagonal section hatch clipped to a rect. */
export function hatch(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string, spacing = 6, width = 1) {
  if (w <= 0 || h <= 0) return;
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.strokeStyle = color;
  g.lineWidth = width;
  g.beginPath();
  for (let d = -h; d < w + h; d += spacing) {
    g.moveTo(x + d, y + h);
    g.lineTo(x + d + h, y);
  }
  g.stroke();
  g.restore();
}

function arrowHead(g: CanvasRenderingContext2D, x: number, y: number, dir: number, s: number) {
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(x - dir * s, y - s * 0.45);
  g.lineTo(x - dir * s, y + s * 0.45);
  g.closePath();
  g.fill();
}

/**
 * A dimension line from x0 to x1 at y, with extension ticks and arrowheads, label centered
 * above. `k` (0..1) draws it outward from the middle.
 */
export function dimensionLine(g: CanvasRenderingContext2D, x0: number, x1: number, y: number, label: string, color: string, k = 1, size = 11) {
  if (k <= 0) return;
  const mid = (x0 + x1) / 2;
  const half = ((x1 - x0) / 2) * Math.min(1, k);
  const a = mid - half, b = mid + half;
  g.save();
  g.strokeStyle = color;
  g.fillStyle = color;
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(a, y);
  g.lineTo(b, y);
  g.moveTo(a, y - 5);
  g.lineTo(a, y + 5);
  g.moveTo(b, y - 5);
  g.lineTo(b, y + 5);
  g.stroke();
  if (b - a > 14) {
    arrowHead(g, a, y, -1, 6);
    arrowHead(g, b, y, 1, 6);
  }
  if (label && k > 0.6) {
    g.globalAlpha *= Math.min(1, (k - 0.6) / 0.3);
    g.font = `700 ${size}px ${MONO}`;
    g.textAlign = 'center';
    g.textBaseline = 'bottom';
    g.fillText(label, mid, y - 4);
  }
  g.restore();
}

const stamps = new Map<string, { c: HTMLCanvasElement; w: number; h: number }>();

/** Build the stamp once (offscreen) so its ink gaps knock out only the stamp, not the scene. */
function stampArt(word: string, sz: number, color: string, seed: number) {
  const key = `${word}|${sz.toFixed(1)}|${color}|${seed}`;
  const hit = stamps.get(key);
  if (hit) return hit;
  const R = 3;
  const m = document.createElement('canvas').getContext('2d')!;
  m.font = `800 ${sz}px ${DISPLAY}`;
  const tw = m.measureText(word).width;
  const w = tw + sz * 1.3, h = sz * 1.75;
  const pad = sz * 0.2;
  const c = document.createElement('canvas');
  c.width = Math.ceil((w + pad * 2) * R);
  c.height = Math.ceil((h + pad * 2) * R);
  const g = c.getContext('2d')!;
  g.scale(R, R);
  g.translate(w / 2 + pad, h / 2 + pad);
  g.strokeStyle = color;
  g.fillStyle = color;
  g.lineWidth = Math.max(2.5, sz * 0.12);
  g.strokeRect(-w / 2, -h / 2, w, h);
  g.lineWidth = 1;
  const ins = Math.max(4, sz * 0.18);
  g.strokeRect(-w / 2 + ins, -h / 2 + ins, w - ins * 2, h - ins * 2);
  g.font = `800 ${sz}px ${DISPLAY}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(word, 0, sz * 0.05);
  let r = seed * 9301 + 49297;
  const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
  g.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 110; i++) {
    g.globalAlpha = 0.3 + rnd() * 0.6;
    g.fillRect((rnd() - 0.5) * w, (rnd() - 0.5) * h, 0.8 + rnd() * 2.4, 0.8 + rnd() * 1.4);
  }
  const art = { c, w: w + pad * 2, h: h + pad * 2 };
  if (stamps.size > 40) stamps.clear();
  // Don't freeze a fallback font into the cache
  if (document.fonts?.status !== 'loading') stamps.set(key, art);
  return art;
}

/**
 * A rubber stamp: double border, display type, ink gaps, rotated. `k` is the slam (0 → 1):
 * it scales down from 1.6× as the ink lands.
 */
export function drawStamp(g: CanvasRenderingContext2D, word: string, x: number, y: number, size: number, color: string, k: number, seed = 1, maxW = Infinity) {
  if (k <= 0) return;
  g.font = `800 ${size}px ${DISPLAY}`;
  const tw = g.measureText(word).width;
  const sz = tw + size * 1.6 > maxW ? size * (maxW / (tw + size * 1.6)) : size;
  const art = stampArt(word, Math.round(sz * 2) / 2, color, seed);
  const s = 1 + (1 - Math.min(1, k)) * 0.6;
  g.save();
  g.translate(x, y);
  g.rotate(-0.14);
  g.scale(s, s);
  g.globalAlpha *= Math.min(1, k * 1.6);
  g.drawImage(art.c, -art.w / 2, -art.h / 2, art.w, art.h);
  g.restore();
}
