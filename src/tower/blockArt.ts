import { roundRect } from '../render/draw';
import { hatch } from '../render/blueprint';
import { BUILT, GOLD, LINE, PAPER, REDLINE, SURFACE } from '../render/palette';
import { boil, h1, scribbleFill, sketchCircle, sketchLine, sketchRect, type Pt } from '../render/sketch';
import { clamp } from '../core/math';
import type { Mood } from '../render/face';

export type BlockKind = 'brick' | 'crate' | 'monolith' | 'girder' | 'base';

export interface BlockLook {
  kind: BlockKind;
  color: string;
  mood: Mood;
  blink: number;
  look: { x: number; y: number };
  crack: number;      // 0..1
  squash: number;     // -1..1 (positive = squashed flat)
  sweat: boolean;
  golden?: boolean;
  seed: number;
  /** Blueprint state: an unbuilt plan, a built block, or redlined (tipped). Unset = flat color. */
  ink?: 'plan' | 'built' | 'red';
  /** 0..1: how much of the outline is drawn (pencil tracing). */
  draw?: number;
  /** 0..1: how far the scribble fill has swept (built / red). */
  fill?: number;
  /** Output: where the pencil is while this block is being drawn (device px), else undefined. */
  pen?: { x: number; y: number; mode: 'sketch' | 'ink' | 'red' };
}

/**
 * Draw one block centered at (0,0) in the current transform, size w×h pixels.
 * Flat and plain: one solid color per tier. Kinds differ by silhouette (wide / square / tall),
 * so meaning never relies on color alone.
 */
export function drawBlock(g: CanvasRenderingContext2D, w: number, h: number, b: BlockLook, t: number) {
  const sq = b.squash;
  const sw = w * (1 + sq * 0.18);
  const sh = h * (1 - sq * 0.22);
  g.save();
  g.translate(0, (h - sh) / 2);
  const x = -sw / 2, y = -sh / 2;

  if (b.kind === 'girder') {
    drawGirder(g, x, y, sw, sh, t);
    g.restore();
    return;
  }
  if (b.kind === 'base') {
    drawFoundation(g, x, y, sw, sh, t);
    g.restore();
    return;
  }
  if (b.ink) {
    drawInked(g, x, y, sw, sh, b, t);
    g.restore();
    return;
  }

  const color = b.golden ? GOLD : b.color;
  roundRect(g, x, y, sw, sh, 2);
  g.fillStyle = color;
  g.fill();
  // One quiet detail: a slightly darker bottom edge so stacked blocks read as separate
  g.fillStyle = 'rgba(0,0,0,0.18)';
  g.fillRect(x, y + sh - Math.max(2, sh * 0.06), sw, Math.max(2, sh * 0.06));

  if (b.crack > 0.05) {
    g.save();
    roundRect(g, x, y, sw, sh, 2);
    g.clip();
    drawCracks(g, x, y, sw, sh, b.crack, b.seed);
    g.restore();
  }

  if (b.golden) {
    // A single slow light sweep: the only animated thing on a block
    g.save();
    roundRect(g, x, y, sw, sh, 2);
    g.clip();
    const p = ((t * 0.35 + b.seed * 0.17) % 1.6) - 0.3;
    const gx = x + sw * p;
    const grad = g.createLinearGradient(gx - sw * 0.3, 0, gx + sw * 0.3, 0);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0.45)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(x, y, sw, sh);
    g.restore();
  }
  g.restore();
}

/** Graphite on navy paper: what a pencil leaves before the ink. */
export const PENCIL = 'rgba(200,214,240,0.78)';

/** Report where the pencil tip is (device pixels), so the game can draw the pencil there. */
function reportPen(g: CanvasRenderingContext2D, b: BlockLook, p: Pt | null, mode: 'sketch' | 'ink' | 'red') {
  if (!p) { b.pen = undefined; return; }
  const d = g.getTransform().transformPoint({ x: p.x, y: p.y });
  b.pen = { x: d.x, y: d.y, mode };
}

/**
 * Blueprint block, drawn by hand:
 * - plan: a dashed pencil sketch with construction lines and a light pencil hatch;
 * - built: the true outline is inked over the plan, then a zigzag scribble fills it white, and
 *   that hatch stays as the block's texture (double outline, hatched shadow on the paper);
 * - red: the same in red pen on paper, crossed out.
 * `draw` (outline) and `fill` (scribble) run 0..1 so a pencil can be seen doing it.
 */
