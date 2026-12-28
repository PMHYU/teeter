import { clamp, easeOutBack } from '../core/math';
import { INK, FONT } from '../render/palette';

interface Particle {
  x: number; y: number; vx: number; vy: number;
  life: number; max: number; size: number; color: string;
  kind: 'dot' | 'square' | 'star' | 'dust' | 'confetti' | 'puff' | 'scrap';
  rot: number; vr: number; gravity: number; world: boolean;
}

interface Floater {
  text: string; x: number; y: number; t: number; dur: number;
  color: string; size: number; world: boolean;
}

/** Juice: particles, screen shake, hit-stop, floating text, haptics. */
export class Fx {
  particles: Particle[] = [];
  floaters: Floater[] = [];
  trauma = 0;            // 0..1, shake = trauma^2
  hitstop = 0;           // seconds of frozen time remaining
  slowmo = 1;            // time scale
  reducedMotion = false;
  private shakeT = 0;

  /** Shake offset for this frame. */
  shake(): { x: number; y: number; r: number } {
    if (this.reducedMotion || this.trauma <= 0) return { x: 0, y: 0, r: 0 };
    const s = this.trauma * this.trauma;
    const t = this.shakeT * 40;
    return {
      x: (Math.sin(t * 1.3) + Math.sin(t * 2.7) * 0.5) * 14 * s,
      y: (Math.cos(t * 1.7) + Math.sin(t * 3.1) * 0.5) * 12 * s,
      r: Math.sin(t * 1.1) * 0.025 * s,
    };
  }

  addTrauma(a: number) { this.trauma = clamp(this.trauma + a, 0, 1); }
  freeze(sec: number) { if (!this.reducedMotion) this.hitstop = Math.max(this.hitstop, sec); }

  haptic(pattern: number | number[]) {
    // Browsers block vibration before the first real tap; don't spam errors.
    if (this.reducedMotion || !(navigator as any).userActivation?.hasBeenActive) return;
    try { navigator.vibrate?.(pattern); } catch { /* unsupported */ }
  }

  burst(x: number, y: number, n: number, opts: Partial<Particle> & { colors?: string[]; speed?: number; spread?: number; angle?: number } = {}) {
    if (this.reducedMotion) n = Math.ceil(n / 3);
    const colors = opts.colors ?? ['#fff'];
    const speed = opts.speed ?? 300;
    const spread = opts.spread ?? Math.PI * 2;
    const angle = opts.angle ?? -Math.PI / 2;
    for (let i = 0; i < n; i++) {
      const a = angle + (Math.random() - 0.5) * spread;
      const sp = speed * (0.35 + Math.random() * 0.65);
      const life = (opts.life ?? 0.7) * (0.6 + Math.random() * 0.6);
      this.particles.push({
        x, y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        life, max: life,
        size: (opts.size ?? 6) * (0.6 + Math.random() * 0.8),
        color: colors[i % colors.length],
        kind: opts.kind ?? 'dot',
        rot: Math.random() * 6, vr: (Math.random() - 0.5) * 12,
        gravity: opts.gravity ?? 600,
        world: opts.world ?? false,
      });
    }
  }

  /** A cartoon dust cloud: a few outlined puffs that bloom and drift. */
  puff(x: number, y: number, n: number, size = 10, spread = Math.PI, angle = -Math.PI / 2, speed = 90) {
    this.burst(x, y, n, { kind: 'puff', size, speed, spread, angle, gravity: -30, life: 0.65, colors: ['#123067'] });
  }

  float(text: string, x: number, y: number, opts: { color?: string; size?: number; dur?: number; world?: boolean } = {}) {
    this.floaters.push({ text, x, y, t: 0, dur: opts.dur ?? 1.1, color: opts.color ?? '#fff', size: opts.size ?? 34, world: opts.world ?? false });
  }

