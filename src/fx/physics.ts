import { synth } from './audio';

interface ChipBody {
  el: HTMLElement;
  x: number;
  y: number;
  vx: number;
  vy: number;
  w: number;
  h: number;
  dragging: boolean;
}

export class ChipPhysicsArena {
  private stage: HTMLElement;
  private bodies: ChipBody[] = [];
  private active = false;
  private rafId = 0;
  private lastTime = 0;
  private listenersAbort = new AbortController();

  constructor(stage: HTMLElement) {
    this.stage = stage;
    this.bindChips();
  }

  isActive(): boolean {
    return this.active;
  }

  enableGravity(): void {
    if (!this.active) this.snapshotToPhysics();
    // Give each chip a playful slight impulse so the drop feels alive.
    for (const b of this.bodies) {
      b.vx += (Math.random() - 0.5) * 260;
      b.vy -= Math.random() * 140;
    }
    this.startLoop();
  }

  toggleGravity(): boolean {
    if (this.active) {
      this.reset();
      return false;
    }
    this.enableGravity();
    return true;
  }

  reset(): void {
    this.active = false;
    window.cancelAnimationFrame(this.rafId);
    this.rafId = 0;
    this.stage.classList.remove('is-gravity');
    for (const b of this.bodies) {
      b.dragging = false;
      b.vx = 0;
      b.vy = 0;
      b.el.classList.remove('is-physics', 'is-dragging');
      b.el.style.transform = '';
      b.el.style.width = '';
    }
    this.bodies = [];
  }

  private bindChips(): void {
    const signal = this.listenersAbort.signal;
    const chips = Array.from(this.stage.querySelectorAll<HTMLElement>('.skill-chip'));
    chips.forEach((el) => {
      let lastX = 0;
      let lastY = 0;
      let lastT = 0;
      let pointerId: number | null = null;
      let offsetX = 0;
      let offsetY = 0;

      el.addEventListener(
        'pointerdown',
        (e) => {
          if (e.button !== 0 && e.pointerType === 'mouse') return;
          if (!this.active) this.snapshotToPhysics();
          const body = this.bodies.find((b) => b.el === el);
          if (!body) return;

          pointerId = e.pointerId;
          el.setPointerCapture(pointerId);
          const stageRect = this.stage.getBoundingClientRect();
          offsetX = e.clientX - stageRect.left - body.x;
          offsetY = e.clientY - stageRect.top - body.y;
          lastX = e.clientX;
          lastY = e.clientY;
          lastT = performance.now();
          body.dragging = true;
          body.vx = 0;
          body.vy = 0;
          el.classList.add('is-dragging');
          synth.playClick();
        },
        { signal },
      );

      el.addEventListener(
        'pointermove',
        (e) => {
          if (pointerId !== e.pointerId) return;
          const body = this.bodies.find((b) => b.el === el);
          if (!body || !body.dragging) return;

          const stageRect = this.stage.getBoundingClientRect();
          const pad = 8;
          const maxX = Math.max(pad, this.stage.clientWidth - body.w - pad);
          const maxY = Math.max(pad, this.stage.clientHeight - body.h - pad);
          body.x = Math.max(pad, Math.min(maxX, e.clientX - stageRect.left - offsetX));
          body.y = Math.max(pad, Math.min(maxY, e.clientY - stageRect.top - offsetY));

          const now = performance.now();
          const dt = Math.max(0.008, (now - lastT) / 1000);
          body.vx = (e.clientX - lastX) / dt;
          body.vy = (e.clientY - lastY) / dt;
          lastX = e.clientX;
          lastY = e.clientY;
          lastT = now;
          this.applyTransform(body);
        },
        { signal },
      );

      const release = (e: PointerEvent) => {
        if (pointerId !== e.pointerId) return;
        const body = this.bodies.find((b) => b.el === el);
        if (body) {
          body.dragging = false;
          // Drop stale throw impulse if the pointer paused before release.
          if (performance.now() - lastT > 80) {
            body.vx = 0;
            body.vy = 0;
          } else {
            body.vx = Math.max(-1100, Math.min(1100, body.vx));
            body.vy = Math.max(-1100, Math.min(1100, body.vy));
          }
        }
        el.classList.remove('is-dragging');
        if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
        pointerId = null;
      };

      el.addEventListener('pointerup', release, { signal });
      el.addEventListener('pointercancel', release, { signal });
    });
  }

  private snapshotToPhysics(): void {
    const stageRect = this.stage.getBoundingClientRect();
    const chips = Array.from(this.stage.querySelectorAll<HTMLElement>('.skill-chip'));
    this.stage.classList.add('is-gravity');

    this.bodies = chips.map((el) => {
      const r = el.getBoundingClientRect();
      return {
        el,
        x: r.left - stageRect.left,
        y: r.top - stageRect.top,
        vx: 0,
        vy: 0,
        w: r.width,
        h: r.height,
        dragging: false,
      };
    });

    for (const b of this.bodies) {
      b.el.style.width = `${Math.ceil(b.w)}px`;
      b.el.classList.add('is-physics');
      this.applyTransform(b);
    }

    this.active = true;
    this.startLoop();
  }

  private startLoop(): void {
    if (this.rafId !== 0) return;
    this.lastTime = performance.now();
    const tick = (now: number) => {
      if (!this.active) {
        this.rafId = 0;
        return;
      }
      const dt = Math.min(0.033, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this.step(dt);
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  private step(dt: number): void {
    const gravity = 980;
    const bounce = 0.58;
    const floorY = this.stage.clientHeight - 8;
    const rightX = this.stage.clientWidth - 8;

    for (const b of this.bodies) {
      if (b.dragging) continue;
      b.vy += gravity * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;

      if (b.x < 8) {
        b.x = 8;
        b.vx = Math.abs(b.vx) * bounce;
      } else if (b.x + b.w > rightX) {
        b.x = Math.max(8, rightX - b.w);
        b.vx = -Math.abs(b.vx) * bounce;
      }

      if (b.y < 8) {
        b.y = 8;
        b.vy = Math.abs(b.vy) * bounce;
      } else if (b.y + b.h > floorY) {
        if (b.vy > 180) synth.playBounce(Math.min(1, b.vy / 850));
        b.y = Math.max(8, floorY - b.h);
        b.vy = -Math.abs(b.vy) * bounce;
        b.vx *= 0.9;
        if (Math.abs(b.vy) < 18) b.vy = 0;
      }

      this.applyTransform(b);
    }
  }

  private applyTransform(b: ChipBody): void {
    b.el.style.transform = `translate3d(${b.x.toFixed(1)}px, ${b.y.toFixed(1)}px, 0)`;
  }

  destroy(): void {
    this.listenersAbort.abort();
    this.reset();
  }
}
