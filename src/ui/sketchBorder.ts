/**
 * Hand-drawn borders for the DOM: an SVG of a sketched rectangle (bowed sides, corners that
 * cross) used as a stretched background, so cards and sheets match the canvas ink.
 * The stroke keeps its width however the box is stretched (non-scaling-stroke).
 */
import { h2 } from '../render/sketch';

function side(x0: number, y0: number, x1: number, y1: number, seed: number) {
  const mx = (x0 + x1) / 2 + h2(seed) * 0.6, my = (y0 + y1) / 2 + h2(seed + 1) * 0.6;
  return `M${x0.toFixed(1)} ${y0.toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${x1.toFixed(1)} ${y1.toFixed(1)}`;
}

/** `url("data:image/svg+xml,…")` of a sketched box outline. */
export function sketchBorder(seed: number, color: string, width = 1.4, dash = '') {
  const o = 0.9; // overshoot past the corners (viewBox units, 0..100)
  const a = 0.9, b = 99.1;
  const j = (k: number) => h2(seed + k) * 0.5;
  const d = [
    side(a - o, a + j(1), b + o, a + j(2), seed + 3),
    side(b + j(3), a - o, b + j(4), b + o, seed + 5),
    side(b + o, b + j(5), a - o, b + j(6), seed + 7),
    side(a + j(7), b + o, a + j(8), a - o, seed + 9),
  ].join('');
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100' preserveAspectRatio='none'><path d='${d}' fill='none' stroke='${color}' stroke-width='${width}' stroke-linecap='round' vector-effect='non-scaling-stroke'${dash ? ` stroke-dasharray='${dash}'` : ''}/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/** Install a few shared border variants as CSS variables on :root. */
export function installSketchBorders() {
  const r = document.documentElement.style;
  r.setProperty('--sk-ink', sketchBorder(3, '#e6eeff', 1.5));
  r.setProperty('--sk-ink2', sketchBorder(11, '#e6eeff', 1.5));
  r.setProperty('--sk-plan', sketchBorder(7, 'rgba(230,238,255,0.75)', 1.3, '6 4'));
  r.setProperty('--sk-plan2', sketchBorder(19, 'rgba(230,238,255,0.75)', 1.3, '6 4'));
  r.setProperty('--sk-accent', sketchBorder(5, '#ff5a1f', 1.8));
  r.setProperty('--sk-dark', sketchBorder(9, '#0b2350', 1.6));
}
