/**
 * The paper: navy blueprint with a world-space grid (it scrolls with the camera, so you see the
 * climb), a height ruler on the left, the ground in section hatch, and a thin sheet border.
 */
import { GRID, MONO, MUTED, PAPER, LINE, ACCENT } from '../render/palette';
import { hatch } from '../render/blueprint';
import { boil, h1, sketchLine, sketchRect } from '../render/sketch';

export interface PaperOpts {
  /** Show the left height ruler. */
  ruler?: boolean;
  /** Tower top (m) for the ruler's marker. */
  top?: number;
  /** Site sign text (today's theme). */
  site?: string;
}

/** A doodled cloud: a few sketchy arcs on a flat base. */
function cloud(g: CanvasRenderingContext2D, x: number, y: number, s: number, seed: number) {
  g.beginPath();
  const bumps = [[-0.9, 0, 0.42], [-0.35, -0.28, 0.55], [0.3, -0.2, 0.5], [0.85, 0.02, 0.36]];
  for (const [bx, by, br] of bumps) {
    const r = br * s * (1 + (h1(seed + bx) - 0.5) * 0.12);
    g.moveTo(x + bx * s + r, y + by * s);
    g.arc(x + bx * s, y + by * s, r, 0, Math.PI, true);
  }
  g.moveTo(x - 1.3 * s, y + 0.02 * s);
  g.lineTo(x + 1.2 * s, y);
  g.stroke();
}

/** Doodles in the sky: drifting clouds (parallax) and, now and then, a few birds. */
function sky(g: CanvasRenderingContext2D, W: number, groundY: number, ppm: number, t: number) {
  g.save();
  g.strokeStyle = 'rgba(230,238,255,0.3)';
  g.lineWidth = 1.2;
  g.lineCap = 'round';
  for (let i = 0; i < 7; i++) {
    const wy = 6 + i * 8.5 + h1(i) * 3;
    const y = groundY - wy * ppm * 0.55;
    if (y < 40 || y > groundY - 30) continue;
    const span = W + 200;
    const x = ((h1(i + 9) * span + t * (5 + h1(i + 3) * 6)) % span) - 100;
    cloud(g, x, y, 16 + h1(i + 5) * 14, boil(t, i * 3));
  }
  // A small flock crosses every ~30 s
  const c = (t % 30) / 30;
  if (c < 0.5) {
    const bx = -40 + (c / 0.5) * (W + 80);
    const by = groundY - 14 * ppm * 0.55;
    if (by > 60) {
      g.strokeStyle = 'rgba(230,238,255,0.55)';
      g.lineWidth = 1.1;
      for (let k = 0; k < 3; k++) {
        const x = bx - k * 16, y = by + (k % 2) * 7 + Math.sin(t * 3 + k) * 2;
        const f = Math.sin(t * 10 + k * 1.7) * 3;
        g.beginPath();
        g.moveTo(x - 5, y - 2 - f);
        g.quadraticCurveTo(x - 2, y - 1, x, y + 1);
        g.quadraticCurveTo(x + 2, y - 1, x + 5, y - 2 - f);
        g.stroke();
      }
    }
  }
  g.restore();
}

/** The site at ground level: a mesh fence, a site cabin and a board with today's theme. */
function site(g: CanvasRenderingContext2D, W: number, groundY: number, ppm: number, t: number, label?: string) {
  const cx = W / 2;
  const seed = boil(t, 77);
  g.save();
  g.strokeStyle = 'rgba(230,238,255,0.5)';
  g.lineWidth = 1;
  g.lineCap = 'round';
  // Fence: from the left edge to just short of the foundation
  const fx1 = cx - 2.55 * ppm;
  const fh = 1.15 * ppm;
  if (fx1 > 24) {
    const post = 0.9 * ppm;
    for (let x = fx1; x > 4; x -= post) sketchLine(g, x, groundY, x, groundY - fh, seed + x, { over: 2 });
    g.save();
    g.beginPath();
    g.rect(0, groundY - fh, fx1, fh);
    g.clip();
    hatch(g, 0, groundY - fh, fx1, fh, 'rgba(230,238,255,0.13)', 5);
    g.restore();
    sketchLine(g, 4, groundY - fh, fx1, groundY - fh, seed + 1, { over: 3 });
    // The site board
    if (label && fx1 > 70) {
      const bw = Math.min(fx1 - 18, 120), bh = 0.75 * ppm;
      const bx = fx1 - bw - 8, by = groundY - fh - bh - 0.5 * ppm;
      sketchLine(g, bx + 6, groundY, bx + 6, by + bh, seed + 2);
      sketchLine(g, bx + bw - 6, groundY, bx + bw - 6, by + bh, seed + 3);
      g.fillStyle = PAPER;
      g.fillRect(bx, by, bw, bh);
      g.strokeStyle = LINE;
      sketchRect(g, bx, by, bw, bh, seed + 4, { over: 3 });
      g.font = `700 ${Math.min(10, bh * 0.36)}px ${MONO}`;
      g.fillStyle = LINE;
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillText(`SITE · ${label.toUpperCase()}`, bx + bw / 2, by + bh / 2, bw - 8);
    }
  }
  // Site cabin, right of the crane mast (wide screens)
  const kx = cx + 3.6 * ppm;
  const kw = 2.6 * ppm, kh = 1.3 * ppm;
  if (kx + 20 < W) {
    g.strokeStyle = 'rgba(230,238,255,0.55)';
    g.fillStyle = PAPER;
    g.fillRect(kx, groundY - kh, kw, kh);
    sketchRect(g, kx, groundY - kh, kw, kh, seed + 9, { over: 3 });
    sketchRect(g, kx + kw * 0.12, groundY - kh * 0.72, kw * 0.3, kh * 0.38, seed + 10, { over: 1 });
    sketchRect(g, kx + kw * 0.62, groundY - kh * 0.8, kw * 0.18, kh * 0.8, seed + 11, { over: 1 });
  }
  g.restore();
}

