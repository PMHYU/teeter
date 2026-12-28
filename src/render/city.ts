/**
 * The real thing. When a climb ends, the blueprint becomes a building: the same blocks as
 * floors, in ink-and-colour cartoon style (the blueprint's wobbly ink, now with flat colour,
 * one shade and warm light). Every day you play adds your tower to your street, so the city
 * is built only from your own towers.
 */
import type { DayRecord } from '../core/storage';
import { ACCENT, GOLD, MONO } from './palette';
import { boil, h1, sketchLine, sketchRect } from './sketch';

/** One floor: width, height, x offset (m) and kind (0 block, 1 sharp block, 2 girder, 3 base). */
export type Floor = [w: number, h: number, x: number, k: 0 | 1 | 2 | 3];

/** What's saved per day (compact: a few hundred bytes). */
export interface BuildSave {
  /** Theme id (picks the rooftop). */
  th: string;
  f: Floor[];
}

export interface Building {
  day: number;
  floors: Floor[];
  theme: string;
  gold: boolean;
  /** Collapsed climbs keep their locked floors under scaffolding; no floors = an empty lot. */
  outcome: 'collapse' | 'topout' | 'bank';
  height: number;
  /** TRUE TOWER: the Summit bonus stands as a gold spire this tall (m), so the building matches the score. */
  spire: number;
}

export const INK_DARK = '#14203a';
const LIT = '#ffd98a';

/** Section materials, bottom up: each stage of the climb is one section of the building. */
const MATS = [
  { fill: '#c95f43', shade: '#9a4331', win: 'punched' },
  { fill: '#ddd5c4', shade: '#b0a691', win: 'punched' },
  { fill: '#5d93d8', shade: '#3f6cae', win: 'curtain' },
  { fill: '#36456a', shade: '#263252', win: 'curtain' },
] as const;

/** A day's record as a building (old records without `build` become a plain tower of their height). */
export function buildingOf(r: DayRecord): Building {
  const floors: Floor[] = r.build?.f ?? genericFloors(r.height, r.day);
  const blocks = floors.reduce((a, f) => a + (f[3] < 2 ? f[1] : 0), 0);
  const spire = r.trueTower && r.outcome !== 'collapse' ? Math.max(0, Math.round((r.height - blocks) * 100) / 100) : 0;
  return { day: r.day, floors, theme: r.build?.th ?? 'mixed', gold: !!r.trueTower, outcome: r.outcome, height: r.height, spire };
}

function genericFloors(height: number, day: number): Floor[] {
  const f: Floor[] = [[4.6, 0.9, 0, 3]];
  let h = 0, i = 0;
  while (h < height - 0.01) {
    const fh = Math.min(1.4, height - h);
    f.push([3.4 - (i % 5) * 0.15 - h1(day + i) * 0.3, fh, 0, 0]);
    h += fh;
    if (++i % 4 === 0 && h < height - 0.5) f.push([4.2, 0.55, 0, 2]);
  }
  return f;
}

/** Top of the floors (m), without the rooftop. */
export function floorsTop(b: Building): number {
  return b.floors.reduce((a, f) => a + f[1], 0);
}

/** Height of everything drawn, rooftop and scaffolding included (m). */
export function buildingTop(b: Building): number {
  return floorsTop(b) + (b.floors.length > 1 ? (b.outcome === 'collapse' ? 2.2 : 2.6) : 1.6) + b.spire;
}

export interface DrawOpts {
  /** 0..1: lit windows (dusk). */
  lights: number;
  /** Only floors below this height (m) are drawn in colour (the pour). Default: all. */
  pour?: number;
  /** 0..1 rooftop visibility (it builds in last). */
  roof?: number;
  /** Small: skip fine detail (distant buildings). */
  small?: boolean;
}

