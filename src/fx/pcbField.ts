import { bus } from '../core/bus';

interface Trace {
  pts: { x: number; y: number }[];
  totalLen: number;
  pulseT: number;
  speed: number;
}

interface Sonar {
  x: number;
  y: number;
  age: number;
}

/**
 * Full-viewport Canvas 2D schematic PCB bus & signal packet field.
 * Orthogonal copper traces with moving telemetry packets, cursor magnetic nodes,
 * and damped sonar rings on click. Automatically adapts to Carbon / Paper / CRT surfaces.
 */
export class PcbSignalField {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null;
  private reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  private rafId = 0;
  private lastTime = 0;
  private width = 0;
  private height = 0;
  private traces: Trace[] = [];
  private sonars: Sonar[] = [];
  private mouse = { x: -999, y: -999 };
  private surface: 'carbon' | 'paper' = 'carbon';
  private crt = false;
  private unsub: (() => void)[] = [];

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');

    this.resize();
    window.addEventListener('resize', this.resize, { passive: true });
    window.addEventListener('pointermove', this.onMove, { passive: true });
    window.addEventListener('pointerdown', this.onDown, { passive: true });
    document.addEventListener('visibilitychange', this.onVisibility);

    this.unsub.push(
      bus.on('surface:change', ({ surface }) => {
        this.surface = surface;
        if (this.reducedMotion) this.draw(0);
      }),
      bus.on('signal:spike', ({ intensity }) => {
        if (intensity > 0.65 && this.sonars.length < 4) {
          this.sonars.push({
            x: this.width * (0.35 + Math.random() * 0.3),
            y: this.height * (0.28 + Math.random() * 0.4),
            age: 0,
          });
        }
      }),
    );

