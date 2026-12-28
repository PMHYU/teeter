/**
 * Hand-drawn ink: every line in the blueprint goes through here. Strokes bow a little, overshoot
 * their corners like an architect's, and "boil" (re-jitter on a slow 3-frame loop, the classic
 * cartoon trick) so the drawing feels alive. Everything is deterministic per seed, and every
 * shape can be drawn partially (0..1) so a pencil can trace it in.
 */

/** Hash → [0, 1). Stable per input; used instead of Math.random so frames don't flicker. */
export function h1(n: number): number {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}
/** Hash → [-1, 1). */
export const h2 = (n: number) => h1(n) * 2 - 1;

let boilOn = true;
/** Reduced motion: lines hold still. */
export function setBoil(on: boolean) { boilOn = on; }

/** The current boil frame's seed offset: 3 drawings, cycled about 8 times a second. */
export function boil(t: number, seed = 0): number {
  return boilOn ? seed + (Math.floor(t * 8) % 3) * 17.31 : seed;
}

export interface Pt { x: number; y: number }

export interface StrokeOpts {
  /** 0..1: how much of the stroke is drawn (pencil tracing). */
  draw?: number;
  /** Corner overshoot in px (each end, randomized ±50%). */
  over?: number;
  /** Bow amount as a fraction of length. */
  bow?: number;
  /** Lateral wobble in px. */
  wob?: number;
}

/** Points of one sketched stroke (bowed, overshooting), sampled for partial drawing. */
export function strokePoints(x0: number, y0: number, x1: number, y1: number, seed: number, o: StrokeOpts = {}): Pt[] {
  const dx = x1 - x0, dy = y1 - y0;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len;
  const over = o.over ?? 0;
  const a = over * (0.5 + h1(seed + 1)), b = over * (0.5 + h1(seed + 2));
  const sx = x0 - ux * a, sy = y0 - uy * a;
  const ex = x1 + ux * b, ey = y1 + uy * b;
  const bow = Math.min((o.bow ?? 0.012) * len, 3) * h2(seed + 3);
  const wob = o.wob ?? 0.6;
  const n = Math.max(2, Math.min(10, Math.ceil(len / 24)));
  const pts: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    const off = bow * 4 * k * (1 - k) + (i > 0 && i < n ? h2(seed + 10 + i) * wob : 0);
    pts.push({ x: sx + (ex - sx) * k - uy * off, y: sy + (ey - sy) * k + ux * off });
  }
  return pts;
}

/** Trace a polyline up to `draw` (0..1) of its length; returns the pen tip. */
type PathLike = Pick<CanvasRenderingContext2D, 'moveTo' | 'lineTo'>;

export function tracePoly(g: PathLike, pts: Pt[], draw = 1, move = true): Pt {
  if (pts.length < 2 || draw <= 0) return pts[0];
  let total = 0;
  for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y);
  let left = total * Math.min(1, draw);
  if (move) g.moveTo(pts[0].x, pts[0].y);
  else g.lineTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i - 1], q = pts[i];
    const d = Math.hypot(q.x - p.x, q.y - p.y);
    if (d >= left) {
      const k = d > 0 ? left / d : 0;
      const tip = { x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k };
      g.lineTo(tip.x, tip.y);
      return tip;
    }
    g.lineTo(q.x, q.y);
    left -= d;
  }
  return pts[pts.length - 1];
}

/** One sketched line. Strokes with the current strokeStyle/lineWidth. Returns the tip. */
export function sketchLine(g: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, seed: number, o: StrokeOpts = {}): Pt {
  g.beginPath();
  const tip = tracePoly(g, strokePoints(x0, y0, x1, y1, seed, o), o.draw ?? 1);
  g.stroke();
  return tip;
}

/**
 * A sketched rectangle: four strokes whose corners cross, traced clockwise from the bottom-left
 * (where a pencil would start). `draw` 0..1 spreads over the perimeter. Returns the tip.
 */
export function sketchRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, seed: number, o: StrokeOpts = {}): Pt {
  const draw = o.draw ?? 1;
  const sides: [number, number, number, number][] = [
    [x, y + h, x, y], [x, y, x + w, y], [x + w, y, x + w, y + h], [x + w, y + h, x, y + h],
  ];
  const lens = [h, w, h, w];
  const per = lens.reduce((a, b) => a + b, 0) || 1;
  let left = draw * per;
  let tip: Pt = { x, y: y + h };
  g.beginPath();
  for (let i = 0; i < 4 && left > 0; i++) {
    const k = Math.min(1, left / (lens[i] || 1));
    const [a, b, c, d] = sides[i];
    tip = tracePoly(g, strokePoints(a, b, c, d, seed + i * 7.7, o), k);
    left -= lens[i];
  }
  g.stroke();
  return tip;
}