/** Draw a building standing on (cx, groundY), at ppm pixels per metre. */
export function drawBuilding(g: CanvasRenderingContext2D, b: Building, cx: number, groundY: number, ppm: number, t: number, o: DrawOpts) {
  const seed = boil(t, b.day * 3.7);
  g.save();
  if (o.pour !== undefined) {
    g.beginPath();
    g.rect(-1e4, groundY - o.pour * ppm, 2e4, 2e4);
    g.clip();
  }
  g.lineJoin = 'round';
  g.lineCap = 'round';
  if (b.floors.length <= 1) {
    emptyLot(g, b, cx, groundY, ppm, seed);
    g.restore();
    return;
  }
  let y = groundY;
  let section = 0;
  b.floors.forEach(([w, h, x, k], i) => {
    const pw = w * ppm, ph = h * ppm;
    const left = cx + x * ppm - pw / 2;
    const top = y - ph;
    if (k === 3) lobby(g, left, top, pw, ph, ppm, b, seed);
    else if (k === 2) { band(g, left, top, pw, ph, seed + i); section++; }
    else floor(g, left, top, pw, ph, ppm, MATS[Math.min(section, MATS.length - 1)], k === 1, b, i, o, seed + i * 5);
    y = top;
  });
  const roofK = o.roof ?? 1;
  if (roofK > 0) {
    const topW = b.floors[b.floors.length - 1][0] * ppm;
    const topX = cx + b.floors[b.floors.length - 1][2] * ppm;
    if (b.spire > 0.3 && b.outcome !== 'collapse') spire(g, topX, y, topW, (b.spire + 1.6) * ppm * roofK, ppm, t);
    g.save();
    // The rooftop grows up out of the top floor
    g.beginPath();
    g.rect(-1e4, y - 3.2 * ppm * roofK, 2e4, 3.2 * ppm * roofK + 2);
    g.clip();
    if (b.outcome === 'collapse') scaffold(g, topX, y, topW, ppm, t, seed);
    else rooftop(g, b, topX, y, topW, ppm, t, seed);
    g.restore();
  }
  g.restore();
}

function outline(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, seed: number, lw = 2) {
  g.strokeStyle = INK_DARK;
  g.lineWidth = lw;
  sketchRect(g, x, y, w, h, seed, { over: 3, wob: 0.6 });
}

function floor(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, ppm: number, m: typeof MATS[number], sharp: boolean, b: Building, i: number, o: DrawOpts, seed: number) {
  g.fillStyle = m.fill;
  g.fillRect(x, y, w, h);
  // One shade: the right-hand side turns from the light
  g.fillStyle = m.shade;
  g.fillRect(x + w * 0.8, y, w * 0.2, h);
  if (!o.small) {
    if (m.win === 'curtain') curtain(g, x, y, w, h, ppm, b, i, o);
    else punched(g, x, y, w, h, ppm, b, i, o);
  }
  if (sharp) {
    // Sharp floors get a lit accent stripe under the slab
    g.fillStyle = b.gold ? GOLD : ACCENT;
    g.fillRect(x, y + h - Math.max(2, 0.1 * ppm), w, Math.max(2, 0.1 * ppm));
  }
  if (b.gold) {
    g.fillStyle = GOLD;
    g.fillRect(x, y, w, Math.max(1.5, 0.06 * ppm));
  }
  outline(g, x, y, w, h, seed, o.small ? 1.2 : 2);
}

function lit(b: Building, i: number, j: number, o: DrawOpts) {
  return h1(b.day * 31 + i * 7.3 + j * 1.91) < 0.25 + o.lights * 0.45;
}

function punched(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, ppm: number, b: Building, i: number, o: DrawOpts) {
  const cols = Math.max(2, Math.floor(w / (0.75 * ppm)));
  const rows = Math.max(1, Math.round(h / (0.72 * ppm)));
  const cw = w / cols, rh = h / rows;
  const ww = cw * 0.52, wh = rh * 0.55;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const wx = x + c * cw + (cw - ww) / 2, wy = y + r * rh + (rh - wh) * 0.45;
    const on = lit(b, i, r * 9 + c, o);
    g.fillStyle = on ? LIT : '#2b3b5f';
    g.fillRect(wx, wy, ww, wh);
    if (!on) {
      // A sky glint on the dark glass
      g.fillStyle = 'rgba(255,255,255,0.22)';
      g.fillRect(wx + ww * 0.15, wy + wh * 0.12, ww * 0.18, wh * 0.6);
    }
    g.strokeStyle = 'rgba(20,32,58,0.7)';
    g.lineWidth = 1;
    g.strokeRect(wx, wy, ww, wh);
  }
}

