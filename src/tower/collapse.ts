import type { Tower, View } from './tower';
import { drawBlock } from './blockArt';
import { LINE, PAPER } from '../render/palette';
import { hatch } from '../render/blueprint';
import { boil, sketchCircle } from '../render/sketch';

type MatterNS = typeof import('matter-js');
type Body = import('matter-js').Body;

/** Ball radius (m) and the swing's gravity (m/s², stronger than real: cartoon weight). It is let go
 *  out of sight as the camera starts pulling back, and falls into view as the zoom settles. */
const BALL_R = 0.72, SWING_G = 22;
/** The camera's pull-back takes about this long (s); the ball never shows up before then. */
const ZOOM_SETTLE = 1.0;

export interface CollapseOpts {
  /** Swing a wrecking ball into the tower (else it just falls). */
  ball?: boolean;
  /** The ball connects: world position (m) and how fast it was going. */
  onImpact?: (x: number, y: number, speed: number) => void;
  /** The ball swings into view (time for the whoosh). */
  onEnter?: () => void;
  /** What the (fixed) collapse camera shows, in m: top edge, and half its width around the tower.
   *  The ball starts just outside it and the chain's pivot hangs above it. */
  viewTop?: number;
  viewHalfW?: number;
}

/**
 * The collapse: every block goes to a real rigid-body sim (Matter.js, lazy-loaded), so each fall
 * is different. With a ball: the blocks stand frozen while the camera pulls back; then a wrecking
 * ball, hanging on a chain from above the screen and held just out of sight, is let go. Gravity
 * alone swings it down its arc, faster and faster, into the tower; the first contact knocks
 * everything loose. The ball is a pendulum we integrate directly (a physics-engine constraint
 * this long is unstable), so it always follows its arc.
 * Units: 1 unit = 1 cm (Matter likes pixel-ish sizes).
 */
export class Collapse {
  private M!: MatterNS;
  private engine!: import('matter-js').Engine;
  private bodies: { body: Body; idx: number }[] = [];
  ready = false;
  time = 0;
  /** Camera hint: average height of debris in meters. */
  centroid = 0;
  maxSpread = 4;
  // Wrecking ball (cm, Matter's world units; y grows downward)
  private ball: { x: number; y: number; vx: number; vy: number } | null = null;
  /** After the hit: a solid stand-in that follows the ball, so debris bounces off it. */
  private ballBody: Body | null = null;
  private pivot = { x: 0, y: 0 };
  /** Chain length (m), swing angle (rad, 0 = hanging straight down) and its rate. */
  private chain = 0;
  private theta = 0;
  private omega = 0;
  /** Where the ball waits, out of sight, before it is let go. */
  private startTheta = 0;
  private dir = 1;
  private released = false;
  private entered = false;
  /** When to let go (s): early enough to enter just as the zoom settles. */
  private releaseAt = 0;
  private halfW = 6;
  private viewTop = 20;
  /** Seconds since impact (null until it hits). */
  hitT: number | null = null;
  private opts: CollapseOpts = {};

  constructor(private tower: Tower) {}

  /** Height (m) the camera must keep in view. */
  get top() { return this.tower.height; }