/** A sketched circle: a slightly open loop that overlaps itself, like a quick freehand. */
export function sketchCircle(g: CanvasRenderingContext2D, cx: number, cy: number, r: number, seed: number, o: { draw?: number } = {}) {
  const n = 18;
  const start = h1(seed) * Math.PI * 2;
  const sweep = Math.PI * 2 * (1.06 + h1(seed + 1) * 0.08) * (o.draw ?? 1);
  g.beginPath();
  for (let i = 0; i <= n; i++) {
    const a = start + (i / n) * sweep;
    const rr = r * (1 + h2(seed + i) * 0.035) + (i / n) * r * 0.06;
    const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr;
    if (i === 0) g.moveTo(px, py);
    else g.lineTo(px, py);
  }
  g.stroke();
}

/** Endpoints of the "/" hatch line x + y = u inside a rect, lower-left first. */
function hatchSeg(u: number, x: number, y: number, w: number, h: number): [Pt, Pt] | null {
  const xa = Math.max(x, u - (y + h)), xb = Math.min(x + w, u - y);
  if (xb <= xa) return null;
  return [{ x: xa, y: u - xa }, { x: xb, y: u - xb }];
}

export interface ScribbleOpts {
  spacing?: number;
  /** Jitter of each zigzag turn in px. */
  jit?: number;
}

/**
 * Zigzag 45° pencil scribble across a rect, swept left → right like a right hand hatching.
 * `progress` 0..1 is how far the sweep has gone. Strokes with the current style; returns the
 * pen tip and `front` (the x + y value the sweep has reached, for filling behind it).
 */
export function scribbleFill(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, progress: number, seed: number, o: ScribbleOpts & { fill?: string } = {}): { tip: Pt; front: number } {
  const s = o.spacing ?? 6;
  const jit = o.jit ?? 1.2;
  const u0 = x + y, u1 = x + w + y + h;
  const pts: Pt[] = [];
  let k = 0;
  for (let u = u0 + s * 0.5; u < u1; u += s, k++) {
    const seg = hatchSeg(u, x, y, w, h);
    if (!seg) continue;
    const [a, b] = seg;
    const ja = { x: a.x + h2(seed + k * 3.1) * jit, y: a.y + h2(seed + k * 5.3) * jit };
    const jb = { x: b.x + h2(seed + k * 7.9) * jit, y: b.y + h2(seed + k * 2.7) * jit };
    // Zigzag: up one line, down the next
    if (k % 2 === 0) pts.push(ja, jb);
    else pts.push(jb, ja);
  }
  if (pts.length < 2) return { tip: { x, y: y + h }, front: u1 };
  const path = new Path2D();
  const tip = tracePoly(path, pts, progress);
  const front = progress >= 1 ? u1 + h : tip.x + tip.y + s * 0.5;
  // Paint lands behind the pencil, then the scribble on top
  if (o.fill) {
    g.fillStyle = o.fill;
    fillBehind(g, x, y, w, h, front);
  }
  g.save();
  g.beginPath();
  g.rect(x - 1, y - 1, w + 2, h + 2);
  g.clip();
  g.stroke(path);
  g.restore();
  return { tip, front };
}

/** Fill the part of a rect the scribble sweep has passed (x + y < front). */
export function fillBehind(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, front: number) {
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.beginPath();
  g.moveTo(x - h, y);
  g.lineTo(front - y, y);
  g.lineTo(front - (y + h), y + h);
  g.lineTo(x - h, y + h);
  g.closePath();
  g.fill();
  g.restore();
}

/** Handwriting-ish text that writes itself in, character by character (0..1). */
export function inkText(g: CanvasRenderingContext2D, str: string, x: number, y: number, k: number, font: string, color: string, align: CanvasTextAlign = 'center') {
  if (k <= 0) return;
  const n = Math.ceil(str.length * Math.min(1, k));
  g.save();
  g.font = font;
  g.fillStyle = color;
  g.textBaseline = 'middle';
  const full = g.measureText(str).width;
  const x0 = align === 'center' ? x - full / 2 : align === 'right' ? x - full : x;
  g.textAlign = 'left';
  g.fillText(str.slice(0, n), x0, y);
  g.restore();
}
