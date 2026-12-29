import type { CloudKind } from './data/content';

export interface Point3D {
  x: number;
  y: number;
  z: number;
  phase: number;
  weight: number;
}

/** Pure procedural 3D point-cloud generator (zero external assets, deterministic). */
export function buildCloudPoints(kind: CloudKind): Point3D[] {
  const pts: Point3D[] = [];

  if (kind === 'torus') {
    const majorSteps = 54;
    const minorSteps = 16;
    const R = 1.05;
    const r = 0.42;
    for (let i = 0; i < majorSteps; i += 1) {
      const u = (i / majorSteps) * Math.PI * 2;
      for (let j = 0; j < minorSteps; j += 1) {
        const v = (j / minorSteps) * Math.PI * 2;
        const twist = u * 1.5;
        const rr = r * (0.86 + 0.14 * Math.sin(v * 3 + twist));
        const x = (R + rr * Math.cos(v)) * Math.cos(u);
        const y = (R + rr * Math.cos(v)) * Math.sin(u);
        const z = rr * Math.sin(v);
        pts.push({ x, y, z, phase: u + v * 0.5, weight: 0.75 + 0.25 * Math.cos(v) });
      }
    }
    return pts;
  }

  if (kind === 'sphere') {
    // Golden-ratio Fibonacci sphere + denser equatorial band + inner core
    const total = 440;
    const golden = Math.PI * (3 - Math.sqrt(5));
    for (let i = 0; i < total; i += 1) {
      const y = 1 - (i / (total - 1)) * 2;
      const radius = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = golden * i;
      pts.push({
        x: Math.cos(theta) * radius * 1.15,
        y: y * 1.15,
        z: Math.sin(theta) * radius * 1.15,
        phase: theta * 0.4 + y * 2.1,
        weight: 0.9,
      });
    }
    for (let i = 0; i < 90; i += 1) {
      const y = 1 - (i / 89) * 2;
      const radius = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = golden * i * 1.7;
      pts.push({
        x: Math.cos(theta) * radius * 0.48,
        y: y * 0.48,
        z: Math.sin(theta) * radius * 0.48,
        phase: theta,
        weight: 1.25,
      });
    }
    return pts;
  }

  if (kind === 'rings') {
    const layers = 8;
    const perRing = 64;
    for (let l = 0; l < layers; l += 1) {
      const y = ((l / (layers - 1)) - 0.5) * 1.65;
      const rad = 0.78 + 0.34 * Math.sin((l / (layers - 1)) * Math.PI);
      for (let i = 0; i < perRing; i += 1) {
        const a = (i / perRing) * Math.PI * 2 + l * 0.16;
        pts.push({
          x: Math.cos(a) * rad,
          y,
          z: Math.sin(a) * rad,
          phase: l * 0.7 + a,
          weight: i % 4 === 0 ? 1.25 : 0.75,
        });
      }
    }
    return pts;
  }

  if (kind === 'terrain') {
    const cols = 26;
    const rows = 18;
    for (let r = 0; r < rows; r += 1) {
      for (let c = 0; c < cols; c += 1) {
        const x = ((c / (cols - 1)) - 0.5) * 2.55;
        const z = ((r / (rows - 1)) - 0.5) * 1.95;
        pts.push({ x, y: 0, z, phase: x * 2.1 + z * 1.8, weight: 0.9 });
      }
    }
    return pts;
  }

  // lattice: clean 3D architectural point matrix
  const n = 7;
  for (let x = 0; x < n; x += 1) {
    for (let y = 0; y < n; y += 1) {
      for (let z = 0; z < n; z += 1) {
        // Keep outer shell + central cross planes for airy sculptural clarity.
        const onShell = x === 0 || x === n - 1 || y === 0 || y === n - 1 || z === 0 || z === n - 1;
        const onCore = x === 3 || y === 3 || z === 3;
        if (!onShell && !onCore) continue;
        const px = ((x / (n - 1)) - 0.5) * 1.65;
        const py = ((y / (n - 1)) - 0.5) * 1.65;
        const pz = ((z / (n - 1)) - 0.5) * 1.65;
        pts.push({ x: px, y: py, z: pz, phase: px + py + pz, weight: onShell ? 0.95 : 0.65 });
      }
    }
  }
  return pts;
}