  async start(dir: number, opts: CollapseOpts = {}) {
    this.opts = opts;
    this.dir = dir;
    this.M = await import('matter-js');
    const M = this.M;
    this.engine = M.Engine.create({ gravity: { x: 0, y: 1, scale: 0.0012 } });
    const S = 100;
    const ground = M.Bodies.rectangle(0, 50, 20000, 100, { isStatic: true, friction: 0.9 });
    M.Composite.add(this.engine.world, ground);
    const t = this.tower;
    const frozen = !!opts.ball;
    t.blocks.forEach((b, idx) => {
      const cyM = b.y + b.h / 2;
      const body = M.Bodies.rectangle((b.x + t.bendAt(cyM)) * S, -cyM * S, b.w * S, b.h * S, {
        angle: t.angleAt(cyM),
        friction: 0.6,
        restitution: 0.25,
        density: idx === 0 ? 0.01 : 0.002,
        chamfer: { radius: Math.min(b.w, b.h) * S * 0.15 },
      });
      // Freeze (keeping real mass for later): the ball has to knock them loose
      if (idx === 0 || frozen) M.Body.setStatic(body, true);
      else this.kick(body, cyM, dir);
      M.Composite.add(this.engine.world, body);
      this.bodies.push({ body, idx });
      b.mood = 'scream';
      b.sweat = false;
    });
    if (frozen) {
      // Swing from the side the tower isn't leaning to, so it's knocked the way it leans
      const H = Math.max(t.height, 2);
      const hitY = Math.min(H - 0.4, Math.max(1.6, H * 0.55));
      // The chain hangs from above the top of the screen (no crane in sight); its lowest point
      // is at the hit height, just short of the tower's axis
      const view = (this.viewTop = opts.viewTop ?? H + 6);
      const halfW = (this.halfW = opts.viewHalfW ?? 6);
      const pivotY = view + 3.5;
      this.chain = pivotY - hitY;
      this.pivot = { x: -dir * 0.6 * S, y: -pivotY * S };
      // Held back high on the far side, just out of view (off the side or above the top), so it
      // falls in from there and gains its speed on the way down
      let th = 1.0;
      for (; th < 1.5; th += 0.02) {
        const p = this.onArc(-dir * th);
        if (Math.abs(p.x / S) > halfW + BALL_R + 0.3 || -p.y / S - BALL_R > view + 0.3) break;
      }
      this.startTheta = -dir * th;
      const p = this.onArc(this.startTheta);
      this.ball = { x: p.x, y: p.y, vx: 0, vy: 0 };
      // On a wide screen it starts just above a top corner and would drop in at once: hold it there
      // until the camera has pulled back
      this.releaseAt = Math.max(0, ZOOM_SETTLE - this.timeToEnter());
    }
    this.ready = true;
  }

  private kick(body: Body, cyM: number, dir: number) {
    const k = cyM / Math.max(this.tower.height, 1);
    this.M.Body.setVelocity(body, { x: dir * (2 + k * 9) + (Math.random() - 0.5) * 3, y: -Math.random() * 3 * k });
    this.M.Body.setAngularVelocity(body, (Math.random() - 0.5) * 0.12 + dir * 0.03);
  }

  /** How long (s) after release the ball first shows on screen. */
  private timeToEnter() {
    let th = this.startTheta, om = 0, t = 0;
    const h = 1 / 240;
    while (t < 4) {
      om += -(SWING_G / this.chain) * Math.sin(th) * h;
      th += om * h;
      t += h;
      if (this.inView(this.onArc(th))) return t;
    }
    return t;
  }

  private inView(p: { x: number; y: number }) {
    return Math.abs(p.x / 100) < this.halfW + BALL_R && -p.y / 100 - BALL_R < this.viewTop;
  }

  /** Ball position (cm) on its arc at angle `th`. */
  private onArc(th: number) {
    return { x: this.pivot.x + Math.sin(th) * this.chain * 100, y: this.pivot.y + Math.cos(th) * this.chain * 100 };
  }

  /** Does the ball overlap any (still frozen) block? Circle vs each body's bounding box. */
  private touching() {
    const b = this.ball!;
    const r = BALL_R * 100 * 0.95;
    for (const { body, idx } of this.bodies) {
      if (idx === 0) continue;
      const { min, max } = body.bounds;
      const cx = Math.max(min.x, Math.min(b.x, max.x)), cy = Math.max(min.y, Math.min(b.y, max.y));
      if ((b.x - cx) ** 2 + (b.y - cy) ** 2 < r * r) return true;
    }
    return false;
  }