function curtain(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, ppm: number, b: Building, i: number, o: DrawOpts) {
  const cols = Math.max(3, Math.floor(w / (0.55 * ppm)));
  const rows = Math.max(1, Math.round(h / (0.7 * ppm)));
  const cw = w / cols, rh = h / rows;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    if (lit(b, i, r * 13 + c, o)) {
      g.fillStyle = 'rgba(255,217,138,0.9)';
      g.fillRect(x + c * cw + 1, y + r * rh + 1, cw - 2, rh - 2);
    }
  }
  // Reflections: two diagonal light streaks across the glass
  g.save();
  g.beginPath();
  g.rect(x, y, w, h);
  g.clip();
  g.fillStyle = 'rgba(255,255,255,0.16)';
  for (const off of [0.2, 0.55]) {
    g.beginPath();
    g.moveTo(x + w * off, y + h);
    g.lineTo(x + w * off + h, y);
    g.lineTo(x + w * off + h + w * 0.08, y);
    g.lineTo(x + w * off + w * 0.08, y + h);
    g.fill();
  }
  g.restore();
  g.strokeStyle = 'rgba(20,32,58,0.55)';
  g.lineWidth = 1;
  g.beginPath();
  for (let c = 1; c < cols; c++) { g.moveTo(x + c * cw, y); g.lineTo(x + c * cw, y + h); }
  for (let r = 1; r < rows; r++) { g.moveTo(x, y + r * rh); g.lineTo(x + w, y + r * rh); }
  g.stroke();
}

/** A girder becomes a steel band, with a terrace rail where it's wider than the floor above. */
function band(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, seed: number) {
  g.fillStyle = '#3d4a5f';
  g.fillRect(x, y, w, h);
  g.fillStyle = '#56657e';
  g.fillRect(x, y, w, h * 0.35);
  g.fillStyle = '#c7d0de';
  const n = Math.max(3, Math.floor(w / 16));
  for (let i = 0; i < n; i++) {
    g.beginPath();
    g.arc(x + ((i + 0.5) / n) * w, y + h * 0.62, Math.max(0.8, h * 0.1), 0, Math.PI * 2);
    g.fill();
  }
  outline(g, x, y, w, h, seed, 1.6);
  // Rail
  g.strokeStyle = INK_DARK;
  g.lineWidth = 1;
  const rh = h * 0.9;
  g.beginPath();
  g.moveTo(x + 2, y - rh);
  g.lineTo(x + w - 2, y - rh);
  for (let px = x + 3; px < x + w; px += 7) { g.moveTo(px, y); g.lineTo(px, y - rh); }
  g.stroke();
}

function lobby(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, ppm: number, b: Building, seed: number) {
  g.fillStyle = '#e8e1d2';
  g.fillRect(x, y, w, h);
  // Glass shopfront, door in the middle, an awning over it
  g.fillStyle = '#4d6b94';
  g.fillRect(x + w * 0.08, y + h * 0.25, w * 0.84, h * 0.75);
  g.fillStyle = 'rgba(255,217,138,0.75)';
  g.fillRect(x + w * 0.1, y + h * 0.3, w * 0.25, h * 0.6);
  g.fillRect(x + w * 0.65, y + h * 0.3, w * 0.25, h * 0.6);
  g.fillStyle = '#26324a';
  g.fillRect(x + w * 0.43, y + h * 0.3, w * 0.14, h * 0.7);
  outline(g, x, y, w, h, seed, 2);
  const aw = w * 0.34;
  g.fillStyle = ACCENT;
  g.beginPath();
  g.moveTo(x + w / 2 - aw / 2, y + h * 0.28);
  g.lineTo(x + w / 2 + aw / 2, y + h * 0.28);
  g.lineTo(x + w / 2 + aw / 2 + 4, y + h * 0.42);
  g.lineTo(x + w / 2 - aw / 2 - 4, y + h * 0.42);
  g.closePath();
  g.fill();
  g.strokeStyle = INK_DARK;
  g.lineWidth = 1.2;
  g.stroke();
  // House number: the sheet
  if (ppm > 14) {
    g.font = `700 ${Math.max(7, Math.min(11, h * 0.2))}px ${MONO}`;
    g.fillStyle = INK_DARK;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(`No.${b.day}`, x + w / 2, y + h * 0.13);
  }
}