function drawInked(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, b: BlockLook, t: number) {
  const seed = boil(t, b.seed * 13.7);
  const plan = b.ink === 'plan';
  const red = b.ink === 'red';
  const draw = clamp(b.draw ?? 1, 0, 1);
  const fill = plan ? 0 : clamp(b.fill ?? 1, 0, 1);
  let pen: Pt | null = null;
  let mode: 'sketch' | 'ink' | 'red' = 'sketch';

  // The plan stays visible under the ink until the scribble covers it
  if (fill < 1) {
    const k = plan ? draw : 1;
    g.save();
    g.globalAlpha *= 0.35 + 0.65 * k;
    g.fillStyle = 'rgba(11,35,80,0.8)';
    g.fillRect(x, y, w, h);
    hatch(g, x, y, w, h, 'rgba(200,214,240,0.12)', 7);
    g.restore();
    g.save();
    g.setLineDash([6, 4]);
    g.strokeStyle = PENCIL;
    g.lineWidth = 1.15;
    const tip = sketchRect(g, x + 0.6, y + 0.6, w - 1.2, h - 1.2, seed, { draw: plan ? draw : 1, over: 6, wob: 0.8 });
    g.restore();
    if (plan && draw < 1) pen = tip;
  }

  if (!plan) {
    const ink = red ? REDLINE : LINE;
    const paint = red ? PAPER : b.golden ? GOLD : BUILT;
    const hatchCol = red ? 'rgba(255,93,93,0.55)' : b.golden ? 'rgba(110,70,0,0.32)' : 'rgba(11,35,80,0.2)';
    mode = red ? 'red' : 'ink';
    // A hatched shadow on the paper, down-right, once the block is solid
    if (fill > 0.6 && !red) {
      g.save();
      g.globalAlpha *= (fill - 0.6) / 0.4;
      hatch(g, x + 4, y + 4, w, h, 'rgba(230,238,255,0.18)', 4);
      g.restore();
    }
    // 1) the true outline, inked over the plan
    g.strokeStyle = ink;
    g.lineWidth = 1.6;
    g.lineCap = 'round';
    const tip = sketchRect(g, x, y, w, h, seed + 5, { draw, over: 5, wob: 0.7 });
    if (draw < 1) pen = tip;
    // 2) the scribble fill, swept left to right; its hatch stays as the texture
    if (draw >= 1 && fill > 0) {
      g.strokeStyle = hatchCol;
      g.lineWidth = 1.1;
      const r = scribbleFill(g, x, y, w, h, fill, seed + 9, { spacing: Math.max(4.5, Math.min(7, h / 4)), fill: paint, jit: 1.1 });
      if (fill < 1) pen = r.tip;
      // Re-ink the outline over the paint
      g.strokeStyle = red ? REDLINE : b.golden ? '#fff3c4' : LINE;
      g.lineWidth = 1.6;
      sketchRect(g, x, y, w, h, seed + 5, { over: 5, wob: 0.7 });
    }
    if (fill >= 1) {
      // Double line: a thin inner offset, like a wall in section
      if (!red && w > 10 && h > 10) {
        g.strokeStyle = b.golden ? 'rgba(110,70,0,0.45)' : 'rgba(11,35,80,0.42)';
        g.lineWidth = 0.9;
        sketchRect(g, x + 3, y + 3, w - 6, h - 6, seed + 21, { over: 0, wob: 0.4 });
      }
      // A hairline under each block so stacked blocks read as separate
      g.fillStyle = 'rgba(11,35,80,0.35)';
      g.fillRect(x, y + h - 1.2, w, 1.2);
      if (red) {
        // Crossed out in red pen
        g.strokeStyle = REDLINE;
        g.lineWidth = 2;
        sketchLine(g, x + 3, y + 3, x + w - 3, y + h - 3, seed + 31, { over: 4, wob: 1.2 });
        sketchLine(g, x + w - 3, y + 3, x + 3, y + h - 3, seed + 37, { over: 4, wob: 1.2 });
      }
      if (b.golden) {
        g.save();
        g.beginPath();
        g.rect(x, y, w, h);
        g.clip();
        const p = ((t * 0.35 + b.seed * 0.17) % 1.6) - 0.3;
        const gx = x + w * p;
        const grad = g.createLinearGradient(gx - w * 0.3, 0, gx + w * 0.3, 0);
        grad.addColorStop(0, 'rgba(255,255,255,0)');
        grad.addColorStop(0.5, 'rgba(255,255,255,0.5)');
        grad.addColorStop(1, 'rgba(255,255,255,0)');
        g.fillStyle = grad;
        g.fillRect(x, y, w, h);
        g.restore();
      }
    }
  }
  if (b.crack > 0.05) {
    g.save();
    g.beginPath();
    g.rect(x, y, w, h);
    g.clip();
    drawCracks(g, x, y, w, h, b.crack, b.seed);
    g.restore();
  }
  reportPen(g, b, pen, mode);
}