  private impact() {
    const M = this.M;
    const ball = this.ball!;
    this.hitT = 0;
    // Matter units: cm per 1/60 s
    const v = { x: (ball.vx * 100) / 60, y: (ball.vy * 100) / 60 };
    for (const { body, idx } of this.bodies) {
      if (idx === 0) continue;
      M.Body.setStatic(body, false);
      // Blocks near the ball take the hit; the rest are dragged along
      const d = Math.hypot(body.position.x - ball.x, body.position.y - ball.y) / 100;
      const near = Math.max(0, 1 - d / 4);
      const vx = Math.max(-9, Math.min(9, v.x * (0.15 + near * 0.35))) + (Math.random() - 0.5) * 1.5;
      M.Body.setVelocity(body, { x: vx, y: -near * 3 * Math.random() });
      M.Body.setAngularVelocity(body, (Math.random() - 0.5) * 0.2 + this.dir * near * 0.12);
    }
    // The ball loses most of its speed in the wreck, then swings on through, solid from now on
    this.omega *= 0.65;
    this.ballBody = M.Bodies.circle(ball.x, ball.y, BALL_R * 100, { isStatic: true, friction: 0.2, restitution: 0.3 });
    M.Composite.add(this.engine.world, this.ballBody);
    this.opts.onImpact?.(ball.x / 100, -ball.y / 100, Math.hypot(v.x, v.y));
  }

  update(dt: number) {
    if (!this.ready) return;
    this.time += dt;
    const M = this.M;
    const ball = this.ball;
    if (ball && !this.released) {
      // Let go from rest, out of sight, while the camera pulls back
      if (this.time < this.releaseAt) return;
      this.released = true;
      this.theta = this.startTheta;
      this.omega = 0;
    } else if (ball) {
      // The swing: a pendulum, integrated in small steps
      const n = 4, h = dt / n;
      for (let i = 0; i < n; i++) {
        this.omega += -(SWING_G / this.chain) * Math.sin(this.theta) * h;
        this.theta += this.omega * h;
      }
      const p = this.onArc(this.theta);
      ball.x = p.x;
      ball.y = p.y;
      ball.vx = Math.cos(this.theta) * this.omega * this.chain;
      ball.vy = -Math.sin(this.theta) * this.omega * this.chain;
      if (!this.entered && this.inView(ball)) {
        this.entered = true;
        this.opts.onEnter?.();
      }
      if (this.hitT === null && this.touching()) this.impact();
      if (this.ballBody) {
        M.Body.setPosition(this.ballBody, { x: ball.x, y: ball.y });
        M.Body.setVelocity(this.ballBody, { x: (ball.vx * 100) / 60, y: (ball.vy * 100) / 60 });
      }
    }
    if (this.hitT !== null) this.hitT += dt;
    const step = 1000 / 120;
    let ms = dt * 1000;
    while (ms > 0) {
      M.Engine.update(this.engine, Math.min(step, ms));
      ms -= step;
      // No catapults: a girder levered by the falling stack can fling the blocks on it sky-high.
      // Debris may hop, never launch (upward speed capped at ~4.5 m/s)
      for (const { body, idx } of this.bodies) {
        if (idx !== 0 && body.velocity.y < -7.5) M.Body.setVelocity(body, { x: body.velocity.x, y: -7.5 });
      }
    }
    let sum = 0, minX = 0, maxX = 0;
    for (const { body, idx } of this.bodies) {
      if (idx === 0) continue;
      sum += -body.position.y / 100;
      minX = Math.min(minX, body.position.x / 100);
      maxX = Math.max(maxX, body.position.x / 100);
      const b = this.tower.blocks[idx];
      if (this.time > 1.2 && body.speed < 0.5) b.mood = 'dizzy';
      else if (b.mood !== 'dizzy') b.mood = 'scream';
    }
    this.centroid = sum / Math.max(1, this.bodies.length - 1);
    this.maxSpread = Math.min(16, Math.max(4, maxX - minX));
  }

