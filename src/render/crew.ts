/**
 * The crew: three architect scale figures in hard hats at the foot of the tower. Faceless ink
 * silhouettes (no cute faces: teens, not toddlers) that react with their whole bodies.
 */
import { ACCENT, LINE, PAPER } from './palette';
import { h1 } from './sketch';
import { overshoot } from './motion';

export type Pose = 'idle' | 'clap' | 'cheer' | 'duck' | 'lean' | 'point' | 'flee' | 'hats' | 'wave';

interface Member {
  /** Home position (m from the tower axis). */
  home: number;
  x: number;
  pose: Pose;
  t: number;
  face: number;
  /** Hard hat thrown in the air: height (m) and velocity. */
  hatY: number;
  hatV: number;
  hatSpin: number;
  delay: number;
}

/** Where the crew stand while you build (m from the tower axis). */
export const CREW_HOMES = [-2.5, -2.86, 3.3];
/** On the real site before the first block: a little further out, giving the slab room. */
export const SITE_HOMES = [-3.55, -4.0, 3.85];

export class Crew {
  members: Member[];
  /** Seconds the crew has been off-site (after fleeing). */
  gone = false;

  constructor(homes = CREW_HOMES) {
    this.members = homes.map((home, i) => ({ home, x: home, pose: 'idle' as Pose, t: h1(i) * 3, face: home < 0 ? 1 : -1, hatY: 0, hatV: 0, hatSpin: 0, delay: 0 }));
  }

  /** Everyone reacts, a little out of sync. `who` limits it to some members. */
  react(pose: Pose, who?: number[]) {
    this.members.forEach((m, i) => {
      if (who && !who.includes(i)) return;
      m.pose = pose;
      m.t = 0;
      m.delay = i * 0.07 + h1(i + pose.length) * 0.08;
      if (pose === 'hats') { m.hatV = 7 + h1(i * 3) * 2; m.hatY = 0.001; }
    });
  }

  reset() {
    this.gone = false;
    for (const m of this.members) { m.x = m.home; m.pose = 'idle'; m.t = 0; m.hatY = 0; m.hatV = 0; }
  }

  update(dt: number) {
    for (const m of this.members) {
      if (m.delay > 0) { m.delay -= dt; continue; }
      m.t += dt;
      if (m.pose === 'flee') m.x += Math.sign(m.home || -1) * dt * (2 + m.t * 6);
      else if (Math.abs(m.home - m.x) > 0.01) m.x += Math.sign(m.home - m.x) * Math.min(Math.abs(m.home - m.x), dt * 1.8);
      if (m.hatY > 0) {
        m.hatV -= 22 * dt;
        m.hatY = Math.max(0, m.hatY + m.hatV * dt);
        m.hatSpin += dt * 12;
        if (m.hatY === 0) m.hatSpin = 0;
      }
      // Reactions fade back to idle (fleeing doesn't come back)
      const hold = m.pose === 'duck' ? 1.4 : m.pose === 'hats' ? 1.8 : m.pose === 'wave' ? 99 : 1.1;
      if (m.pose !== 'idle' && m.pose !== 'flee' && m.t > hold) { m.pose = 'idle'; m.t = 0; }
    }
    this.gone = this.members.every((m) => Math.abs(m.x) > 9);
  }

  /** Draw at ground line `groundY`, tower axis `cx` (px), scale `ppm`. */
  /** Move everyone to new homes (the street after the finish). `walk`: they stroll there. */
  place(homes: number[], walk = false) {
    this.members.forEach((m, i) => { m.home = homes[i % homes.length]; if (!walk) m.x = m.home; m.face = m.home < 0 ? 1 : -1; });
  }

  render(g: CanvasRenderingContext2D, cx: number, groundY: number, ppm: number, t: number, still = false, ink = LINE, fill = PAPER) {
    const H = 1.15 * ppm;
    if (H < 8) return;
    for (const [i, m] of this.members.entries()) {
      const x = cx + m.x * ppm;
      if (x < 10 || x > cx * 2 - 10) continue;
      figure(g, x, groundY, H, m, still ? 0 : t + i * 1.3, ink, fill);
    }
  }
}

