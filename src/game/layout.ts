import type { Rect } from '../core/math';

export interface Layout {
  W: number;
  H: number;
  col: number;
  colX: number;
  hudH: number;
  stage: Rect;        // the challenge card
  content: Rect;      // inside the card, below verb + timer
  cards: Rect[];      // the three block-pick cards
  bank: Rect;         // hold-to-bank pill
  ppm: number;        // pixels per meter
}

export function computeLayout(W: number, H: number): Layout {
  const col = Math.min(W, 480);
  const colX = (W - col) / 2;
  const hudH = 84;
  const stageH = Math.min(H * 0.62, 540, H - hudH - 120);
  const stage = { x: colX + 12, y: hudH + 8, w: col - 24, h: stageH };
  const content = { x: stage.x + 12, y: stage.y + 62, w: stage.w - 24, h: stage.h - 74 };
  const cardH = Math.min(156, H * 0.2);
  const gap = 10;
  const cardW = (col - 24 - gap * 2) / 3;
  const cardY = H - cardH - 18;
  const cards = [0, 1, 2].map((i) => ({ x: colX + 12 + i * (cardW + gap), y: cardY, w: cardW, h: cardH }));
  const bank = { x: colX + col / 2 - 110, y: cardY - 70, w: 220, h: 52 };
  const ppm = Math.max(22, Math.min(40, col / 12.5));
  return { W, H, col, colX, hudH, stage, content, cards, bank, ppm };
}
