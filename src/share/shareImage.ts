/**
 * The share card: your building, real, on its street, framed by the blueprint it came from
 * (1080×1350, fits stories and chats). Spoiler-free: the shape of the climb, never the items or values.
 */
import type { DayRecord } from '../core/storage';
import { drawStamp } from '../render/blueprint';
import { text, wordmark } from '../render/draw';
import { ACCENT, BAD, BUILT, GOLD, LINE, MUTED, PAPER, REDLINE } from '../render/palette';
import { buildingOf, buildingTop, drawBuilding, drawSky, drawStreet, floorsTop, PLOT, searchlights } from '../render/city';
import { sketchRect } from '../render/sketch';
import type { StageRow } from './shareText';

const W = 1080, H = 1350;

export function drawShareCard(g: CanvasRenderingContext2D, r: DayRecord, rows: StageRow[], site: string) {
  // Blueprint frame: navy paper and grid all round
  g.fillStyle = PAPER;
  g.fillRect(0, 0, W, H);
  for (let x = 0; x <= W; x += 27) {
    g.fillStyle = x % 135 === 0 ? 'rgba(159,184,232,0.16)' : 'rgba(159,184,232,0.07)';
    g.fillRect(x, 0, 1, H);
  }
  for (let y = 0; y <= H; y += 27) {
    g.fillStyle = y % 135 === 0 ? 'rgba(159,184,232,0.16)' : 'rgba(159,184,232,0.07)';
    g.fillRect(0, y, W, 1);
  }

  // The window: your building, real, on its street at golden hour
  const b = buildingOf(r);
  const wx = 44, wy = 44, ww = W - 88, wh = 880;
  const groundY = wh - 150;
  const ppm = Math.min((groundY - 330) / (buildingTop(b) + 0.6), ww / (PLOT * 1.2));
  g.save();
  g.translate(wx, wy);
  g.beginPath();
  g.rect(0, 0, ww, wh);
  g.clip();
  drawSky(g, ww, wh, groundY, { dusk: 0.15, t: 0 });
  const cx = ww / 2;
  drawStreet(g, ww, wh, groundY, ppm, [cx - PLOT * ppm, cx, cx + PLOT * ppm], { dusk: 0.15, t: 0 });
  if (b.gold && b.outcome !== 'collapse') searchlights(g, cx, groundY - floorsTop(b) * ppm - 2.4 * ppm, 0.6, wh);
  drawBuilding(g, b, cx, groundY, ppm, 0, { lights: 0.15 });
  g.restore();
  g.strokeStyle = LINE;
  g.lineWidth = 3;
  sketchRect(g, wx, wy, ww, wh, r.day * 7 + 1);

  // On the sky: the wordmark and the verdict stamp
  wordmark(g, W / 2, wy + 92, 92, 0.4, LINE, ACCENT);
  const cls = r.cls ?? 'ok';
  const col = cls === 'gold' ? GOLD : cls === 'red' ? REDLINE : LINE;
  g.save();
  g.shadowColor = 'rgba(10,20,50,0.35)';
  g.shadowBlur = 12;
  drawStamp(g, r.title ?? 'TOPPED OUT', W / 2, wy + 262, 46, col, 1, r.day, W - 300);
  g.restore();

  // Under it: the drawing's title block
  text(g, `${r.height.toFixed(1)}m`, W / 2, 1005, { display: true, size: 104, color: LINE });
  text(g, `SHEET ${r.day}  ·  ${(r.theme ?? '').toUpperCase()}`, W / 2, 1082, { size: 28, color: MUTED, mono: true, weight: 500, spacing: 4 });

  // The climb: one row of tiles per stage, Summit on top (shape only, never the items)
  const fitColor = { fit: BUILT, wobble: GOLD, tip: BAD, fallen: 'none' } as const;
  const tw = 40, th = 26, gap = 7;
  let y = 1262;
  rows.forEach((row) => {
    const n = row.fits.length;
    let x = (W - (n * tw + (n - 1) * gap)) / 2;
    y -= th + 8;
    for (const f of row.fits) {
      if (f === 'fallen') {
        g.setLineDash([6, 5]);
        g.strokeStyle = 'rgba(230,238,255,0.5)';
        g.lineWidth = 2;
        g.strokeRect(x + 1, y + 1, tw - 2, th - 2);
        g.setLineDash([]);
      } else {
        g.fillStyle = fitColor[f];
        g.fillRect(x, y, tw, th);
      }
      x += tw + gap;
    }
  });
  text(g, site.toUpperCase(), W / 2, 1300, { size: 24, color: ACCENT, mono: true, weight: 700, spacing: 4 });
}

export async function shareImage(r: DayRecord, rows: StageRow[], site: string): Promise<Blob | null> {
  await document.fonts?.ready;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  drawShareCard(c.getContext('2d')!, r, rows, site);
  return new Promise((res) => c.toBlob((b) => res(b), 'image/png'));
}
