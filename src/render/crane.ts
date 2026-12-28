/**
 * A cartoon tower crane in crane-orange ink: lattice mast, slewing jib with a trolley, cab,
 * counterweight, and a hook on a cable. All coordinates are screen pixels.
 */
import { ACCENT, PAPER } from './palette';
import { boil, sketchLine } from './sketch';

export interface CraneDraw {
  /** Mast centre x, ground y, jib (bottom chord) y. */
  x: number;
  groundY: number;
  jibY: number;
  /** Pixels per metre (sizes the lattice). */
  ppm: number;
  /** Jib tip x (over the tower) and counter-jib end x. */
  tipX: number;
  tailX: number;
  /** Trolley x and the hook's y (top of whatever hangs). */
  trolleyX: number;
  hookY: number;
  t: number;
  /** Hide everything below this y (the HUD) and above this y (off-screen bottom). */
  clipTop: number;
  alpha?: number;
  /** Real colours (the opening site): painted cab and concrete counterweight, dark ink edges. */
  real?: boolean;
}

export function drawCrane(g: CanvasRenderingContext2D, c: CraneDraw) {
  const s = boil(c.t, 31);
  const mw = Math.max(10, 0.62 * c.ppm);
  const jh = Math.max(8, 0.42 * c.ppm);
  g.save();
  g.globalAlpha *= c.alpha ?? 1;
  g.beginPath();
  g.rect(-50, c.clipTop, 5000, 5000);
  g.clip();
  g.strokeStyle = ACCENT;
  g.lineCap = 'round';
  g.lineJoin = 'round';

  // Mast: two chords and a zigzag web, section by section (only the visible part)
  const l = c.x - mw / 2, r = c.x + mw / 2;
  const top = c.jibY;
  const bottom = Math.min(c.groundY, c.clipTop + 4000);
  g.lineWidth = 1.6;
  sketchLine(g, l, bottom, l, top, s + 1, { over: 0, wob: 0.4 });
  sketchLine(g, r, bottom, r, top, s + 2, { over: 0, wob: 0.4 });
  g.lineWidth = 0.9;
  g.beginPath();
  let i = 0;
  for (let y = bottom; y > top + 1; y -= mw, i++) {
    const y2 = Math.max(top, y - mw);
    if (y < c.clipTop - mw) break;
    g.moveTo(i % 2 ? l : r, y);
    g.lineTo(i % 2 ? r : l, y2);
    g.moveTo(l, y2);
    g.lineTo(r, y2);
  }
  g.stroke();

  if (c.real) {
    g.fillStyle = '#b5b1a7';
    g.fillRect(l - mw * 0.5, c.groundY - mw * 0.45, mw * 2, mw * 0.45);
    g.save();
    g.strokeStyle = '#14203a';
    g.lineWidth = 1.5;
    g.strokeRect(l - mw * 0.5, c.groundY - mw * 0.45, mw * 2, mw * 0.45);
    g.restore();
  }

  // Jib (over the tower) and counter-jib: a lattice band
  const jt = top - jh;
  g.lineWidth = 1.5;
  sketchLine(g, c.tipX, top, c.tailX, top, s + 3, { over: 4 });
  sketchLine(g, c.tipX + jh * 0.6, jt, c.tailX, jt, s + 4, { over: 4 });
  g.lineWidth = 0.85;
  g.beginPath();
  const dir = Math.sign(c.tailX - c.tipX) || 1;
  let k = 0;
  for (let x = c.tipX + jh * 0.6; dir > 0 ? x < c.tailX - 2 : x > c.tailX + 2; x += dir * jh, k++) {
    g.moveTo(x, k % 2 ? top : jt);
    g.lineTo(x + dir * jh, k % 2 ? jt : top);
  }
  g.moveTo(c.tipX, top);
  g.lineTo(c.tipX + jh * 0.6, jt);
  g.stroke();

  // Tower head: an A-frame above the mast with ties to both ends
  const apex = jt - jh * 2.2;
  g.lineWidth = 1.2;
  sketchLine(g, l, jt, c.x, apex, s + 5, { over: 2 });
  sketchLine(g, r, jt, c.x, apex, s + 6, { over: 2 });
  g.lineWidth = 0.8;
  sketchLine(g, c.x, apex, c.tipX + (c.x - c.tipX) * 0.35, jt, s + 7, { over: 0 });
  sketchLine(g, c.x, apex, c.tailX - dir * 4, jt, s + 8, { over: 0 });

  // Counterweight: hatched concrete blocks hanging off the tail
  const cwW = jh * 1.4, cwH = jh * 1.6;
  const cwL = dir > 0 ? c.tailX - cwW : c.tailX;
  g.fillStyle = c.real ? '#9d9a92' : PAPER;
  g.fillRect(cwL, top, cwW, cwH);
  g.lineWidth = 1.2;
  g.strokeRect(cwL, top, cwW, cwH);
  g.lineWidth = 0.7;
  g.beginPath();
  for (let q = 1; q < 3; q++) {
    g.moveTo(cwL, top + (cwH * q) / 3);
    g.lineTo(cwL + cwW, top + (cwH * q) / 3);
  }
  g.stroke();

  // Cab: under the jib on the tower side, with a window and an operator's hard hat
  const cabW = mw * 1.25, cabH = mw * 1.05;
  const cx0 = dir > 0 ? c.x - mw / 2 - cabW : c.x + mw / 2;
  g.fillStyle = c.real ? '#f2efe6' : PAPER;
  g.fillRect(cx0, top + 1, cabW, cabH);
  g.lineWidth = 1.3;
  g.strokeRect(cx0, top + 1, cabW, cabH);
  g.lineWidth = 0.9;
  g.strokeRect(cx0 + cabW * 0.15, top + cabH * 0.2, cabW * 0.7, cabH * 0.45);
  g.fillStyle = ACCENT;
  g.beginPath();
  g.arc(cx0 + cabW * 0.5, top + cabH * 0.5, cabW * 0.13, Math.PI, 0);
  g.fill();

  // Trolley, cable, pulley block and hook
  const tw = Math.max(8, jh * 0.9);
  g.fillStyle = ACCENT;
  g.fillRect(c.trolleyX - tw / 2, top - 1, tw, 4);
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(c.trolleyX - 1.5, top + 3);
  g.lineTo(c.trolleyX - 1.5, c.hookY - 12);
  g.moveTo(c.trolleyX + 1.5, top + 3);
  g.lineTo(c.trolleyX + 1.5, c.hookY - 12);
  g.stroke();
  g.fillRect(c.trolleyX - 6, c.hookY - 13, 12, 6);
  g.lineWidth = 1.8;
  g.beginPath();
  g.moveTo(c.trolleyX, c.hookY - 7);
  g.lineTo(c.trolleyX, c.hookY - 3);
  g.arc(c.trolleyX - 2.5, c.hookY - 3, 2.5, 0, Math.PI * 0.9);
  g.stroke();
  g.restore();
}