export class DotCloudCanvas {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null;
  private kind: CloudKind;
  private points: Point3D[];
  private width = 1;
  private height = 1;
  private pointerX = 0;
  private pointerY = 0;
  private smoothX = 0;
  private smoothY = 0;
  private hovering = false;
  private visible = true;
  private rafId = 0;
  private startT = performance.now();
  private reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  private io: IntersectionObserver | null = null;
  private isHero: boolean;
  private host: Element;

  constructor(canvas: HTMLCanvasElement, kind: CloudKind, isHero = false) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.kind = kind;
    this.isHero = isHero;
    this.host = canvas.closest('.project-card') ?? canvas;
    this.points = buildCloudPoints(kind);

    this.resize();
    window.addEventListener('resize', this.resize, { passive: true });
    document.addEventListener('visibilitychange', this.onVisibility);
    this.reducedMq.addEventListener('change', this.onMotionChange);

    if (isHero) {
      window.addEventListener('pointermove', this.onGlobalPointer, { passive: true });
      document.addEventListener('mouseleave', this.onLeave);
    } else {
      this.host.addEventListener('pointermove', this.onLocalPointer as EventListener, { passive: true });
      this.host.addEventListener('pointerenter', this.onEnter as EventListener, { passive: true });
      this.host.addEventListener('pointerleave', this.onLeave as EventListener, { passive: true });
    }

