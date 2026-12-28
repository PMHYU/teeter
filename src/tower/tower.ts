import { clamp, damp } from '../core/math';
import type { Mood } from '../render/face';
import { BLOCKS, type BlockSize } from '../render/palette';
import { drawBlock, type BlockKind, type BlockLook } from './blockArt';
import { classifyDrop, type DropResult } from './placement';

export interface Block extends BlockLook {
  w: number;       // meters
  h: number;       // meters
  y: number;       // bottom, meters
  x: number;       // horizontal offset from center, meters
  meters: number;  // score value
  size: BlockSize | -1;
  bornT: number;
  blinkTimer: number;
}

/** A block that isn't part of the tower: dropping in, or tumbling off after a fail. */
interface Loose {
  b: Block;
  px: number; py: number;   // meters (center)
  vx: number; vy: number;
  rot: number; vr: number;
  mode: 'land' | 'tumble';
  bounced: boolean;
  done: boolean;
  onLand?: () => void;
  /** DROP IT: judge the landing against the top block, then report it. */
  judge?: (r: DropResult) => void;
}

export interface View {
  ppm: number;           // pixels per meter
  cx: number;            // screen x of tower center
  anchorY: number;       // screen y where `focus` meters sits
  focus: number;         // meters
}

let seedCounter = 1;

export function makeBlock(kind: BlockKind, size: BlockSize | -1, color?: string): Block {
  const spec = size >= 0 ? BLOCKS[size as BlockSize] : null;
  const dims = kind === 'girder' ? { w: 4.2, h: 0.55 } : kind === 'base' ? { w: 4.6, h: 0.9 } : { w: spec!.w, h: spec!.h };
  return {
    kind, size,
    color: color ?? spec?.color ?? '#8d99ae',
    mood: 'happy', blink: 0, look: { x: 0, y: 0 }, crack: 0, squash: 0, sweat: false,
    seed: seedCounter++ * 1.37,
    w: dims.w, h: dims.h, y: 0, x: 0,
    meters: spec?.meters ?? 0,
    bornT: 0, blinkTimer: 1 + Math.random() * 3,
  };
}

export class Tower {
  blocks: Block[] = [];
  loose: Loose[] = [];
  stability = 100;
  /** Sway angle (radians) at the tower top, and its velocity. */
  theta = 0;
  omega = 0;
  /** 0..1 risk preview while the player considers a block. */
  preview = 0;
  previewSize: BlockSize | null = null;
  wind = 0;              // base gust strength, grows with level
  lockedScore = 0;       // score safe below the last girder
  collapsed = false;
  celebrate = 0;         // seconds of cheering left
  time = 0;
  private gust = 0;
  private gustTarget = 0;
  private gustTimer = 0;

  constructor() {
    const base = makeBlock('base', -1, '#9c6644');
    this.blocks.push(base);
  }

  get height(): number {
    const top = this.blocks[this.blocks.length - 1];
    return top.y + top.h;
  }

  get score(): number {
    return this.blocks.reduce((s, b) => s + b.meters, 0);
  }

  get danger(): number {
    return clamp(1 - this.stability / 100, 0, 1);
  }

  /** Horizontal displacement (meters) of a point at height y due to sway. */
  bendAt(y: number): number {
    const H = Math.max(this.height, 4);
    const k = y / H;
    return this.theta * H * k * k;
  }

  angleAt(y: number): number {
    const H = Math.max(this.height, 4);
    return 2 * this.theta * (y / H);
  }

  topCenter(): { x: number; y: number } {
    const top = this.blocks[this.blocks.length - 1];
    return { x: top.x + this.bendAt(this.height), y: this.height };
  }

  /** Drop a new block from above; `onLand` fires on impact (for slam juice). */
  dropBlock(b: Block, fromHeight: number, onLand: () => void) {
    b.y = this.height;
    b.bornT = this.time;
    b.mood = 'scared';
    this.loose.push({ b, px: b.x, py: fromHeight, vx: 0, vy: -6, rot: 0, vr: 0, mode: 'land', bounced: false, done: false, onLand });
  }

  /**
   * DROP IT: the player released `b` at horizontal position `x` (meters, screen frame).
   * It falls straight down; on impact the offset from the swaying top decides perfect / good / miss.
   */
  dropAt(b: Block, x: number, fromHeight: number, judge: (r: DropResult) => void) {
    b.y = this.height;
    b.bornT = this.time;
    this.loose.push({ b, px: x, py: fromHeight, vx: 0, vy: -4, rot: 0, vr: 0, mode: 'land', bounced: false, done: false, judge });
  }

