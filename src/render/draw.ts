import { DISPLAY, EDGE, FONT, MONO, SURFACE } from './palette';

export function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  r = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

/**
 * Flat panel: solid surface, hairline edge (in `accent` when it isn't white). No shadows, no glow.
 * Kept the old name/signature so every caller restyled at once.
 */
export function chunky(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, accent: string, _glow = 0, _line = 1) {
  const light = /^#(f|e)/i.test(accent) || accent === 'white';
  roundRect(g, x, y, w, h, Math.min(r, 8));
  g.fillStyle = SURFACE;
  g.fill();
  g.lineWidth = 1;
  g.strokeStyle = light ? EDGE : accent;
  g.stroke();
}

export interface TextOpts {
  /** Use the signature display face. */
  display?: boolean;
  /** Use the drafting mono face. */
  mono?: boolean;
  size?: number;
  color?: string;
  stroke?: string | null;
  align?: CanvasTextAlign;
  baseline?: CanvasTextBaseline;
  weight?: number;
  maxWidth?: number;
  /** Extra letter spacing in px (headings). */
  spacing?: number;
  /** Neon glow radius (0 = none). Defaults to a soft glow for colored text. */
  glow?: number;
}

/** Outlined cartoon text. */
export function text(g: CanvasRenderingContext2D, str: string, x: number, y: number, o: TextOpts = {}) {
  const size = o.size ?? 24;
  g.font = o.display ? `800 ${size}px ${DISPLAY}` : `${o.weight ?? 700} ${size}px ${o.mono ? MONO : FONT}`;
  g.textAlign = o.align ?? 'center';
  g.textBaseline = o.baseline ?? 'middle';
  const ls = g as unknown as { letterSpacing?: string };
  const spaced = o.spacing && 'letterSpacing' in g;
  if (spaced) ls.letterSpacing = `${o.spacing}px`;
  let scale = 1;
  if (o.maxWidth) {
    const w = g.measureText(str).width;
    if (w > o.maxWidth) scale = o.maxWidth / w;
  }
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);
  const color = o.color ?? '#fff';
  if (o.stroke) {
    g.lineJoin = 'round';
    g.lineWidth = Math.max(2, size / 10);
    g.strokeStyle = o.stroke;
    g.strokeText(str, 0, 0);
  }
  const glow = o.glow ?? 0;
  if (glow > 0) { g.shadowColor = color; g.shadowBlur = glow; }
  g.fillStyle = color;
  g.fillText(str, 0, 0);
  g.restore();
  if (spaced) ls.letterSpacing = '0px';
}

/** Emoji rendering at a given size (centered). */
export function emoji(g: CanvasRenderingContext2D, e: string, x: number, y: number, size: number) {
  g.font = `${size}px 'Segoe UI Emoji', 'Apple Color Emoji', 'Noto Color Emoji', sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#000';
  g.fillText(e, x, y + size * 0.05);
}

export function circle(g: CanvasRenderingContext2D, x: number, y: number, r: number, fill?: string, stroke?: string, lw = 4) {
  g.beginPath();
  g.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.lineWidth = lw; g.strokeStyle = stroke; g.stroke(); }
}

export function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, ((n >> 16) & 255) + amt));
  const gg = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt));
  const b = Math.max(0, Math.min(255, (n & 255) + amt));
  return `rgb(${r},${gg},${b})`;
}

/**
 * The wordmark: TEETER with the last R leaning off the stack and rocking.
 * Drawn left-to-right so the R pivots on its own bottom-left corner.
 */
export function wordmark(g: CanvasRenderingContext2D, cx: number, y: number, size: number, t: number, color: string, accent: string) {
  g.save();
  g.font = `800 ${size}px ${DISPLAY}`;
  g.textBaseline = 'alphabetic';
  g.textAlign = 'left';
  const ls = g as unknown as { letterSpacing?: string };
  const sp = size * 0.04;
  if ('letterSpacing' in g) ls.letterSpacing = `${sp}px`;
  const head = 'TEETE';
  const wHead = g.measureText(head).width;
  const wR = g.measureText('R').width;
  const x0 = cx - (wHead + wR) / 2;
  const base = y + size * 0.36;
  g.fillStyle = color;
  g.fillText(head, x0, base);
  const lean = -0.16 - Math.sin(t * 1.6) * 0.05;
  g.translate(x0 + wHead, base);
  g.rotate(-lean);
  g.fillStyle = accent;
  g.fillText('R', 0, 0);
  if ('letterSpacing' in g) ls.letterSpacing = '0px';
  g.restore();
}
