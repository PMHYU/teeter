import { INK } from './palette';

export type Mood = 'happy' | 'calm' | 'worried' | 'scared' | 'grit' | 'cheer' | 'scream' | 'dizzy' | 'sleepy';

/**
 * Baby-schema face: big eyes, low on the body, small mouth.
 * `look` is a direction (-1..1) the pupils drift toward; `blink` 0..1 closes eyes.
 */
export function drawFace(g: CanvasRenderingContext2D, cx: number, cy: number, size: number, mood: Mood, look = { x: 0, y: 0 }, blink = 0, t = 0) {
  const s = size;
  const eyeR = s * 0.17;
  const gap = s * 0.27;
  const ey = cy - s * 0.06;
  g.save();
  g.lineCap = 'round';
  g.lineJoin = 'round';

  const eye = (ex: number) => {
    if (mood === 'cheer' || mood === 'happy' && blink > 0.5) {
      // ^ ^ happy closed eyes
      g.beginPath();
      g.moveTo(ex - eyeR, ey + eyeR * 0.3);
      g.quadraticCurveTo(ex, ey - eyeR * 1.1, ex + eyeR, ey + eyeR * 0.3);
      g.lineWidth = s * 0.07;
      g.strokeStyle = INK;
      g.stroke();
      return;
    }
    if (mood === 'dizzy') {
      g.lineWidth = s * 0.06;
      g.strokeStyle = INK;
      const r = eyeR * 0.8;
      g.beginPath();
      g.moveTo(ex - r, ey - r); g.lineTo(ex + r, ey + r);
      g.moveTo(ex + r, ey - r); g.lineTo(ex - r, ey + r);
      g.stroke();
      return;
    }
    const open = mood === 'sleepy' ? 0.35 : 1 - blink;
    const big = mood === 'scared' || mood === 'scream' ? 1.25 : 1;
    g.save();
    g.translate(ex, ey);
    g.scale(1, Math.max(0.08, open));
    g.beginPath();
    g.arc(0, 0, eyeR * big, 0, Math.PI * 2);
    g.fillStyle = '#fff';
    g.fill();
    g.lineWidth = s * 0.045;
    g.strokeStyle = INK;
    g.stroke();
    const pr = eyeR * (mood === 'scared' || mood === 'scream' ? 0.38 : 0.55);
    const jitter = mood === 'scared' ? Math.sin(t * 40) * eyeR * 0.08 : 0;
    g.beginPath();
    g.arc(look.x * eyeR * 0.4 + jitter, look.y * eyeR * 0.35, pr, 0, Math.PI * 2);
    g.fillStyle = INK;
    g.fill();
    g.beginPath();
    g.arc(look.x * eyeR * 0.4 - pr * 0.35, look.y * eyeR * 0.35 - pr * 0.4, pr * 0.35, 0, Math.PI * 2);
    g.fillStyle = '#fff';
    g.fill();
    g.restore();
  };
  eye(cx - gap);
  eye(cx + gap);

  // Brows for strong emotions
  if (mood === 'worried' || mood === 'scared' || mood === 'grit' || mood === 'scream') {
    g.lineWidth = s * 0.06;
    g.strokeStyle = INK;
    const by = ey - eyeR * 1.55;
    const tilt = mood === 'grit' ? -1 : 1;
    g.beginPath();
    g.moveTo(cx - gap - eyeR, by + eyeR * 0.35 * tilt);
    g.lineTo(cx - gap + eyeR * 0.7, by - eyeR * 0.25 * tilt);
    g.moveTo(cx + gap + eyeR, by + eyeR * 0.35 * tilt);
    g.lineTo(cx + gap - eyeR * 0.7, by - eyeR * 0.25 * tilt);
    g.stroke();
  }

  // Mouth
  const my = cy + s * 0.22;
  const mw = s * 0.16;
  g.lineWidth = s * 0.06;
  g.strokeStyle = INK;
  g.fillStyle = INK;
  switch (mood) {
    case 'happy':
    case 'calm':
      g.beginPath();
      g.moveTo(cx - mw, my - s * 0.02);
      g.quadraticCurveTo(cx, my + s * (mood === 'happy' ? 0.12 : 0.06), cx + mw, my - s * 0.02);
      g.stroke();
      break;
    case 'cheer':
      g.beginPath();
      g.moveTo(cx - mw * 1.3, my - s * 0.04);
      g.quadraticCurveTo(cx, my + s * 0.26, cx + mw * 1.3, my - s * 0.04);
      g.closePath();
      g.fill();
      g.beginPath();
      g.fillStyle = '#ff7b9c';
      g.ellipse(cx, my + s * 0.07, mw * 0.6, s * 0.04, 0, 0, Math.PI * 2);
      g.fill();
      break;
    case 'worried':
      g.beginPath();
      g.moveTo(cx - mw, my + s * 0.03);
      g.bezierCurveTo(cx - mw / 2, my - s * 0.04, cx + mw / 2, my + s * 0.08, cx + mw, my);
      g.stroke();
      break;
    case 'scared':
      g.beginPath();
      g.ellipse(cx, my + s * 0.02, mw * 0.5, s * 0.07, 0, 0, Math.PI * 2);
      g.fill();
      break;
    case 'scream':
      g.beginPath();
      g.ellipse(cx, my + s * 0.05, mw * 0.85, s * 0.15 + Math.sin(t * 30) * s * 0.015, 0, 0, Math.PI * 2);
      g.fill();
      break;
    case 'grit': {
      const h = s * 0.1;
      g.beginPath();
      g.rect(cx - mw * 1.2, my - h / 2, mw * 2.4, h);
      g.fillStyle = '#fff';
      g.fill();
      g.lineWidth = s * 0.045;
      g.stroke();
      g.beginPath();
      for (let i = 1; i < 4; i++) {
        const x = cx - mw * 1.2 + (mw * 2.4 * i) / 4;
        g.moveTo(x, my - h / 2);
        g.lineTo(x, my + h / 2);
      }
      g.moveTo(cx - mw * 1.2, my);
      g.lineTo(cx + mw * 1.2, my);
      g.stroke();
      break;
    }
    case 'dizzy':
    case 'sleepy':
      g.beginPath();
      g.moveTo(cx - mw * 0.7, my + s * 0.02);
      g.lineTo(cx + mw * 0.7, my + s * 0.02);
      g.stroke();
      break;
  }

  // Blush for positive moods
  if (mood === 'happy' || mood === 'cheer') {
    g.fillStyle = 'rgba(255,120,150,0.45)';
    g.beginPath();
    g.ellipse(cx - gap * 1.55, my - s * 0.04, s * 0.07, s * 0.045, 0, 0, Math.PI * 2);
    g.ellipse(cx + gap * 1.55, my - s * 0.04, s * 0.07, s * 0.045, 0, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}

/** A sweat drop on the side of a block's face. */
export function sweat(g: CanvasRenderingContext2D, x: number, y: number, s: number, phase: number) {
  const k = (phase % 1);
  g.save();
  g.globalAlpha = 1 - k;
  g.translate(x, y + k * s * 0.6);
  g.beginPath();
  g.moveTo(0, -s * 0.12);
  g.quadraticCurveTo(s * 0.08, 0, 0, s * 0.06);
  g.quadraticCurveTo(-s * 0.08, 0, 0, -s * 0.12);
  g.fillStyle = '#9be7ff';
  g.fill();
  g.lineWidth = 2;
  g.strokeStyle = INK;
  g.stroke();
  g.restore();
}