  render(g: CanvasRenderingContext2D, v: View, t: number) {
    if (!this.ready) return;
    const sx = (x: number) => v.cx + (x / 100) * v.ppm;
    const sy = (y: number) => v.anchorY - (-y / 100 - v.focus) * v.ppm;
    for (const { body, idx } of this.bodies) {
      const b = this.tower.blocks[idx];
      g.save();
      g.translate(sx(body.position.x), sy(body.position.y));
      g.rotate(body.angle);
      drawBlock(g, b.w * v.ppm, b.h * v.ppm, b, t);
      g.restore();
    }
    if (this.ball) this.renderBall(g, sx, sy, v.ppm, t);
  }

  /** The crane jib, the chain (links) and the ball, in blueprint ink. */
  private renderBall(g: CanvasRenderingContext2D, sx: (x: number) => number, sy: (y: number) => number, ppm: number, t: number) {
    const ball = this.ball!;
    const px = sx(this.pivot.x), py = sy(this.pivot.y);
    const bx = sx(ball.x), by = sy(ball.y);
    const r = BALL_R * ppm;
    const seed = boil(t, 61);
    g.save();
    g.lineCap = 'round';
    // Chain: alternating links from the pivot (above the screen) down to the ball; only the
    // visible stretch is drawn
    const dx = bx - px, dy = by - py;
    const len = Math.hypot(dx, dy);
    const n = Math.max(4, Math.floor(len / 9));
    const ang = Math.atan2(dy, dx);
    g.strokeStyle = LINE;
    g.lineWidth = 1.3;
    for (let i = 0; i < n; i++) {
      const k = (i + 0.5) / n;
      if (py + dy * k < -20) continue;
      g.save();
      g.translate(px + dx * k, py + dy * k);
      g.rotate(ang);
      g.beginPath();
      g.ellipse(0, 0, 5, i % 2 ? 1.2 : 2.6, 0, 0, Math.PI * 2);
      g.stroke();
      g.restore();
    }
    // Speed lines trailing the swing
    // Speed (m/s) and its direction on screen (y flips: world y grows downward like the screen)
    const sp = Math.hypot(ball.vx, ball.vy) * 1.7;
    if (sp > 4 && this.hitT === null) {
      const ux = -ball.vx / (sp / 1.7), uy = -ball.vy / (sp / 1.7);
      g.strokeStyle = 'rgba(230,238,255,0.7)';
      g.lineWidth = 1.6;
      for (let k = -2; k <= 2; k++) {
        const ox = -uy * k * r * 0.4, oy = ux * k * r * 0.4;
        const l = r * (1.4 + Math.min(2, sp / 10)) * (1 - Math.abs(k) * 0.2);
        g.beginPath();
        g.moveTo(bx + ux * r * 1.1 + ox, by + uy * r * 1.1 + oy);
        g.lineTo(bx + ux * (r * 1.1 + l) + ox, by + uy * (r * 1.1 + l) + oy);
        g.stroke();
      }
    }
    // The ball: paper fill, a hatched shadow side, a highlight, heavy ink outline
    g.fillStyle = PAPER;
    g.beginPath();
    g.arc(bx, by, r, 0, Math.PI * 2);
    g.fill();
    g.save();
    g.beginPath();
    g.arc(bx, by, r, 0, Math.PI * 2);
    g.clip();
    g.beginPath();
    g.arc(bx - r * 0.35, by - r * 0.35, r * 1.05, 0, Math.PI * 2);
    g.rect(bx - r * 2, by - r * 2, r * 4, r * 4);
    g.clip('evenodd');
    hatch(g, bx - r, by - r, r * 2, r * 2, 'rgba(230,238,255,0.5)', 3.5);
    g.restore();
    g.fillStyle = 'rgba(255,255,255,0.85)';
    g.beginPath();
    g.ellipse(bx - r * 0.38, by - r * 0.42, r * 0.22, r * 0.13, -0.7, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = LINE;
    g.lineWidth = 2.4;
    sketchCircle(g, bx, by, r, seed + 2);
    // The shackle on top
    g.lineWidth = 1.6;
    g.beginPath();
    g.arc(bx + Math.cos(ang + Math.PI) * r, by + Math.sin(ang + Math.PI) * r, 3.5, 0, Math.PI * 2);
    g.stroke();
    g.restore();
  }
}
