/**
 * The drafting pencil: a cartoon prop that draws every block. It follows the pen tip a block
 * reports while it's being drawn, lifts and flies between jobs, and rests off-sheet when idle.
 */
import { damp } from '../core/math';
import { ACCENT, PAPER } from './palette';

const BODY = '#f2c14e';
const BODY_DARK = '#c99a2e';
const WOOD = '#f4d9a8';
const METAL = '#c9d3e6';

/** Draw the pencil with its graphite tip at (x, y). `lift` raises it off the paper (0..1). */
export function drawPencil(g: CanvasRenderingContext2D, x: number, y: number, scale: number, ang: number, lift = 0, color = '#3b4457') {
  const L = 74 * scale, W = 11 * scale;
  g.save();
  // A soft shadow on the paper, which separates from the tip as the pencil lifts
  g.globalAlpha *= 0.22;
  g.fillStyle = '#000';
  g.beginPath();
  g.ellipse(x + 6 + lift * 10, y + 4 + lift * 6, 3 + lift * 2, 1.5 + lift, 0, 0, Math.PI * 2);
  g.fill();
  g.restore();

  g.save();
  g.translate(x, y - lift * 12 * scale);
  g.rotate(ang);
  g.lineJoin = 'round';
  g.lineWidth = 1.4 * scale;
  g.strokeStyle = PAPER;
  const cone = L * 0.2, lead = L * 0.07;
  // Wood cone and the graphite point
  g.fillStyle = WOOD;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(cone, -W / 2);
  g.lineTo(cone, W / 2);
  g.closePath();
  g.fill();
  g.stroke();
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(0, 0);
  g.lineTo(lead, -W * 0.18);
  g.lineTo(lead, W * 0.18);
  g.closePath();
  g.fill();
  // Hexagonal body: three facets
  const b0 = cone, b1 = L * 0.86;
  g.fillStyle = BODY;
  g.fillRect(b0, -W / 2, b1 - b0, W);
  g.fillStyle = BODY_DARK;
  g.fillRect(b0, W / 6, b1 - b0, W / 3);
  g.fillStyle = 'rgba(255,255,255,0.35)';
  g.fillRect(b0, -W / 2 + 1, b1 - b0, W / 5);
  // Scalloped wood edge where the paint stops
  g.fillStyle = BODY;
  for (let i = 0; i < 3; i++) {
    g.beginPath();
    g.arc(b0, -W / 3 + (i * W) / 3, W / 6, Math.PI / 2, -Math.PI / 2, true);
    g.fill();
  }
  g.strokeRect(b0, -W / 2, b1 - b0, W);
  // Ferrule and eraser
  const f1 = L * 0.93;
  g.fillStyle = METAL;
  g.fillRect(b1, -W / 2, f1 - b1, W);
  g.strokeRect(b1, -W / 2, f1 - b1, W);
  g.beginPath();
  g.moveTo(b1 + (f1 - b1) / 2, -W / 2);
  g.lineTo(b1 + (f1 - b1) / 2, W / 2);
  g.stroke();
  g.fillStyle = ACCENT;
  g.beginPath();
  g.moveTo(f1, -W / 2);
  g.lineTo(L - 2 * scale, -W / 2);
  g.quadraticCurveTo(L + 2 * scale, 0, L - 2 * scale, W / 2);
  g.lineTo(f1, W / 2);
  g.closePath();
  g.fill();
  g.stroke();
  g.restore();
}

export interface PenTarget { x: number; y: number; mode: 'sketch' | 'ink' | 'red' }

/** The pencil's motion: snappy while drawing, a lifted swoop between jobs, away when idle. */
export class PencilRig {
  x = -200;
  y = -200;
  lift = 1;
  /** Seconds since the pencil last drew (it lingers a moment, then leaves). */
  idle = 9;
  mode: PenTarget['mode'] = 'ink';
  /** Distance the tip moved on paper this frame (for graphite specks and sound). */
  moved = 0;
  ang = -0.95;

  update(dt: number, target: PenTarget | null, rest: { x: number; y: number }) {
    const px = this.x, py = this.y;
    if (target) {
      this.mode = target.mode;
      const far = Math.hypot(target.x - this.x, target.y - this.y) > 40;
      if (this.idle > 0.6) { this.x = rest.x; this.y = rest.y; }
      const k = far ? 16 : 45;
      this.x = damp(this.x, target.x, k, dt);
      this.y = damp(this.y, target.y, k, dt);
      this.lift = damp(this.lift, far ? 1 : 0, 25, dt);
      this.idle = 0;
    } else {
      this.idle += dt;
      this.lift = damp(this.lift, 1, 12, dt);
      if (this.idle > 0.35) {
        this.x = damp(this.x, rest.x, 5, dt);
        this.y = damp(this.y, rest.y, 5, dt);
      }
    }
    this.moved = this.lift < 0.3 ? Math.hypot(this.x - px, this.y - py) : 0;
    // A slight lean into the stroke direction
    const vx = (this.x - px) / Math.max(dt, 1e-3);
    this.ang = damp(this.ang, -0.95 + Math.max(-0.25, Math.min(0.25, vx * 0.0006)), 8, dt);
  }

  get visible() { return this.x > -100 && this.idle < 3; }

  render(g: CanvasRenderingContext2D, scale = 1) {
    if (!this.visible) return;
    drawPencil(g, this.x, this.y, scale, this.ang, this.lift, this.mode === 'red' ? '#c23b3b' : '#3b4457');
  }
}
