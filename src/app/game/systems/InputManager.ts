// ===== 输入管理 =====

import { InputState, Vec2 } from '../types';

export class InputManager {
  private state: InputState = {
    keys: new Set(),
    mousePos: { x: 0, y: 0 },
  };

  private canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.bindEvents();
  }

  private bindEvents() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    this.canvas.addEventListener('mousemove', this.onMouseMove);
  }

  private onKeyDown = (e: KeyboardEvent) => {
    this.state.keys.add(e.key.toLowerCase());
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.state.keys.delete(e.key.toLowerCase());
  };

  private onMouseMove = (e: MouseEvent) => {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;
    this.state.mousePos = {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  isKeyDown(key: string): boolean {
    return this.state.keys.has(key.toLowerCase());
  }

  getMovement(): Vec2 {
    let dx = 0;
    let dy = 0;
    if (this.isKeyDown('w') || this.isKeyDown('arrowup')) dy = -1;
    if (this.isKeyDown('s') || this.isKeyDown('arrowdown')) dy = 1;
    if (this.isKeyDown('a') || this.isKeyDown('arrowleft')) dx = -1;
    if (this.isKeyDown('d') || this.isKeyDown('arrowright')) dx = 1;

    // 归一化对角线移动
    if (dx !== 0 && dy !== 0) {
      const len = Math.sqrt(dx * dx + dy * dy);
      dx /= len;
      dy /= len;
    }

    return { x: dx, y: dy };
  }

  getMousePos(): Vec2 {
    return { ...this.state.mousePos };
  }

  destroy() {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    this.canvas.removeEventListener('mousemove', this.onMouseMove);
  }
}