    if (this.reducedMotion) {
      this.draw(0);
    } else {
      this.lastTime = performance.now();
      this.rafId = window.requestAnimationFrame(this.loop);
    }
  }

  setCrt(active: boolean): void {
    this.crt = active;
    if (this.reducedMotion) this.draw(0);
  }

  setSurface(surface: 'carbon' | 'paper'): void {
    this.surface = surface;
    if (this.reducedMotion) this.draw(0);
  }

  destroy(): void {
    window.cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.resize);
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerdown', this.onDown);
    document.removeEventListener('visibilitychange', this.onVisibility);
    for (const off of this.unsub) off();
  }

  private resize = (): void => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.max(1, Math.floor(this.width * dpr));
    this.canvas.height = Math.max(1, Math.floor(this.height * dpr));
    this.ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.buildTraces();
    if (this.reducedMotion) this.draw(0);
  };

  private buildTraces(): void {
    const grid = 64;
    const count = Math.max(8, Math.min(18, Math.floor(this.width / 88)));
    this.traces = [];

    // Deterministic seeded-ish layout so resize stays clean and composed.
    const pseudo = (n: number) => Math.abs(Math.sin(n * 12.9898 + 78.233) * 43758.5453) % 1;

    for (let i = 0; i < count; i += 1) {
      const horiz = i % 2 === 0;
      const pts: { x: number; y: number }[] = [];
      let cx = Math.floor(pseudo(i * 3.1) * (this.width / grid)) * grid;
      let cy = Math.floor(pseudo(i * 5.7) * (this.height / grid)) * grid;
      pts.push({ x: cx, y: cy });

      const segments = 3 + Math.floor(pseudo(i * 7.3) * 3);
      for (let s = 0; s < segments; s += 1) {
        const len = (2 + Math.floor(pseudo(i * 11.1 + s * 2.3) * 5)) * grid;
        const dir = pseudo(i * 13.7 + s * 4.1) > 0.5 ? 1 : -1;
        if ((s % 2 === 0) === horiz) {
          cx = Math.max(grid, Math.min(this.width - grid, cx + dir * len));
        } else {
          cy = Math.max(grid, Math.min(this.height - grid, cy + dir * len));
        }
        pts.push({ x: cx, y: cy });
      }

      let totalLen = 0;
      for (let p = 1; p < pts.length; p += 1) {
        totalLen += Math.hypot(pts[p].x - pts[p - 1].x, pts[p].y - pts[p - 1].y);
      }
      if (totalLen < 120) continue;

      this.traces.push({
        pts,
        totalLen,
        pulseT: pseudo(i * 19.3),
        speed: 0.08 + pseudo(i * 23.1) * 0.14,
      });
    }
  }

  private onMove = (e: PointerEvent): void => {
    this.mouse.x = e.clientX;
    this.mouse.y = e.clientY;
  };

  private onDown = (e: PointerEvent): void => {
    this.sonars.push({ x: e.clientX, y: e.clientY, age: 0 });
    if (this.sonars.length > 5) this.sonars.shift();
  };

  private onVisibility = (): void => {
    if (document.hidden) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    } else if (!this.reducedMotion && this.rafId === 0) {
      this.lastTime = performance.now();
      this.rafId = window.requestAnimationFrame(this.loop);
    }
  };

  private loop = (now: number): void => {
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.draw(dt);
    this.rafId = window.requestAnimationFrame(this.loop);
  };

  private sampleTrace(trace: Trace, t: number): { x: number; y: number } {
    let target = t * trace.totalLen;
    for (let i = 1; i < trace.pts.length; i += 1) {
      const a = trace.pts[i - 1];
      const b = trace.pts[i];
      const seg = Math.hypot(b.x - a.x, b.y - a.y);
      if (target <= seg || i === trace.pts.length - 1) {
        const f = seg > 0 ? Math.max(0, Math.min(1, target / seg)) : 0;
        return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
      }
      target -= seg;
    }
    return trace.pts[0];
  }

  private draw(dt: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    ctx.clearRect(0, 0, this.width, this.height);

    const isPaper = this.surface === 'paper' && !this.crt;
    const accent = this.crt ? '255, 176, 32' : isPaper ? '224, 72, 16' : '255, 90, 31';
    const ink = isPaper ? '20, 20, 18' : '236, 232, 223';

    // Subtle calibration grid ticks
    const step = 64;
    ctx.fillStyle = isPaper ? 'rgba(20, 20, 18, 0.14)' : 'rgba(255, 255, 255, 0.08)';
    for (let y = step; y < this.height; y += step) {
      for (let x = step; x < this.width; x += step) {
        ctx.fillRect(x - 0.5, y - 0.5, 1.5, 1.5);
      }
    }

    // Cursor spotlight wash
    if (this.mouse.x > 0 && this.mouse.y > 0) {
      const g = ctx.createRadialGradient(
        this.mouse.x,
        this.mouse.y,
        0,
        this.mouse.x,
        this.mouse.y,
        240,
      );
      g.addColorStop(0, `rgba(${accent}, ${isPaper ? 0.08 : 0.09})`);
      g.addColorStop(1, `rgba(${accent}, 0)`);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, this.width, this.height);
    }

    // PCB orthogonal traces & roaming packets
    ctx.lineWidth = 1;
    for (const tr of this.traces) {
      tr.pulseT = (tr.pulseT + tr.speed * dt) % 1;

      ctx.strokeStyle = `rgba(${ink}, ${isPaper ? 0.09 : 0.065})`;
      ctx.beginPath();
      ctx.moveTo(tr.pts[0].x, tr.pts[0].y);
      for (let i = 1; i < tr.pts.length; i += 1) ctx.lineTo(tr.pts[i].x, tr.pts[i].y);
      ctx.stroke();

      // Solder pads (vias) at bends — brighten near cursor
      for (let i = 0; i < tr.pts.length; i += 1) {
        const pt = tr.pts[i];
        const dist = Math.hypot(pt.x - this.mouse.x, pt.y - this.mouse.y);
        const near = Math.max(0, 1 - dist / 190);
        if (near > 0.05) {
          ctx.strokeStyle = `rgba(${accent}, ${near * 0.65})`;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 4 + near * 3, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = near > 0.2 ? `rgba(${accent}, ${0.5 + near * 0.5})` : `rgba(${ink}, 0.16)`;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Travelling telemetry packet along trace
      if (!this.reducedMotion) {
        const head = this.sampleTrace(tr, tr.pulseT);
        const tail = this.sampleTrace(tr, Math.max(0, tr.pulseT - 0.08));
        const grad = ctx.createLinearGradient(tail.x, tail.y, head.x, head.y);
        grad.addColorStop(0, `rgba(${accent}, 0)`);
        grad.addColorStop(1, `rgba(${accent}, ${isPaper ? 0.65 : 0.72})`);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(tail.x, tail.y);
        ctx.lineTo(head.x, head.y);
        ctx.stroke();

        ctx.fillStyle = `rgba(${accent}, 0.92)`;
        ctx.beginPath();
        ctx.arc(head.x, head.y, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 1;
      }
    }

    // Expanding sonar ping waves on click / spike
    for (let i = this.sonars.length - 1; i >= 0; i -= 1) {
      const s = this.sonars[i];
      s.age += dt;
      if (s.age > 1.25) {
        this.sonars.splice(i, 1);
        continue;
      }
      const alpha = (1 - s.age / 1.25) * 0.5;
      const r = s.age * 310;
      ctx.strokeStyle = `rgba(${accent}, ${alpha})`;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}