  /** A failed block: falls, bonks the top, and tumbles off the side. */
  failBlock(b: Block, fromHeight: number, onHit: () => void) {
    b.mood = 'scream';
    this.loose.push({ b, px: this.topCenter().x, py: fromHeight, vx: 0, vy: -8, rot: 0, vr: 0, mode: 'tumble', bounced: false, done: false, onLand: onHit });
  }

  /** Blocks from `idx` up slide off toward `dir` and tumble away (TRUE TOWER tip). */
  topple(idx: number, dir: number) {
    const off = this.blocks.splice(idx);
    off.forEach((b, k) => {
      const cy = b.y + b.h / 2;
      this.loose.push({
        b, px: b.x + this.bendAt(cy), py: cy,
        vx: dir * (3 + k * 1.2 + Math.random() * 2), vy: 4 + k * 0.6 + Math.random() * 2,
        rot: 0, vr: dir * -(2.5 + Math.random() * 3),
        mode: 'tumble', bounced: true, done: false,
      });
    });
  }

  impulse(amount: number) {
    this.omega += amount;
  }

  damage(amount: number, dir: number) {
    this.stability = Math.max(0, this.stability - amount);
    this.impulse(dir * (0.12 + amount / 260));
    // Crack the top blocks
    const n = Math.min(this.blocks.length, 1 + Math.floor(amount / 15));
    for (let i = this.blocks.length - n; i < this.blocks.length; i++) {
      if (i > 0) this.blocks[i].crack = clamp(this.blocks[i].crack + amount / 70, 0, 1);
    }
  }

  heal(amount: number) {
    this.stability = Math.min(100, this.stability + amount);
    for (const b of this.blocks) b.crack = Math.max(0, b.crack - amount / 60);
  }

  update(dt: number) {
    this.time += dt;
    const d = this.danger;
    // Gusts: random targets, eased. Stronger with level wind and danger.
    this.gustTimer -= dt;
    if (this.gustTimer <= 0) {
      this.gustTimer = 0.8 + Math.random() * 1.6;
      this.gustTarget = (Math.random() * 2 - 1) * (this.wind * 0.6 + d * 0.5);
    }
    this.gust = damp(this.gust, this.gustTarget, 2, dt);

    // Preview: show the risk by driving extra sway at the tower's natural frequency.
    const previewAmp = this.preview * (0.25 + 0.6 * (this.previewSize ?? 0) / 2) * (0.6 + d);
    const H = Math.max(this.height, 4);
    const k = 22 / Math.sqrt(H / 4);       // taller = slower, lazier sway
    const c = 1.6 + 3.2 * (1 - d);          // less stable = less damping
    const forcing = this.gust * 0.8 + previewAmp * Math.sin(this.time * Math.sqrt(k)) * 0.9;
    const alpha = -k * this.theta - c * this.omega + forcing;
    this.omega += alpha * dt;
    this.theta += this.omega * dt;
    this.theta = clamp(this.theta, -0.25, 0.25);

    // Per-block life: blinking, squash recovery, moods
    const swayMag = Math.abs(this.theta) + Math.abs(this.omega) * 0.1;
    for (let i = 0; i < this.blocks.length; i++) {
      const b = this.blocks[i];
      b.blinkTimer -= dt;
      if (b.blinkTimer < 0) { b.blink = 1; b.blinkTimer = 2 + Math.random() * 4; }
      b.blink = Math.max(0, b.blink - dt * 8);
      b.squash = damp(b.squash, 0, 10, dt);
      if (!this.collapsed) b.mood = this.moodFor(i, swayMag);
      b.sweat = !this.collapsed && (d > 0.5 || (this.preview > 0.5 && (this.previewSize ?? 0) === 2));
      b.look = { x: clamp(-this.theta * 8, -1, 1), y: this.preview > 0.2 ? -1 : 0 };
    }
    this.celebrate = Math.max(0, this.celebrate - dt);

    // Loose blocks
    const G = 70; // m/s² (cartoon gravity)
    for (const l of this.loose) {
      if (l.done) continue;
      l.vy -= G * dt;
      l.px += l.vx * dt;
      l.py += l.vy * dt;
      l.rot += l.vr * dt;
      l.b.blink = 0;
      const topY = this.height;
      if (l.mode === 'land' && l.judge && l.py - l.b.h / 2 <= topY) {
        const top = this.blocks[this.blocks.length - 1];
        const r = classifyDrop(l.px - this.topCenter().x, top.w);
        const judge = l.judge;
        l.judge = undefined;
        if (r.kind === 'miss') {
          // Topples off the side it overhangs
          const dir = Math.sign(r.offset) || 1;
          l.mode = 'tumble';
          l.bounced = true;
          l.py = topY + l.b.h / 2;
          l.vy = 6;
          l.vx = dir * 6;
          l.vr = dir * -5;
        } else {
          l.done = true;
          l.b.y = topY;
          l.b.x = top.x + (r.kind === 'perfect' ? 0 : r.offset);
          l.b.squash = 1;
          this.blocks.push(l.b);
          // An off-center block kicks the tower toward its side
          this.impulse(r.offset * 0.06);
        }
        judge(r);
      } else if (l.mode === 'land' && l.py - l.b.h / 2 <= topY) {
        l.done = true;
        l.b.y = topY;
        l.b.squash = 1;
        l.b.mood = 'cheer';
        this.blocks.push(l.b);
        l.onLand?.();
      } else if (l.mode === 'tumble' && !l.bounced && l.py - l.b.h / 2 <= topY) {
        l.bounced = true;
        l.py = topY + l.b.h / 2;
        const dir = Math.random() < 0.5 ? -1 : 1;
        l.vy = 9;
        l.vx = dir * 7;
        l.vr = -dir * 7;
        l.onLand?.();
      } else if (l.py < -30) {
        l.done = true;
      }
    }
    this.loose = this.loose.filter((l) => !l.done);
  }