/** Masking tape holding the sheet down at the top corners. */
function tape(g: CanvasRenderingContext2D, W: number) {
  g.save();
  g.fillStyle = 'rgba(244,226,180,0.2)';
  g.strokeStyle = 'rgba(244,226,180,0.3)';
  g.lineWidth = 0.8;
  for (const [x, a] of [[16, -0.75], [W - 16, 0.75]] as const) {
    g.save();
    g.translate(x, 64);
    g.rotate(a);
    g.fillRect(-20, -6, 40, 12);
    g.beginPath();
    for (let i = -20; i <= 20; i += 4) { g.moveTo(i, -6); g.lineTo(i + 2, -7.5); }
    g.stroke();
    g.restore();
  }
  g.restore();
}

export function drawBackground(g: CanvasRenderingContext2D, W: number, H: number, _progress: number, groundY: number, ppm: number, t: number, o: PaperOpts = {}) {
  g.fillStyle = PAPER;
  g.fillRect(0, 0, W, H);
  // Uneven print: a soft lighter center
  const rg = g.createRadialGradient(W / 2, H * 0.42, 0, W / 2, H * 0.42, Math.max(W, H) * 0.75);
  rg.addColorStop(0, 'rgba(40,90,170,0.32)');
  rg.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = rg;
  g.fillRect(0, 0, W, H);

  // World grid: 0.5 m minor, 5 m major (vertical lines centered on the tower axis)
  const step = 0.5 * ppm;
  if (step >= 5) {
    const cx = W / 2;
    g.lineWidth = 1;
    const lines = (major: boolean) => {
      g.strokeStyle = `${GRID}${major ? 0.17 : 0.07})`;
      g.beginPath();
      const kMin = Math.floor((groundY - H) / step) - 1, kMax = Math.ceil(groundY / step) + 1;
      for (let k = kMin; k <= kMax; k++) {
        if (major ? k % 10 !== 0 : k % 10 === 0) continue;
        const y = Math.round(groundY - k * step) + 0.5;
        g.moveTo(0, y);
        g.lineTo(W, y);
      }
      const n = Math.ceil(W / 2 / step) + 1;
      for (let k = -n; k <= n; k++) {
        if (major ? k % 10 !== 0 : k % 10 === 0) continue;
        const x = Math.round(cx + k * step) + 0.5;
        g.moveTo(x, 0);
        g.lineTo(x, H);
      }
      g.stroke();
    };
    lines(false);
    lines(true);
  }

  sky(g, W, groundY, ppm, t);
  if (groundY < H + 20 && ppm > 12) site(g, W, groundY, ppm, t, o.site);

  // Ground: section hatch below, a firm line, the datum label
  if (groundY < H + 20) {
    g.fillStyle = PAPER;
    g.fillRect(0, groundY, W, H - groundY);
    hatch(g, 0, groundY, W, Math.min(H - groundY, 46), 'rgba(230,238,255,0.22)', 7);
    g.fillStyle = LINE;
    g.fillRect(0, groundY - 0.75, W, 1.5);
    // Datum label, on a paper chip in the hatch (clear of the foundation)
    g.font = `500 10px ${MONO}`;
    g.textAlign = 'right';
    g.textBaseline = 'middle';
    const lw = g.measureText('GL ±0.00').width;
    g.fillStyle = PAPER;
    g.fillRect(W - 18 - lw, groundY + 8, lw + 8, 14);
    g.fillStyle = MUTED;
    g.fillText('GL ±0.00', W - 14, groundY + 15.5);
  }

  // Height ruler: metre ticks, labels every 5 m, an orange marker at the top of the tower
  if (o.ruler && ppm > 2) {
    const x = 10;
    g.strokeStyle = 'rgba(230,238,255,0.45)';
    g.lineWidth = 1;
    g.beginPath();
    const mMin = Math.max(0, Math.floor((groundY - H) / ppm)), mMax = Math.ceil(groundY / ppm);
    const every = ppm < 6 ? 5 : 1;
    for (let m = mMin; m <= mMax; m++) {
      if (m % every) continue;
      const y = Math.round(groundY - m * ppm) + 0.5;
      if (y > groundY + 1 || y < 56) continue;
      g.moveTo(x, y);
      g.lineTo(x + (m % 5 === 0 ? 10 : 5), y);
    }
    g.stroke();
    g.font = `500 9px ${MONO}`;
    g.textAlign = 'left';
    g.textBaseline = 'middle';
    g.fillStyle = MUTED;
    const lab = ppm < 6 ? 10 : 5;
    for (let m = Math.ceil(mMin / lab) * lab; m <= mMax; m += lab) {
      const y = groundY - m * ppm;
      if (m === 0 || y > groundY || y < 62) continue;
      g.fillText(`${m}`, x + 13, y);
    }
    if (o.top !== undefined && o.top > 0) {
      const y = groundY - o.top * ppm;
      if (y > 56 && y < groundY) {
        g.fillStyle = ACCENT;
        g.beginPath();
        g.moveTo(x + 11, y);
        g.lineTo(x + 19, y - 5);
        g.lineTo(x + 19, y + 5);
        g.closePath();
        g.fill();
      }
    }
  }

  tape(g, W);

  // Sheet border
  g.strokeStyle = 'rgba(230,238,255,0.22)';
  g.lineWidth = 1;
  g.strokeRect(4.5, 4.5, W - 9, H - 9);
}