    if ('IntersectionObserver' in window) {
      this.io = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          this.visible = Boolean(entry?.isIntersecting);
          this.syncLoop();
        },
        { threshold: 0.05 },
      );
      this.io.observe(canvas);
    }

    this.syncLoop();
  }

  private currentTime(): number {
    return this.reducedMq.matches ? 0 : (performance.now() - this.startT) / 1000;
  }

  setKind(kind: CloudKind): void {
    this.kind = kind;
    this.points = buildCloudPoints(kind);
    this.renderFrame(this.currentTime());
  }

  destroy(): void {
    this.stop();
    window.removeEventListener('resize', this.resize);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.reducedMq.removeEventListener('change', this.onMotionChange);
    if (this.isHero) {
      window.removeEventListener('pointermove', this.onGlobalPointer);
      document.removeEventListener('mouseleave', this.onLeave);
    } else {
      this.host.removeEventListener('pointermove', this.onLocalPointer as EventListener);
      this.host.removeEventListener('pointerenter', this.onEnter as EventListener);
      this.host.removeEventListener('pointerleave', this.onLeave as EventListener);
    }
    this.io?.disconnect();
  }

  private resize = (): void => {
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(1, Math.floor(rect.width));
    this.height = Math.max(1, Math.floor(rect.height));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(this.width * dpr);
    this.canvas.height = Math.floor(this.height * dpr);
    this.ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.renderFrame(this.currentTime());
  };

  private onGlobalPointer = (e: PointerEvent): void => {
    this.pointerX = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
    this.pointerY = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    this.hovering = true;
  };

  private onLocalPointer = (e: PointerEvent): void => {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    this.pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    this.pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
  };

  private onEnter = (): void => {
    this.hovering = true;
  };

  private onLeave = (): void => {
    this.hovering = false;
    this.pointerX = 0;
    this.pointerY = 0;
  };

  private onVisibility = (): void => this.syncLoop();
  private onMotionChange = (): void => this.syncLoop();

  private stop(): void {
    if (this.rafId !== 0) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  private syncLoop(): void {
    const shouldRun = this.visible && !document.hidden && !this.reducedMq.matches;
    if (!shouldRun) {
      this.stop();
      this.renderFrame(0);
      return;
    }
    if (this.rafId === 0) {
      const tick = (now: number) => {
        this.renderFrame((now - this.startT) / 1000);
        this.rafId = window.requestAnimationFrame(tick);
      };
      this.rafId = window.requestAnimationFrame(tick);
    }
  }

  private renderFrame(t: number): void {
    const ctx = this.ctx;
    if (!ctx) return;

    ctx.clearRect(0, 0, this.width, this.height);

    // Smooth pointer inertia (frozen under reduced motion)
    if (this.reducedMq.matches) {
      this.smoothX = 0;
      this.smoothY = 0;
    } else {
      this.smoothX += (this.pointerX - this.smoothX) * 0.06;
      this.smoothY += (this.pointerY - this.smoothY) * 0.06;
    }

    const cx = this.width * 0.5;
    const cy = this.height * 0.5;
    const baseScale = Math.min(this.width, this.height) * (this.kind === 'terrain' ? 0.34 : 0.33);
    const camZ = 4.1;

    const speed = this.hovering ? 1.35 : 1;
    const rotY = t * 0.22 * speed + this.smoothX * 0.55;
    const rotX =
      (this.kind === 'terrain' ? 0.58 : this.kind === 'rings' ? 0.42 : 0.28) +
      Math.sin(t * 0.19) * 0.12 +
      this.smoothY * 0.42;

    const cosY = Math.cos(rotY);
    const sinY = Math.sin(rotY);
    const cosX = Math.cos(rotX);
    const sinX = Math.sin(rotX);

    const pulseBoost = this.hovering ? 1.15 : 1;

    for (let i = 0; i < this.points.length; i += 1) {
      const p = this.points[i];
      let lx = p.x;
      let ly = p.y;
      let lz = p.z;

      if (this.kind === 'terrain') {
        const dCursor = Math.hypot(lx - this.smoothX * 1.1, lz - this.smoothY * 0.9);
        const mound = Math.exp(-dCursor * dCursor * 2.2) * (this.hovering ? 0.48 : 0.12);
        ly =
          Math.sin(lx * 2.2 + t * 0.95) * 0.16 +
          Math.cos(lz * 2.4 - t * 0.72) * 0.14 -
          mound;
      } else if (this.kind === 'torus') {
        const breathe = 1 + Math.sin(t * 0.7 + p.phase) * 0.045;
        lx *= breathe;
        ly *= breathe;
        lz *= breathe;
      } else if (this.kind === 'rings') {
        const wave = Math.sin(t * 1.2 + p.phase) * 0.05;
        lx *= 1 + wave;
        lz *= 1 + wave;
      } else if (this.kind === 'sphere') {
        const ripple = 1 + Math.sin(t * 1.05 + p.phase) * 0.035;
        lx *= ripple;
        ly *= ripple;
        lz *= ripple;
      }

      // Rotate Y then X
      const rx = lx * cosY - lz * sinY;
      const rz1 = lx * sinY + lz * cosY;
      const ry = ly * cosX - rz1 * sinX;
      const rz = ly * sinX + rz1 * cosX;

      const persp = camZ / Math.max(0.8, camZ + rz);
      const sx = cx + rx * baseScale * persp;
      const sy = cy + ry * baseScale * persp;

      // Normalized depth 0 (far) → 1 (near)
      const depth = Math.max(0, Math.min(1, 1 - (rz + 1.6) / 3.2));
      const alpha = (0.12 + depth * 0.78) * Math.min(1, pulseBoost * 0.95);
      const radius = (0.65 + depth * 1.55) * p.weight * (this.isHero ? 1.08 : 0.92);

      // Subtle mineral palette: cool bone far, crisp alabaster near, whisper of pale sage-silver on peaks
      if (depth > 0.82 && p.weight > 1.0) {
        ctx.fillStyle = `rgba(214, 228, 220, ${alpha.toFixed(3)})`;
      } else {
        ctx.fillStyle = `rgba(241, 239, 232, ${alpha.toFixed(3)})`;
      }

      ctx.beginPath();
      ctx.arc(sx, sy, radius, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
