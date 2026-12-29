import { bus } from '../core/bus';

export type ScopeMode = 'scope' | 'lissajous' | 'fft';

/** Real-time phosphor CRT oscilloscope linked to pointer speed, router bursts, and SQL spikes. */
export class PhosphorScope {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null;
  private reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  private mode: ScopeMode = 'scope';
  private frozen = false;
  private timeDiv = 1.0;
  private gain = 1.0;
  private decay = 0.22;
  private energy = 0.24;
  private phase = 0;
  private mouseVel = 0;
  private lastMouse = { x: 0, y: 0 };
  private rafId = 0;
  private lastT = 0;
  private unsub: (() => void)[] = [];
  private samples = new Float32Array(128);
  private crt = false;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.resize();

    window.addEventListener('resize', this.resize, { passive: true });
    window.addEventListener('pointermove', this.onMove, { passive: true });

    this.unsub.push(
      bus.on('signal:spike', ({ intensity }) => {
        this.energy = Math.min(2.2, this.energy + intensity * 0.9);
      }),
      bus.on('router:packet', ({ fault }) => {
        this.energy = Math.min(2.2, this.energy + (fault ? 1.1 : 0.45));
      }),
      bus.on('sql:executed', ({ usedIndex }) => {
        this.energy = Math.min(2.2, this.energy + (usedIndex ? 0.55 : 0.95));
      }),
    );

    this.lastT = performance.now();
    if (this.reducedMotion) {
      this.renderFrame(0.016);
    } else {
      this.rafId = window.requestAnimationFrame(this.loop);
    }
  }

  setMode(mode: ScopeMode): void {
    this.mode = mode;
    this.clearBuffer();
    if (this.reducedMotion) this.renderFrame(0.016);
  }

  setParams(params: { timeDiv?: number; gain?: number; decay?: number }): void {
    if (params.timeDiv !== undefined) this.timeDiv = params.timeDiv;
    if (params.gain !== undefined) this.gain = params.gain;
    if (params.decay !== undefined) this.decay = params.decay;
  }

  toggleFreeze(): boolean {
    this.frozen = !this.frozen;
    return this.frozen;
  }

  setCrt(active: boolean): void {
    this.crt = active;
  }

  injectBurst(amount = 1.2): void {
    this.energy = Math.min(2.4, this.energy + amount);
  }

  destroy(): void {
    window.cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.resize);
    window.removeEventListener('pointermove', this.onMove);
    for (const off of this.unsub) off();
  }

  private resize = (): void => {
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(240, Math.floor(rect.width || 480));
    const h = Math.max(150, Math.floor(rect.height || 210));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(w * dpr);
    this.canvas.height = Math.floor(h * dpr);
    this.ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.clearBuffer();
  };

  private clearBuffer(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const w = this.canvas.clientWidth || 480;
    const h = this.canvas.clientHeight || 210;
    ctx.fillStyle = '#090b0a';
    ctx.fillRect(0, 0, w, h);
  }

  private onMove = (e: PointerEvent): void => {
    const dx = e.clientX - this.lastMouse.x;
    const dy = e.clientY - this.lastMouse.y;
    this.lastMouse = { x: e.clientX, y: e.clientY };
    this.mouseVel = Math.min(1.6, Math.hypot(dx, dy) / 38);
  };

  private loop = (now: number): void => {
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastT) / 1000));
    this.lastT = now;
    if (!this.frozen) this.renderFrame(dt);
    this.rafId = window.requestAnimationFrame(this.loop);
  };

  private renderFrame(dt: number): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const w = this.canvas.clientWidth || 480;
    const h = this.canvas.clientHeight || 210;

    this.phase += dt * (2.6 * this.timeDiv + this.mouseVel * 2.2);
    this.energy = Math.max(0.22, this.energy * Math.pow(0.28, dt));
    this.mouseVel *= Math.pow(0.08, dt);

    const amp = Math.min(0.42, (0.14 + this.energy * 0.14 + this.mouseVel * 0.12) * this.gain);
    const traceColor = this.crt ? '#ffb020' : '#5de4c7';
    const traceGlow = this.crt ? 'rgba(255,176,32,0.55)' : 'rgba(93,228,199,0.5)';

    // Phosphor persistence fade
    ctx.fillStyle = `rgba(9, 11, 10, ${Math.max(0.08, Math.min(0.65, this.decay))})`;
    ctx.fillRect(0, 0, w, h);

    // Subtle graticule grid
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
    ctx.lineWidth = 1;
    const cols = 8;
    const rows = 4;
    for (let i = 1; i < cols; i += 1) {
      const x = (w / cols) * i;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let j = 1; j < rows; j += 1) {
      const y = (h / rows) * j;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    ctx.save();
    ctx.strokeStyle = traceColor;
    ctx.fillStyle = traceColor;
    ctx.shadowColor = traceGlow;
    ctx.shadowBlur = 10;
    ctx.lineWidth = 1.8;

    if (this.mode === 'scope') {
      ctx.beginPath();
      const mid = h * 0.5;
      for (let i = 0; i < this.samples.length; i += 1) {
        const u = i / (this.samples.length - 1);
        const wave =
          Math.sin(u * Math.PI * 4 * this.timeDiv + this.phase) * 0.65 +
          Math.sin(u * Math.PI * 11 * this.timeDiv - this.phase * 1.9) * 0.25 +
          Math.cos(u * Math.PI * 23 + this.phase * 3.1) * (0.06 + this.energy * 0.08);
        const env = Math.sin(u * Math.PI);
        const y = mid + wave * env * h * amp;
        this.samples[i] = y;
        const x = u * w;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    } else if (this.mode === 'lissajous') {
      ctx.beginPath();
      const cx = w * 0.5;
      const cy = h * 0.5;
      const rx = w * Math.min(0.4, 0.22 + amp * 0.42);
      const ry = h * Math.min(0.42, 0.24 + amp * 0.42);
      const steps = 160;
      const ratioA = 3;
      const ratioB = 2 + Math.round(this.timeDiv) * 0.5;
      for (let i = 0; i <= steps; i += 1) {
        const t = (i / steps) * Math.PI * 2;
        const x = cx + Math.sin(ratioA * t + this.phase * 0.8) * rx;
        const y = cy + Math.sin(ratioB * t) * ry;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    } else {
      const bars = 28;
      const bw = w / bars;
      for (let i = 0; i < bars; i += 1) {
        const u = i / bars;
        const mag =
          Math.abs(Math.sin(u * 9 + this.phase * 1.4)) * 0.55 +
          Math.abs(Math.cos(u * 17 - this.phase * 2.1)) * 0.35;
        const val = Math.min(0.92, mag * (0.4 + this.energy * 0.45) * this.gain);
        const bh = val * (h - 24);
        ctx.fillStyle = val > 0.72 ? '#ff5a1f' : traceColor;
        ctx.fillRect(i * bw + 3, h - bh - 10, Math.max(2, bw - 6), bh);
      }
    }

    ctx.restore();
  }
}
