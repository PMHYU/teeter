/**
 * The real construction site, before anything is drawn on paper: morning sky, bare earth, a mesh
 * fence with the site board, the site cabin and an empty concrete slab waiting for the tower.
 * Same ink-and-colour cartoon style as the finished city (wobbly dark ink, flat colour, one shade).
 * When the first block is picked, the blueprint sheet unrolls over all of this.
 */
import { boil, h1, sketchLine, sketchRect } from './sketch';
import { INK_DARK } from './city';
import { ACCENT, MONO } from './palette';

const INK = INK_DARK;

export interface SiteSlab { w: number; h: number; x: number }

/** Everything but the crane and the crew. `cx` is the tower axis, `slab` the foundation (m). */
export function drawRealSite(g: CanvasRenderingContext2D, W: number, H: number, groundY: number, cx: number, ppm: number, t: number, label: string, slab: SiteSlab | null) {
  const seed = boil(t, 5);
  g.save();
  g.lineCap = 'round';
  g.lineJoin = 'round';

  // Morning sky
  const sky = g.createLinearGradient(0, 0, 0, groundY);
  sky.addColorStop(0, '#5f9fe0');
  sky.addColorStop(0.6, '#a9d1f2');
  sky.addColorStop(1, '#f3e6c9');
  g.fillStyle = sky;
  g.fillRect(0, 0, W, groundY);
  // Soft sun, high on the left
  const sr = Math.max(22, ppm * 0.75), sx = W * 0.16, sy = groundY * 0.26;
  const glow = g.createRadialGradient(sx, sy, sr * 0.6, sx, sy, sr * 2.6);
  glow.addColorStop(0, 'rgba(255,238,170,0.55)');
  glow.addColorStop(1, 'rgba(255,238,170,0)');
  g.fillStyle = glow;
  g.fillRect(sx - sr * 3, sy - sr * 3, sr * 6, sr * 6);
  g.fillStyle = '#ffe7a0';
  g.beginPath();
  g.arc(sx, sy, sr, 0, Math.PI * 2);
  g.fill();
  // Clouds drift by
  for (let i = 0; i < 4; i++) {
    const span = W + 240;
    const x = ((h1(i + 2) * span + t * (6 + i * 2)) % span) - 120;
    const y = groundY * (0.18 + h1(i + 7) * 0.45);
    puffCloud(g, x, y, 20 + h1(i + 4) * 16, seed + i);
  }
  // Distant hills
  g.fillStyle = '#b9cbb4';
  g.beginPath();
  g.moveTo(0, groundY);
  for (let x = 0; x <= W + 20; x += 20) g.lineTo(x, groundY - ppm * (1.4 + Math.sin(x / 90) * 0.5 + Math.sin(x / 37 + 1) * 0.2));
  g.lineTo(W, groundY);
  g.fill();
  g.fillStyle = '#9fb89c';
  g.beginPath();
  g.moveTo(0, groundY);
  for (let x = 0; x <= W + 20; x += 20) g.lineTo(x, groundY - ppm * (0.7 + Math.sin(x / 60 + 2) * 0.3));
  g.lineTo(W, groundY);
  g.fill();

  // Bare earth, with a dug-out section under the slab
  g.fillStyle = '#b9875a';
  g.fillRect(0, groundY, W, H - groundY);
  g.fillStyle = '#a07048';
  g.fillRect(0, groundY + Math.max(10, 0.35 * ppm), W, H - groundY);
  for (let i = 0; i < 40; i++) {
    const x = h1(i * 3.1) * W, y = groundY + 6 + h1(i * 7.7) * (H - groundY - 10);
    g.fillStyle = i % 3 ? 'rgba(90,58,34,0.35)' : 'rgba(235,205,160,0.4)';
    g.beginPath();
    g.ellipse(x, y, 2 + h1(i) * 3, 1.5 + h1(i + 1) * 2, 0, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = INK;
  g.lineWidth = 2;
  sketchLine(g, -10, groundY, W + 10, groundY, seed + 1, { over: 0, wob: 0.5 });

  // A dirt pile on the far left
  const px = cx - 5.6 * ppm;
  if (px + 1.6 * ppm > 0) {
    g.fillStyle = '#c99566';
    g.beginPath();
    g.moveTo(px - 1.6 * ppm, groundY);
    g.quadraticCurveTo(px, groundY - 1.5 * ppm, px + 1.6 * ppm, groundY);
    g.fill();
    g.strokeStyle = INK;
    g.lineWidth = 1.8;
    g.stroke();
  }

  // Fence: from the left edge to a little short of the slab, orange safety mesh between posts
  const fx1 = cx - 3.4 * ppm;
  const fh = 1.15 * ppm;
  if (fx1 > 24) {
    g.fillStyle = 'rgba(255,110,40,0.78)';
    g.fillRect(0, groundY - fh, fx1, fh * 0.92);
    g.save();
    g.beginPath();
    g.rect(0, groundY - fh, fx1, fh * 0.92);
    g.clip();
    g.strokeStyle = 'rgba(120,40,10,0.45)';
    g.lineWidth = 1;
    g.beginPath();
    const st = Math.max(6, 0.28 * ppm);
    for (let x = -fh; x < fx1 + fh; x += st) {
      g.moveTo(x, groundY);
      g.lineTo(x + fh, groundY - fh);
      g.moveTo(x, groundY - fh);
      g.lineTo(x + fh, groundY);
    }
    g.stroke();
    g.restore();
    g.strokeStyle = INK;
    g.lineWidth = 1.6;
    sketchLine(g, 0, groundY - fh, fx1, groundY - fh, seed + 2, { over: 2 });
    const post = 1.6 * ppm;
    for (let x = fx1; x > -2; x -= post) {
      g.fillStyle = '#d7d9dc';
      g.fillRect(x - 2, groundY - fh - 3, 4, fh + 3);
      g.strokeRect(x - 2, groundY - fh - 3, 4, fh + 3);
    }
    // The site board, standing in front of the fence
    if (fx1 > 70) {
      const bw = Math.min(fx1 - 14, 124), bh = Math.max(26, 0.78 * ppm);
      const bx = fx1 - bw - 6, by = groundY - fh - bh - 0.35 * ppm;
      g.fillStyle = '#6b6f76';
      g.fillRect(bx + 8, by + bh, 4, groundY - by - bh);
      g.fillRect(bx + bw - 12, by + bh, 4, groundY - by - bh);
      g.fillStyle = '#163a7a';
      g.fillRect(bx, by, bw, bh);
      g.fillStyle = ACCENT;
      g.fillRect(bx, by + bh - 5, bw, 5);
      g.strokeStyle = INK;
      g.lineWidth = 1.8;
      sketchRect(g, bx, by, bw, bh, seed + 3, { over: 2 });
      g.font = `700 ${Math.min(10, bh * 0.34)}px ${MONO}`;
      g.fillStyle = '#ffffff';
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(`SITE · ${label.toUpperCase()}`, bx + bw / 2, by + (bh - 5) / 2, bw - 10);
    }
  }

  // Site cabin, past the crane: a yellow container with windows and steps
  const kx = cx + 4.1 * ppm;
  const kw = 2.8 * ppm, kh = 1.35 * ppm;
  if (kx + 16 < W) {
    g.fillStyle = '#f0b93a';
    g.fillRect(kx, groundY - kh, kw, kh);
    g.fillStyle = '#d29a22';
    g.fillRect(kx + kw * 0.82, groundY - kh, kw * 0.18, kh);
    g.strokeStyle = 'rgba(120,80,10,0.35)';
    g.lineWidth = 1;
    g.beginPath();
    for (let x = kx + 6; x < kx + kw; x += 6) { g.moveTo(x, groundY - kh + 3); g.lineTo(x, groundY - 3); }
    g.stroke();
    g.fillStyle = '#cfe7f7';
    g.fillRect(kx + kw * 0.1, groundY - kh * 0.74, kw * 0.32, kh * 0.36);
    g.fillStyle = '#e9e4d8';
    g.fillRect(kx + kw * 0.56, groundY - kh * 0.86, kw * 0.2, kh * 0.86);
    g.strokeStyle = INK;
    g.lineWidth = 1.8;
    sketchRect(g, kx, groundY - kh, kw, kh, seed + 4, { over: 2 });
    g.lineWidth = 1.3;
    sketchRect(g, kx + kw * 0.1, groundY - kh * 0.74, kw * 0.32, kh * 0.36, seed + 5, { over: 1 });
    sketchRect(g, kx + kw * 0.56, groundY - kh * 0.86, kw * 0.2, kh * 0.86, seed + 6, { over: 1 });
  }

  // A pallet of bricks and two cones by the slab
  const bx = cx - 3.05 * ppm;
  if (bx > 0) {
    const w = 0.55 * ppm, h = 0.42 * ppm;
    g.fillStyle = '#8a6a44';
    g.fillRect(bx - w / 2, groundY - 0.1 * ppm, w, 0.1 * ppm);
    g.fillStyle = '#c95f43';
    g.fillRect(bx - w / 2, groundY - 0.1 * ppm - h, w, h);
    g.strokeStyle = 'rgba(80,30,20,0.6)';
    g.lineWidth = 1;
    g.beginPath();
    for (let r = 1; r < 3; r++) { g.moveTo(bx - w / 2, groundY - 0.1 * ppm - (h * r) / 3); g.lineTo(bx + w / 2, groundY - 0.1 * ppm - (h * r) / 3); }
    g.stroke();
    g.strokeStyle = INK;
    g.lineWidth = 1.5;
    g.strokeRect(bx - w / 2, groundY - 0.1 * ppm - h, w, h + 0.1 * ppm);
  }
  for (const k of [2.3, 3.35]) cone(g, cx + k * ppm, groundY, ppm);

  // The empty slab: poured concrete with rebar sticking up, waiting for the first block
  if (slab) {
    const w = slab.w * ppm, h = slab.h * ppm;
    const x = cx + slab.x * ppm - w / 2, y = groundY - h;
    g.fillStyle = '#c4c0b6';
    g.fillRect(x, y, w, h);
    g.fillStyle = '#a5a197';
    g.fillRect(x + w * 0.85, y, w * 0.15, h);
    g.fillStyle = 'rgba(255,255,255,0.35)';
    g.fillRect(x, y, w, Math.max(2, h * 0.12));
    g.strokeStyle = '#9b5a34';
    g.lineWidth = Math.max(1.5, 0.06 * ppm);
    g.beginPath();
    const n = 6;
    for (let i = 0; i < n; i++) {
      const rx = x + w * (0.1 + (0.8 * i) / (n - 1));
      g.moveTo(rx, y);
      g.lineTo(rx + h1(i + 3) * 2 - 1, y - 0.42 * ppm);
    }
    g.stroke();
    g.strokeStyle = INK;
    g.lineWidth = 2;
    sketchRect(g, x, y, w, h, seed + 8, { over: 3 });
  }
  g.restore();
}

function cone(g: CanvasRenderingContext2D, x: number, gy: number, ppm: number) {
  const h = 0.5 * ppm, w = 0.36 * ppm;
  g.fillStyle = ACCENT;
  g.beginPath();
  g.moveTo(x - w / 2, gy);
  g.lineTo(x, gy - h);
  g.lineTo(x + w / 2, gy);
  g.closePath();
  g.fill();
  g.fillStyle = '#ffffff';
  g.fillRect(x - w * 0.24, gy - h * 0.55, w * 0.48, h * 0.14);
  g.strokeStyle = INK;
  g.lineWidth = 1.4;
  g.stroke();
}

function puffCloud(g: CanvasRenderingContext2D, x: number, y: number, s: number, seed: number) {
  g.fillStyle = '#ffffff';
  g.strokeStyle = 'rgba(20,32,58,0.35)';
  g.lineWidth = 1.4;
  g.beginPath();
  const bumps = [[-0.9, 0, 0.45], [-0.3, -0.32, 0.6], [0.35, -0.22, 0.52], [0.9, 0.02, 0.38]];
  for (const [bx, by, br] of bumps) {
    const r = br * s * (1 + (h1(seed + bx) - 0.5) * 0.1);
    g.moveTo(x + bx * s + r, y + by * s);
    g.arc(x + bx * s, y + by * s, r, 0, Math.PI * 2);
  }
  g.fill();
  g.beginPath();
  for (const [bx, by, br] of bumps) {
    const r = br * s;
    g.moveTo(x + bx * s + r, y + by * s);
    g.arc(x + bx * s, y + by * s, r, 0, Math.PI, true);
  }
  g.stroke();
}