/** Rooftops by theme: each day's tower wears its theme. */
function rooftop(g: CanvasRenderingContext2D, b: Building, cx: number, y: number, w: number, ppm: number, t: number, seed: number) {
  const trim = b.gold ? GOLD : '#c8cfdb';
  g.strokeStyle = INK_DARK;
  g.lineWidth = 1.8;
  const box = (bx: number, by: number, bw: number, bh: number, fill: string) => {
    g.fillStyle = fill;
    g.fillRect(bx, by, bw, bh);
    g.strokeStyle = INK_DARK;
    g.lineWidth = 1.6;
    sketchRect(g, bx, by, bw, bh, seed + bx, { over: 2, wob: 0.4 });
  };
  const u = ppm;
  switch (b.theme) {
    case 'space': {
      box(cx - w * 0.3, y - 0.4 * u, w * 0.6, 0.4 * u, '#b9c2d3');
      g.fillStyle = '#e8ecf4';
      g.beginPath();
      g.arc(cx, y - 0.4 * u, w * 0.26, Math.PI, 0);
      g.fill();
      g.stroke();
      g.fillStyle = INK_DARK;
      g.fillRect(cx - 2, y - 0.4 * u - w * 0.26, 4, w * 0.26 * 0.7);
      break;
    }
    case 'gaming': case 'screen': case 'brands': {
      // A lit sign frame on legs
      const sw = w * 0.8, sh = 0.9 * u;
      sketchLine(g, cx - sw * 0.3, y, cx - sw * 0.3, y - 0.5 * u, seed + 1);
      sketchLine(g, cx + sw * 0.3, y, cx + sw * 0.3, y - 0.5 * u, seed + 2);
      const neon = b.theme === 'gaming' ? '#ff4fd8' : b.theme === 'screen' ? '#5ef2ff' : ACCENT;
      box(cx - sw / 2, y - 0.5 * u - sh, sw, sh, '#1c2540');
      g.strokeStyle = neon;
      g.lineWidth = 2.2;
      g.shadowColor = neon;
      g.shadowBlur = 8;
      const fl = 0.75 + 0.25 * Math.sin(t * 13) * Math.sin(t * 3.1);
      g.globalAlpha *= fl;
      g.beginPath();
      for (let k = 0; k < 3; k++) {
        const bx = cx - sw * 0.35 + k * sw * 0.26;
        g.rect(bx, y - 0.5 * u - sh * 0.78, sw * 0.18, sh * 0.56);
      }
      g.stroke();
      break;
    }
    case 'wild': case 'earth': {
      box(cx - w / 2, y - 0.2 * u, w, 0.2 * u, '#7a5b3e');
      g.fillStyle = '#4caf6a';
      for (let k = 0; k < 6; k++) {
        const bx = cx - w * 0.42 + (k / 5) * w * 0.84;
        const r = (0.28 + h1(seed + k) * 0.22) * u;
        g.beginPath();
        g.arc(bx, y - 0.2 * u - r * 0.6, r, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      }
      break;
    }
    case 'internet': case 'science': {
      box(cx - w * 0.25, y - 0.5 * u, w * 0.5, 0.5 * u, '#b9c2d3');
      // Dish on a mast
      sketchLine(g, cx + w * 0.1, y - 0.5 * u, cx + w * 0.1, y - 1.3 * u, seed + 4);
      g.fillStyle = '#e8ecf4';
      g.beginPath();
      g.ellipse(cx + w * 0.1, y - 1.35 * u, 0.42 * u, 0.2 * u, -0.5, 0, Math.PI);
      g.fill();
      g.stroke();
      break;
    }
    case 'speed': {
      box(cx - w * 0.45, y - 0.15 * u, w * 0.9, 0.15 * u, '#56657e');
      g.fillStyle = '#e8ecf4';
      g.font = `800 ${Math.max(8, 0.5 * u)}px ${MONO}`;
      g.textAlign = 'center';
      g.textBaseline = 'bottom';
      g.fillText('H', cx, y - 0.15 * u);
      break;
    }
    default: {
      // Skylines & mixed: a spire with a blinking aircraft light (plus a water tank for mixed)
      if (b.theme === 'mixed') {
        box(cx - w * 0.35, y - 0.7 * u, 0.6 * u, 0.7 * u, '#9a6b48');
      }
      box(cx - w * 0.12, y - 0.6 * u, w * 0.24, 0.6 * u, trim);
      g.strokeStyle = INK_DARK;
      g.lineWidth = 1.6;
      sketchLine(g, cx, y - 0.6 * u, cx, y - 2.4 * u, seed + 5, { over: 0 });
      const on = Math.sin(t * 3) > 0;
      g.fillStyle = on ? '#ff3b3b' : '#7a2a2a';
      g.beginPath();
      g.arc(cx, y - 2.45 * u, Math.max(2, 0.1 * u), 0, Math.PI * 2);
      g.fill();
      if (on) {
        g.fillStyle = 'rgba(255,59,59,0.25)';
        g.beginPath();
        g.arc(cx, y - 2.45 * u, Math.max(5, 0.3 * u), 0, Math.PI * 2);
        g.fill();
      }
    }
  }
  if (b.gold) {
    // TRUE TOWER: a gold crown band
    g.fillStyle = GOLD;
    g.fillRect(cx - w / 2, y - 3, w, 3);
  }
}

/** TRUE TOWER: the Summit bonus, standing as a gold lattice spire with a beacon. */
function spire(g: CanvasRenderingContext2D, cx: number, y: number, w: number, hgt: number, ppm: number, t: number) {
  if (hgt < 2) return;
  const bw = Math.min(w * 0.42, 1.4 * ppm);
  const top = y - hgt;
  const n = Math.max(2, Math.round(hgt / (1.1 * ppm)));
  g.save();
  g.lineCap = 'round';
  g.lineJoin = 'round';
  for (const [col, lw] of [[INK_DARK, Math.max(2.5, 0.16 * ppm)], [GOLD, Math.max(1.2, 0.08 * ppm)]] as const) {
    g.strokeStyle = col;
    g.lineWidth = lw;
    g.beginPath();
    g.moveTo(cx - bw / 2, y);
    g.lineTo(cx, top);
    g.lineTo(cx + bw / 2, y);
    for (let i = 0; i < n; i++) {
      const w0 = (bw * (1 - i / n)) / 2, w1 = (bw * (1 - (i + 1) / n)) / 2;
      const y0 = y - (hgt * i) / n, y1 = y - (hgt * (i + 1)) / n;
      const sd = i % 2 ? 1 : -1;
      g.moveTo(cx - sd * w0, y0);
      g.lineTo(cx + sd * w1, y1);
    }
    g.stroke();
  }
  const on = Math.sin(t * 3) > -0.2;
  g.fillStyle = on ? '#fff3c4' : GOLD;
  g.strokeStyle = INK_DARK;
  g.lineWidth = 1.5;
  g.beginPath();
  g.arc(cx, top, Math.max(3, 0.2 * ppm), 0, Math.PI * 2);
  g.fill();
  g.stroke();
  if (on) {
    g.fillStyle = 'rgba(255,240,180,0.25)';
    g.beginPath();
    g.arc(cx, top, Math.max(8, 0.6 * ppm), 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}

/** A collapsed climb: the locked floors stand, scaffolding and a banner on top. */
function scaffold(g: CanvasRenderingContext2D, cx: number, y: number, w: number, ppm: number, t: number, seed: number) {
  const h = 2 * ppm;
  const x0 = cx - w / 2 - 4, x1 = cx + w / 2 + 4;
  g.strokeStyle = '#7d8aa3';
  g.lineWidth = 1.4;
  const cols = Math.max(2, Math.round((x1 - x0) / (0.9 * ppm)));
  for (let c = 0; c <= cols; c++) sketchLine(g, x0 + ((x1 - x0) * c) / cols, y, x0 + ((x1 - x0) * c) / cols, y - h, seed + c, { over: 0 });
  for (let r = 1; r <= 3; r++) sketchLine(g, x0, y - (h * r) / 3, x1, y - (h * r) / 3, seed + 10 + r, { over: 2 });
  g.lineWidth = 1;
  for (let c = 0; c < cols; c++) {
    const xa = x0 + ((x1 - x0) * c) / cols, xb = x0 + ((x1 - x0) * (c + 1)) / cols;
    sketchLine(g, xa, y - (c % 2 ? 0 : h / 3), xb, y - (c % 2 ? h / 3 : 0), seed + 20 + c, { over: 0 });
  }
  // Banner
  const bw = Math.min(x1 - x0 - 6, 150), bh = Math.max(10, 0.38 * ppm);
  const by = y - h * 0.55 - bh / 2 + Math.sin(t * 2) * 0.8;
  g.fillStyle = ACCENT;
  g.fillRect(cx - bw / 2, by, bw, bh);
  g.strokeStyle = INK_DARK;
  g.lineWidth = 1.2;
  g.strokeRect(cx - bw / 2, by, bw, bh);
  g.font = `700 ${Math.min(10, bh * 0.62)}px ${MONO}`;
  g.fillStyle = '#fff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('UNDER CONSTRUCTION', cx, by + bh / 2 + 0.5, bw - 6);
}

/** No floors kept: a fenced lot with a sign. */
function emptyLot(g: CanvasRenderingContext2D, b: Building, cx: number, gy: number, ppm: number, seed: number) {
  const w = 4.8 * ppm, fh = 1.1 * ppm;
  g.strokeStyle = INK_DARK;
  g.lineWidth = 1.3;
  for (let x = cx - w / 2; x <= cx + w / 2 + 1; x += 0.8 * ppm) sketchLine(g, x, gy, x, gy - fh, seed + x, { over: 1 });
  sketchLine(g, cx - w / 2, gy - fh, cx + w / 2, gy - fh, seed + 1);
  sketchLine(g, cx - w / 2, gy - fh * 0.5, cx + w / 2, gy - fh * 0.5, seed + 2);
  const sw = Math.min(w * 0.7, 120), sh = 0.8 * ppm;
  g.fillStyle = '#f4efe4';
  g.fillRect(cx - sw / 2, gy - fh - sh * 0.6, sw, sh);
  outline(g, cx - sw / 2, gy - fh - sh * 0.6, sw, sh, seed + 3, 1.4);
  g.font = `700 ${Math.min(10, sh * 0.32)}px ${MONO}`;
  g.fillStyle = INK_DARK;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText(`LOT · SHEET ${b.day}`, cx, gy - fh - sh * 0.6 + sh * 0.35, sw - 6);
  g.font = `500 ${Math.min(9, sh * 0.26)}px ${MONO}`;
  g.fillText('try again tomorrow', cx, gy - fh - sh * 0.6 + sh * 0.7, sw - 6);
}

// ------------------------------------------------------------------ the street

export interface StreetOpts {
  /** 0 = golden hour, 1 = dusk (title). */
  dusk: number;
  t: number;
}

/** Sky: a warm gradient, a low sun, soft outlined clouds. */
export function drawSky(g: CanvasRenderingContext2D, W: number, H: number, groundY: number, o: StreetOpts) {
  const d = o.dusk;
  const mix = (a: number[], b: number[]) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * d)).join(',')})`;
  const sky = g.createLinearGradient(0, 0, 0, groundY);
  sky.addColorStop(0, mix([70, 96, 170], [22, 28, 66]));
  sky.addColorStop(0.55, mix([240, 160, 110], [92, 60, 120]));
  sky.addColorStop(1, mix([255, 222, 168], [232, 130, 104]));
  g.fillStyle = sky;
  g.fillRect(0, 0, W, groundY + 2);
  // Sun, low over the street
  const sx = W * 0.78, sy = groundY - Math.min(H * 0.16, 120) + d * 60;
  const glow = g.createRadialGradient(sx, sy, 0, sx, sy, 140);
  glow.addColorStop(0, `rgba(255,230,160,${0.55 - d * 0.35})`);
  glow.addColorStop(1, 'rgba(255,230,160,0)');
  g.fillStyle = glow;
  g.fillRect(0, 0, W, groundY);
  g.fillStyle = mix([255, 214, 120], [255, 150, 110]);
  g.beginPath();
  g.arc(sx, sy, 26, 0, Math.PI * 2);
  g.fill();
  // Stars at dusk
  if (d > 0.4) {
    g.fillStyle = `rgba(255,255,255,${(d - 0.4) * 0.9})`;
    for (let i = 0; i < 40; i++) {
      const x = h1(i * 3.1) * W, y = h1(i * 7.7) * groundY * 0.5;
      const tw = 0.6 + 0.4 * Math.sin(o.t * 2 + i);
      g.fillRect(x, y, 1.5 * tw, 1.5 * tw);
    }
  }
  // Clouds: flat colour, ink outline
  g.strokeStyle = 'rgba(20,32,58,0.5)';
  g.lineWidth = 1.4;
  for (let i = 0; i < 4; i++) {
    const span = W + 240;
    const x = ((h1(i + 2) * span + o.t * (6 + i * 2)) % span) - 120;
    const y = groundY * (0.18 + i * 0.13);
    const s = 18 + h1(i) * 16;
    g.fillStyle = mix([255, 236, 220], [150, 120, 170]);
    g.beginPath();
    for (const [bx, by, br] of [[-0.9, 0, 0.45], [-0.3, -0.3, 0.6], [0.35, -0.2, 0.52], [0.9, 0.02, 0.38]]) {
      g.moveTo(x + bx * s + br * s, y + by * s);
      g.arc(x + bx * s, y + by * s, br * s, 0, Math.PI * 2);
    }
    g.fill();
    g.beginPath();
    for (const [bx, by, br] of [[-0.9, 0, 0.45], [-0.3, -0.3, 0.6], [0.35, -0.2, 0.52], [0.9, 0.02, 0.38]]) {
      g.moveTo(x + bx * s + br * s, y + by * s);
      g.arc(x + bx * s, y + by * s, br * s, Math.PI * 1.95, Math.PI * 1.05, true);
    }
    g.stroke();
  }
}

/** Pavement and road (with traffic), plus lamps between the plots. */
export function drawStreet(g: CanvasRenderingContext2D, W: number, H: number, groundY: number, ppm: number, plotXs: number[], o: StreetOpts) {
  const pv = Math.max(8, 0.55 * ppm);
  const road = Math.max(20, 1.8 * ppm);
  g.fillStyle = '#c9c0b0';
  g.fillRect(0, groundY, W, pv);
  g.fillStyle = '#a99f8e';
  g.fillRect(0, groundY + pv - 2, W, 2);
  g.fillStyle = '#3a3f4d';
  g.fillRect(0, groundY + pv, W, road);
  g.fillStyle = '#2a2e39';
  g.fillRect(0, groundY + pv + road, W, H - groundY - pv - road);
  g.fillStyle = 'rgba(255,255,255,0.7)';
  for (let x = -((o.t * 30) % 40); x < W; x += 40) g.fillRect(x, groundY + pv + road / 2 - 1, 20, 2);
  g.strokeStyle = INK_DARK;
  g.lineWidth = 1.5;
  sketchLine(g, 0, groundY, W, groundY, boil(o.t, 5), { over: 0 });
  // Lamps between plots
  for (const x of plotXs) {
    const lx = x;
    const lh = 2.2 * ppm;
    g.strokeStyle = INK_DARK;
    g.lineWidth = Math.max(1.4, 0.07 * ppm);
    g.beginPath();
    g.moveTo(lx, groundY + pv * 0.4);
    g.lineTo(lx, groundY - lh);
    g.quadraticCurveTo(lx, groundY - lh - 0.25 * ppm, lx + 0.35 * ppm, groundY - lh - 0.2 * ppm);
    g.stroke();
    const on = o.dusk > 0.2 ? 1 : 0.5;
    g.fillStyle = `rgba(255,217,138,${on})`;
    g.beginPath();
    g.arc(lx + 0.4 * ppm, groundY - lh - 0.12 * ppm, Math.max(2.5, 0.12 * ppm), 0, Math.PI * 2);
    g.fill();
    if (o.dusk > 0.2) {
      const gl = g.createRadialGradient(lx + 0.4 * ppm, groundY - lh, 0, lx + 0.4 * ppm, groundY - lh, 1.4 * ppm);
      gl.addColorStop(0, 'rgba(255,217,138,0.35)');
      gl.addColorStop(1, 'rgba(255,217,138,0)');
      g.fillStyle = gl;
      g.fillRect(lx - 1.2 * ppm, groundY - lh - 1.5 * ppm, 3.2 * ppm, 3 * ppm);
    }
  }
  // Traffic: a couple of cartoon cars
  for (let i = 0; i < 2; i++) {
    const dir = i === 0 ? 1 : -1;
    const span = W + 200;
    const x = dir > 0 ? ((o.t * 70 + i * 300) % span) - 100 : W + 100 - ((o.t * 55 + 140) % span);
    const y = groundY + pv + (dir > 0 ? road * 0.72 : road * 0.3);
    car(g, x, y, Math.max(0.6, ppm / 40), dir, i ? '#5ec29a' : '#e9614a', o.dusk);
  }
}

function car(g: CanvasRenderingContext2D, x: number, y: number, s: number, dir: number, col: string, dusk: number) {
  g.save();
  g.translate(x, y);
  g.scale(dir * s, s);
  g.lineWidth = 1.6;
  g.strokeStyle = INK_DARK;
  g.fillStyle = col;
  g.beginPath();
  g.moveTo(-22, 0);
  g.lineTo(-22, -9);
  g.lineTo(-12, -10);
  g.lineTo(-6, -18);
  g.lineTo(10, -18);
  g.lineTo(16, -10);
  g.lineTo(23, -8);
  g.lineTo(23, 0);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = '#cfe2ff';
  g.fillRect(-4, -16, 6, 6);
  g.fillRect(4, -16, 6, 6);
  g.fillStyle = INK_DARK;
  for (const wx of [-13, 13]) { g.beginPath(); g.arc(wx, 0, 4.5, 0, Math.PI * 2); g.fill(); }
  if (dusk > 0.2) {
    g.fillStyle = 'rgba(255,230,160,0.5)';
    g.beginPath();
    g.moveTo(23, -6);
    g.lineTo(60, -14);
    g.lineTo(60, 4);
    g.closePath();
    g.fill();
  }
  g.restore();
}

/** Two searchlights sweeping from a TRUE TOWER's roof. */
export function searchlights(g: CanvasRenderingContext2D, x: number, y: number, t: number, len: number) {
  g.save();
  g.globalCompositeOperation = 'lighter';
  for (const [k, ph] of [[1, 0], [-1, 1.7]] as const) {
    const a = -Math.PI / 2 + Math.sin(t * 0.7 + ph) * 0.55 * k;
    const sp = 0.07;
    const grad = g.createLinearGradient(x, y, x + Math.cos(a) * len, y + Math.sin(a) * len);
    grad.addColorStop(0, 'rgba(255,236,170,0.45)');
    grad.addColorStop(1, 'rgba(255,236,170,0)');
    g.fillStyle = grad;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a - sp) * len, y + Math.sin(a - sp) * len);
    g.lineTo(x + Math.cos(a + sp) * len, y + Math.sin(a + sp) * len);
    g.closePath();
    g.fill();
  }
  g.restore();
}

/** Future plots: dashed survey outlines on the pavement, waiting. */
export function emptyPlot(g: CanvasRenderingContext2D, cx: number, groundY: number, ppm: number) {
  g.save();
  g.setLineDash([5, 4]);
  g.strokeStyle = 'rgba(20,32,58,0.45)';
  g.lineWidth = 1.2;
  const w = 4.6 * ppm;
  g.strokeRect(cx - w / 2, groundY - 0.15 * ppm, w, 0.15 * ppm);
  g.setLineDash([]);
  for (const x of [cx - w / 2, cx + w / 2]) {
    g.beginPath();
    g.moveTo(x, groundY);
    g.lineTo(x, groundY - 0.5 * ppm);
    g.stroke();
    g.fillStyle = ACCENT;
    g.fillRect(x - 1.5, groundY - 0.5 * ppm, 3, 4);
  }
  g.restore();
}

/** Plot spacing on the street (m). */
export const PLOT = 6.2;