  private moodFor(i: number, swayMag: number): Mood {
    const b = this.blocks[i];
    const age = this.time - b.bornT;
    const d = this.danger;
    if (this.celebrate > 0) return 'cheer';
    if (age < 0.7 && i === this.blocks.length - 1) return 'cheer';
    if (this.preview > 0.3) {
      if (this.previewSize === 2) return i === this.blocks.length - 1 ? 'grit' : 'scared';
      if (this.previewSize === 1) return 'worried';
    }
    if (d > 0.7 || swayMag > 0.12) return 'scared';
    if (d > 0.35 || swayMag > 0.06) return 'worried';
    return (b.seed * 10) % 3 < 1 ? 'calm' : 'happy';
  }

  // ------------------------------------------------------------------ render
  render(g: CanvasRenderingContext2D, v: View, t: number) {
    const toY = (m: number) => v.anchorY - (m - v.focus) * v.ppm;
    for (const b of this.blocks) {
      const cyM = b.y + b.h / 2;
      const cx = v.cx + (b.x + this.bendAt(cyM)) * v.ppm;
      const cy = toY(cyM);
      g.save();
      g.translate(cx, cy);
      g.rotate(this.angleAt(cyM));
      drawBlock(g, b.w * v.ppm, b.h * v.ppm, b, t);
      g.restore();
    }
    for (const l of this.loose) {
      g.save();
      g.translate(v.cx + l.px * v.ppm, toY(l.py));
      g.rotate(l.rot);
      drawBlock(g, l.b.w * v.ppm, l.b.h * v.ppm, l.b, t);
      g.restore();
    }
  }

  /** Ghost preview of the block being considered, hovering above the top. */
  renderGhost(g: CanvasRenderingContext2D, v: View, size: BlockSize, t: number, alpha = 0.45, golden = false) {
    const spec = BLOCKS[size];
    const top = this.topCenter();
    const hover = 0.6 + Math.sin(t * 5) * 0.15;
    const cy = v.anchorY - (top.y + spec.h / 2 + hover - v.focus) * v.ppm;
    g.save();
    g.globalAlpha = alpha;
    g.translate(v.cx + top.x * v.ppm, cy);
    g.rotate(this.angleAt(top.y) * 1.3);
    drawBlock(g, spec.w * v.ppm, spec.h * v.ppm, { ...makeBlock(['brick', 'crate', 'monolith'][size] as BlockKind, size), mood: size === 2 ? 'grit' : 'calm', golden }, t);
    g.restore();
  }
}
