import type { Vec } from './math';

export interface InputHandler {
  down?(p: Vec, id: number): void;
  move?(p: Vec, id: number): void;
  up?(p: Vec, id: number): void;
  key?(key: string, e: KeyboardEvent): void;
}

/** Unified pointer (touch/mouse/pen) + keyboard input. Coordinates are CSS pixels. */
export class Input {
  private handlers: InputHandler[] = [];
  pointer: Vec = { x: -1, y: -1 };
  isDown = false;
  /** Fired once on the very first user gesture (to unlock audio). */
  onFirstGesture: (() => void) | null = null;

  constructor(el: HTMLElement) {
    const pos = (e: PointerEvent): Vec => ({ x: e.clientX, y: e.clientY });
    const gesture = () => {
      if (this.onFirstGesture) {
        const f = this.onFirstGesture;
        this.onFirstGesture = null;
        f();
      }
    };
    el.addEventListener('pointerdown', (e) => {
      gesture();
      el.setPointerCapture?.(e.pointerId);
      this.isDown = true;
      this.pointer = pos(e);
      this.top()?.down?.(this.pointer, e.pointerId);
      e.preventDefault();
    });
    el.addEventListener('pointermove', (e) => {
      this.pointer = pos(e);
      this.top()?.move?.(this.pointer, e.pointerId);
    });
    const up = (e: PointerEvent) => {
      this.isDown = false;
      this.pointer = pos(e);
      this.top()?.up?.(this.pointer, e.pointerId);
    };
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    window.addEventListener('keydown', (e) => {
      gesture();
      if (e.repeat) return;
      // Don't steal keys from text inputs (typing challenges handle their own).
      if ((e.target as HTMLElement)?.tagName === 'INPUT') return;
      this.top()?.key?.(e.key, e);
    });
    el.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  private top(): InputHandler | undefined {
    return this.handlers[this.handlers.length - 1];
  }

  push(h: InputHandler) { this.handlers.push(h); }
  remove(h: InputHandler) { this.handlers = this.handlers.filter((x) => x !== h); }
  set(h: InputHandler) { this.handlers = [h]; }
}