/** One scale figure. Limb angles come from the pose; 0 rad = hanging straight down. */
function figure(g: CanvasRenderingContext2D, x: number, gy: number, H: number, m: Member, t: number, ink: string, fill: string) {
  const k = m.delay > 0 ? 0 : m.t;
  const u = H / 10;
  let crouch = 0, lean = 0, bob = Math.sin(t * 2) * 0.15 * u;
  let armL = 0.15, armR = -0.15, legL = 0.12, legR = -0.12, elbow = 0;
  const f = m.face;
  switch (m.pose) {
    case 'clap': {
      const c = Math.abs(Math.sin(k * 16));
      armL = 1.35 - c * 0.35; armR = -(1.35 - c * 0.35); elbow = 0.6;
      bob = -Math.abs(Math.sin(k * 8)) * u * 0.4;
      break;
    }
    case 'cheer': case 'hats': {
      const up = overshoot(Math.min(1, k / 0.25));
      armL = 0.15 + up * 2.6; armR = -(0.15 + up * 2.6);
      bob = -Math.abs(Math.sin(k * 9)) * u * 1.2;
      break;
    }
    case 'duck': {
      const d = Math.min(1, k / 0.12);
      crouch = d * 2.4 * u; armL = 2.7 * d + 0.15; armR = -(2.7 * d + 0.15); elbow = 1.3 * d;
      break;
    }
    case 'lean':
      lean = Math.sin(k * 5) * 0.18; armL = 0.7; armR = -0.7;
      break;
    case 'point':
      armR = -1.5 * f; armL = 0.2;
      break;
    case 'wave':
      armR = -(2.4 + Math.sin(t * 9) * 0.35); armL = 0.15;
      break;
    case 'flee': {
      const s = Math.sin(k * 22);
      legL = 0.6 * s; legR = -0.6 * s; armL = -0.9 * s + 0.5; armR = 0.9 * s - 0.5; lean = 0.35 * Math.sign(m.home || -1);
      bob = -Math.abs(s) * u * 0.5;
      break;
    }
  }
  g.save();
  g.translate(x, gy);
  g.strokeStyle = ink;
  g.fillStyle = fill;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.lineWidth = Math.max(1.2, u * 0.32);
  const hip = { x: 0, y: -4.6 * u + crouch + bob };
  g.save();
  g.translate(hip.x, hip.y);
  g.rotate(lean);
  // Legs from the hip (bent when crouching)
  const legLen = 4.6 * u;
  for (const a of [legL, legR]) {
    g.beginPath();
    g.moveTo(0, 0);
    if (crouch > 0) {
      g.lineTo(Math.sin(a) * legLen * 0.5 + (a > 0 ? 1 : -1) * crouch * 0.6, crouch * 0.2 + legLen * 0.25);
      g.lineTo(Math.sin(a) * legLen * 0.6, legLen - crouch - bob);
    } else {
      g.lineTo(Math.sin(a) * legLen, Math.cos(a) * legLen - bob);
    }
    g.stroke();
  }
  // Torso: a tapered block
  const sh = -3.6 * u;
  g.beginPath();
  g.moveTo(-0.9 * u, 0.2 * u);
  g.lineTo(-1.15 * u, sh);
  g.lineTo(1.15 * u, sh);
  g.lineTo(0.9 * u, 0.2 * u);
  g.closePath();
  g.fill();
  g.stroke();
  // Arms from the shoulders
  const armLen = 3.2 * u;
  for (const [a, side] of [[armL, -1], [armR, 1]] as const) {
    const sx = side * 1.05 * u;
    const ex = sx + Math.sin(a) * armLen * 0.55, ey = sh + Math.cos(a) * armLen * 0.55;
    const a2 = a + side * -elbow;
    g.beginPath();
    g.moveTo(sx, sh + 0.3 * u);
    g.lineTo(ex, ey);
    g.lineTo(ex + Math.sin(a2) * armLen * 0.5, ey + Math.cos(a2) * armLen * 0.5);
    g.stroke();
  }
  // Head and hard hat
  const hy = sh - 1.3 * u;
  g.beginPath();
  g.arc(0, hy, 1.05 * u, 0, Math.PI * 2);
  g.fill();
  g.stroke();
  const hatLift = m.hatY * (H / 1.15);
  g.save();
  g.translate(0, hy - 0.45 * u - hatLift);
  g.rotate(m.hatSpin);
  g.fillStyle = ACCENT;
  g.beginPath();
  g.arc(0, 0, 1.15 * u, Math.PI, 0);
  g.closePath();
  g.fill();
  g.fillRect(-1.6 * u, -0.05 * u, 3.2 * u, 0.4 * u);
  g.restore();
  g.restore();
  g.restore();
}