/** Foundation: concrete in section (hatched), a firm sketched outline. */
function drawFoundation(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, t: number) {
  const seed = boil(t, 4.2);
  g.fillStyle = PAPER;
  g.fillRect(x, y, w, h);
  hatch(g, x, y, w, h, 'rgba(230,238,255,0.3)', 5);
  // Aggregate: a few pebbles in the concrete
  g.strokeStyle = 'rgba(230,238,255,0.45)';
  g.lineWidth = 1;
  for (let i = 0; i < Math.floor(w / 16); i++) {
    sketchCircle(g, x + 8 + h1(i * 3.3) * (w - 16), y + 4 + h1(i * 7.1) * (h - 8), 1.2 + h1(i) * 1.6, seed + i);
  }
  g.strokeStyle = LINE;
  g.lineWidth = 1.7;
  sketchRect(g, x + 0.75, y + 0.75, w - 1.5, h - 1.5, seed, { over: 6, wob: 0.6 });
}

/** An I-beam in elevation: two flanges, the web between, rivets drawn as little ink circles. */
function drawGirder(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, t: number) {
  const seed = boil(t, 7.7 + w);
  const fl = Math.max(2, h * 0.26);
  g.fillStyle = SURFACE;
  g.fillRect(x, y, w, h);
  hatch(g, x + 1, y + fl + 1, w - 2, h - fl * 2 - 2, 'rgba(230,238,255,0.14)', 5);
  g.strokeStyle = LINE;
  g.lineWidth = 1.5;
  g.lineCap = 'round';
  sketchRect(g, x, y, w, h, seed, { over: 5, wob: 0.5 });
  g.lineWidth = 1;
  sketchLine(g, x, y + fl, x + w, y + fl, seed + 3, { over: 3 });
  sketchLine(g, x, y + h - fl, x + w, y + h - fl, seed + 4, { over: 3 });
  // Rivets along both flanges
  g.lineWidth = 0.9;
  const n = Math.max(3, Math.floor(w / 18));
  for (let i = 0; i < n; i++) {
    const rx = x + ((i + 0.5) / n) * w;
    for (const [k, ry] of [y + fl / 2, y + h - fl / 2].entries()) {
      g.fillStyle = LINE;
      g.beginPath();
      g.arc(rx, ry, Math.max(0.8, fl * 0.2), 0, Math.PI * 2);
      g.fill();
      if (fl > 5) sketchCircle(g, rx, ry, fl * 0.32, seed + i * 2 + k);
    }
  }
}

function drawCracks(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, amount: number, seed: number) {
  let s = seed * 9301 + 49297;
  const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  g.strokeStyle = 'rgba(11,35,80,0.7)';
  g.lineWidth = 1.5;
  g.lineCap = 'round';
  const n = Math.ceil(amount * 3);
  for (let c = 0; c < n; c++) {
    let px = x + w * (0.15 + rnd() * 0.7);
    let py = rnd() < 0.5 ? y : y + h;
    const dir = py === y ? 1 : -1;
    g.beginPath();
    g.moveTo(px, py);
    const segs = 3 + Math.floor(amount * 3);
    for (let i = 0; i < segs; i++) {
      px += (rnd() - 0.5) * w * 0.25;
      py += dir * h * (0.1 + rnd() * 0.12) * amount;
      g.lineTo(px, py);
    }
    g.stroke();
  }
}
