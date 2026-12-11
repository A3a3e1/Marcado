import { audio } from './audio';
import { Viewport } from './viewport';

export interface PointerState {
  id: number;
  x: number;
  y: number;
  prevX: number;
  prevY: number;
  dx: number;
  dy: number;
  isDown: boolean;
}

export interface InputListener {
  onPointerDown(p: PointerState): void;
  onPointerMove(p: PointerState): void;
  onPointerUp(p: PointerState): void;
}

export class InputManager {
  private readonly pointers = new Map<number, PointerState>();
  private readonly viewport: Viewport;
  private listener: InputListener | null = null;
  private onAnyActivity: (() => void) | null = null;

  constructor(viewport: Viewport) {
    this.viewport = viewport;
    const canvas = viewport.canvas;

    // Prevent iOS Safari scrolling, zooming, and rubber-banding
    const preventTouch = (e: TouchEvent): void => {
      e.preventDefault();
    };
    canvas.addEventListener('touchstart', preventTouch, { passive: false });
    canvas.addEventListener('touchmove', preventTouch, { passive: false });

    canvas.addEventListener('pointerdown', this.handleDown);
    window.addEventListener('pointermove', this.handleMove);
    window.addEventListener('pointerup', this.handleUp);
    window.addEventListener('pointercancel', this.handleUp);
  }

  public setListener(listener: InputListener | null): void {
    this.listener = listener;
  }

  public setActivityCallback(cb: () => void): void {
    this.onAnyActivity = cb;
  }

  public getPrimaryPointer(): PointerState | null {
    for (const p of this.pointers.values()) {
      if (p.isDown) return p;
    }
    return null;
  }

  private handleDown = (e: PointerEvent): void => {
    audio.unlock();
    this.onAnyActivity?.();
    const pos = this.viewport.screenToWorld(e.clientX, e.clientY);
    const state: PointerState = {
      id: e.pointerId,
      x: pos.x,
      y: pos.y,
      prevX: pos.x,
      prevY: pos.y,
      dx: 0,
      dy: 0,
      isDown: true
    };
    this.pointers.set(e.pointerId, state);
    try {
      this.viewport.canvas.setPointerCapture(e.pointerId);
    } catch {
      // Ignore capture errors on synthetic events
    }
    this.listener?.onPointerDown(state);
  };

  private handleMove = (e: PointerEvent): void => {
    const existing = this.pointers.get(e.pointerId);
    if (!existing) return;
    this.onAnyActivity?.();
    const pos = this.viewport.screenToWorld(e.clientX, e.clientY);
    existing.prevX = existing.x;
    existing.prevY = existing.y;
    existing.x = pos.x;
    existing.y = pos.y;
    existing.dx = existing.x - existing.prevX;
    existing.dy = existing.y - existing.prevY;
    this.listener?.onPointerMove(existing);
  };

  private handleUp = (e: PointerEvent): void => {
    const existing = this.pointers.get(e.pointerId);
    if (!existing) return;
    this.onAnyActivity?.();
    const pos = this.viewport.screenToWorld(e.clientX, e.clientY);
    existing.prevX = existing.x;
    existing.prevY = existing.y;
    existing.x = pos.x;
    existing.y = pos.y;
    existing.dx = existing.x - existing.prevX;
    existing.dy = existing.y - existing.prevY;
    existing.isDown = false;
    this.pointers.delete(e.pointerId);
    this.listener?.onPointerUp(existing);
  };
}