  update(dt: number) {
    this.shakeT += dt;
    this.trauma = Math.max(0, this.trauma - dt * 1.6);
    for (const p of this.particles) {
      p.life -= dt;
      p.vy += p.gravity * dt;
      const drag = p.kind === 'dust' || p.kind === 'puff' ? 3.2 : p.kind === 'scrap' ? 2.2 : 0.4;
      p.vx *= Math.exp(-drag * dt);
      p.vy *= Math.exp(-drag * dt * 0.5);
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const f of this.floaters) f.t += dt;
    this.floaters = this.floaters.filter((f) => f.t < f.dur);
  }

  renderParticles(g: CanvasRenderingContext2D, world: boolean) {
    for (const p of this.particles) {
      if (p.world !== world) continue;
      const k = clamp(p.life / p.max, 0, 1);
      g.save();
      if (p.kind === 'puff') {
        g.restore();
        drawPuff(g, p.x, p.y, p.size * (1.6 - k * 0.6), k, p.rot, p.color);
        continue;
      }
      g.globalAlpha = p.kind === 'dust' ? k * 0.6 : Math.min(1, k * 2);
      g.translate(p.x, p.y);
      g.rotate(p.rot);
      g.fillStyle = p.color;
      const s = p.kind === 'dust' ? p.size * (2 - k) : p.size * (0.5 + k * 0.5);
      if (p.kind === 'scrap') {
        // A scrap of blueprint paper, tumbling (its width flips as it turns)
        const fl = Math.cos(p.rot * 2.3);
        g.fillStyle = p.color;
        g.fillRect((-s / 2) * fl, -s / 3, s * fl, (s * 2) / 3);
        g.strokeStyle = 'rgba(230,238,255,0.8)';
        g.lineWidth = 0.8;
        g.strokeRect((-s / 2) * fl, -s / 3, s * fl, (s * 2) / 3);
      } else if (p.kind === 'square' || p.kind === 'confetti') {
        g.fillRect(-s / 2, -s / (p.kind === 'confetti' ? 4 : 2), s, p.kind === 'confetti' ? s / 2 : s);
      } else if (p.kind === 'star') {
        star(g, s);
      } else {
        g.beginPath();
        g.arc(0, 0, s / 2, 0, Math.PI * 2);
        g.fill();
      }
      g.restore();
    }
  }

  renderFloaters(g: CanvasRenderingContext2D, world: boolean) {
    for (const f of this.floaters) {
      if (f.world !== world) continue;
      const k = f.t / f.dur;
      const pop = easeOutBack(Math.min(1, f.t / 0.25));
      const alpha = k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1;
      g.save();
      g.globalAlpha = alpha;
      g.translate(f.x, f.y - k * 60);
      g.scale(pop, pop);
      g.font = `900 ${f.size}px ${FONT}`;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.lineJoin = 'round';
      g.lineWidth = Math.max(5, f.size / 5);
      g.strokeStyle = INK;
      g.strokeText(f.text, 0, 0);
      g.fillStyle = f.color;
      g.fillText(f.text, 0, 0);
      g.restore();
    }
  }
}

/** Three overlapping circles with an ink outline, filled with paper: a cartoon puff. */
function drawPuff(g: CanvasRenderingContext2D, x: number, y: number, r: number, k: number, seed: number, fill: string) {
  g.save();
  g.globalAlpha *= Math.min(1, k * 1.8);
  const blobs: [number, number, number][] = [[0, 0, 1], [-0.7, 0.25, 0.72], [0.68, 0.2, 0.78], [0.1, -0.45, 0.6]];
  g.translate(x, y);
  g.rotate(Math.sin(seed) * 0.4);
  g.beginPath();
  for (const [bx, by, br] of blobs) {
    g.moveTo(bx * r + br * r, by * r);
    g.arc(bx * r, by * r, br * r, 0, Math.PI * 2);
  }
  g.lineWidth = 2.2;
  g.strokeStyle = 'rgba(230,238,255,0.85)';
  g.stroke();
  g.fillStyle = fill;
  g.fill();
  g.restore();
}

function star(g: CanvasRenderingContext2D, s: number) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? s : s * 0.45;
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
    g.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  g.closePath();
  g.fill();
}
