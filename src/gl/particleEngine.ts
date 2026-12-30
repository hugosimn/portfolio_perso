import type { ManifoldId } from '../data/content';
import { buildManifold, buildParticleSeeds, MANIFOLD_IDS } from './geometries';
import { FRAGMENT_SHADER, VERTEX_SHADER } from './shaders';

export interface EngineStats {
  count: number;
  renderer: 'WEBGL2' | 'WEBGL1' | 'CANVAS2D';
  fps: number;
  manifold: ManifoldId;
}

interface FrameTarget {
  offsetX: number;
  offsetY: number;
  scale: number;
}

export class ParticleMonolithEngine {
  private canvas: HTMLCanvasElement;
  private gl: WebGLRenderingContext | null = null;
  private ctx2d: CanvasRenderingContext2D | null = null;
  private renderer: EngineStats['renderer'] = 'CANVAS2D';
  private count: number;
  private onStats?: (stats: EngineStats) => void;

  private manifolds = new Map<ManifoldId, Float32Array>();
  private seeds: Float32Array;
  private currentPosA: Float32Array;
  private currentPosB: Float32Array;
  private currentId: ManifoldId = 'knot';

  // GL resources
  private program: WebGLProgram | null = null;
  private bufA: WebGLBuffer | null = null;
  private bufB: WebGLBuffer | null = null;
  private bufSeed: WebGLBuffer | null = null;
  private uniforms: Record<string, WebGLUniformLocation | null> = {};

  // Simulation state
  private morph = 1;
  private targetFrame: FrameTarget = { offsetX: 0.34, offsetY: 0, scale: 0.86 };
  private smoothFrame: FrameTarget = { offsetX: 0.34, offsetY: 0, scale: 0.86 };

  private mouseNdc = { x: 0, y: 0 };
  private smoothMouse = { x: 0, y: 0 };
  private mouseActive = 0;
  private targetMouseActive = 0;

  private rot = { x: 0.25, y: 0.22 };
  private dragVel = { x: 0, y: 0 };
  private pulsePos = { x: 0, y: 0 };
  private pulseAge = 99;
  private scrollVel = 0;
  private scatter = 0;
  private targetScatter = 0;

  private rafId = 0;
  private startT = performance.now();
  private lastT = performance.now();
  private fpsFrames = 0;
  private fpsLast = performance.now();
  private fps = 60;
  private width = 1;
  private height = 1;
  private dpr = 1;
  private reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)');

  constructor(canvas: HTMLCanvasElement, onStats?: (stats: EngineStats) => void) {
    this.canvas = canvas;
    this.onStats = onStats;
    this.count = window.innerWidth < 768 ? 7500 : 18000;

    for (const id of MANIFOLD_IDS) {
      this.manifolds.set(id, buildManifold(id, this.count));
    }
    this.seeds = buildParticleSeeds(this.count);
    const initial = this.manifolds.get('knot')!;
    this.currentPosA = new Float32Array(initial);
    this.currentPosB = new Float32Array(initial);

    this.initContext();
    this.resize();

    window.addEventListener('resize', this.resize, { passive: true });
    window.addEventListener('pointermove', this.onPointerMove, { passive: true });
    document.addEventListener('mouseleave', this.onMouseLeave);
    document.addEventListener('visibilitychange', this.onVisibility);
    this.reducedMq.addEventListener('change', this.onMotionChange);

    this.emitStats();
    this.renderOnce(0);
    this.syncLoop();
  }

  morphTo(nextId: ManifoldId): void {
    if (nextId === this.currentId) return;
    const next = this.manifolds.get(nextId);
    if (!next) return;

    // Bake current interpolated positions into posA so mid-flight retargeting never snaps!
    const m = Math.max(0, Math.min(1, this.morph));
    if (m >= 0.995) {
      this.currentPosA.set(this.currentPosB);
    } else {
      for (let i = 0; i < this.count; i += 1) {
        const delay = this.seeds[i * 3] * 0.34;
        const localM = Math.max(0, Math.min(1, (m - delay) / 0.66));
        const ease = localM * localM * (3 - 2 * localM);
        const o = i * 3;
        this.currentPosA[o] = this.currentPosA[o] + (this.currentPosB[o] - this.currentPosA[o]) * ease;
        this.currentPosA[o + 1] =
          this.currentPosA[o + 1] + (this.currentPosB[o + 1] - this.currentPosA[o + 1]) * ease;
        this.currentPosA[o + 2] =
          this.currentPosA[o + 2] + (this.currentPosB[o + 2] - this.currentPosA[o + 2]) * ease;
      }
    }

    this.currentPosB.set(next);
    this.currentId = nextId;
    this.morph = this.reducedMq.matches ? 1 : 0;

    if (this.gl && this.bufA && this.bufB) {
      this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.bufA);
      this.gl.bufferSubData(this.gl.ARRAY_BUFFER, 0, this.currentPosA);
      this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.bufB);
      this.gl.bufferSubData(this.gl.ARRAY_BUFFER, 0, this.currentPosB);
    }

    this.emitStats();
    if (this.reducedMq.matches) this.renderOnce(0);
  }

  setFrame(offsetX: number, offsetY: number, scale: number): void {
    this.targetFrame = { offsetX, offsetY, scale };
    if (this.reducedMq.matches) {
      this.smoothFrame = { ...this.targetFrame };
      this.renderOnce(0);
    }
  }

  addOrbitDelta(dx: number, dy: number): void {
    if (this.reducedMq.matches) return;
    this.dragVel.x += dx * 0.0085;
    this.dragVel.y += dy * 0.0065;
  }

  triggerPulse(clientX: number, clientY: number): void {
    if (this.reducedMq.matches) return;
    this.pulsePos.x = (clientX / Math.max(1, window.innerWidth)) * 2 - 1;
    this.pulsePos.y = -((clientY / Math.max(1, window.innerHeight)) * 2 - 1);
    this.pulseAge = 0;
  }

  feedScrollVelocity(vel: number): void {
    if (this.reducedMq.matches) return;
    this.scrollVel = Math.max(-3.5, Math.min(3.5, this.scrollVel + vel * 0.015));
  }

  setScatter(active: boolean): void {
    if (this.reducedMq.matches) return;
    this.targetScatter = active ? 1 : 0;
  }

  destroy(): void {
    this.stop();
    window.removeEventListener('resize', this.resize);
    window.removeEventListener('pointermove', this.onPointerMove);
    document.removeEventListener('mouseleave', this.onMouseLeave);
    document.removeEventListener('visibilitychange', this.onVisibility);
    this.reducedMq.removeEventListener('change', this.onMotionChange);
    if (this.gl) {
      if (this.bufA) this.gl.deleteBuffer(this.bufA);
      if (this.bufB) this.gl.deleteBuffer(this.bufB);
      if (this.bufSeed) this.gl.deleteBuffer(this.bufSeed);
      if (this.program) this.gl.deleteProgram(this.program);
      this.gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
    this.gl = null;
    this.ctx2d = null;
  }

  private initContext(): void {
    const opts: WebGLContextAttributes = {
      alpha: true,
      antialias: false,
      depth: false,
      powerPreference: 'high-performance',
    };
    const gl2 = this.canvas.getContext('webgl2', opts);
    const gl = gl2 ?? this.canvas.getContext('webgl', opts);
    if (gl && this.setupWebGL(gl)) {
      this.gl = gl;
      this.renderer = gl2 ? 'WEBGL2' : 'WEBGL1';
      return;
    }
    this.ctx2d = this.canvas.getContext('2d');
    this.renderer = 'CANVAS2D';
  }

  private setupWebGL(gl: WebGLRenderingContext): boolean {
    const vs = this.compile(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
    const fs = this.compile(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      return false;
    }

    const prog = gl.createProgram();
    if (!prog) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      return false;
    }
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      return false;
    }

    gl.useProgram(prog);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

    const bindAttr = (name: string, data: Float32Array, usage: number): WebGLBuffer | null => {
      const loc = gl.getAttribLocation(prog, name);
      if (loc < 0) return null;
      const buf = gl.createBuffer();
      if (!buf) return null;
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, data, usage);
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0);
      return buf;
    };

    this.bufA = bindAttr('a_posA', this.currentPosA, gl.DYNAMIC_DRAW);
    this.bufB = bindAttr('a_posB', this.currentPosB, gl.DYNAMIC_DRAW);
    this.bufSeed = bindAttr('a_seed', this.seeds, gl.STATIC_DRAW);
    if (!this.bufA || !this.bufB || !this.bufSeed) {
      if (this.bufA) gl.deleteBuffer(this.bufA);
      if (this.bufB) gl.deleteBuffer(this.bufB);
      if (this.bufSeed) gl.deleteBuffer(this.bufSeed);
      this.bufA = null;
      this.bufB = null;
      this.bufSeed = null;
      gl.deleteProgram(prog);
      return false;
    }

    const names = [
      'u_time',
      'u_morph',
      'u_dpr',
      'u_res',
      'u_rot',
      'u_offset',
      'u_scale',
      'u_mouse',
      'u_mouse_active',
      'u_pulse_pos',
      'u_pulse_age',
      'u_scroll_vel',
      'u_scatter',
      'u_reduced',
    ];
    for (const n of names) {
      this.uniforms[n] = gl.getUniformLocation(prog, n);
    }
    this.program = prog;
    return true;
  }

  private compile(gl: WebGLRenderingContext, type: number, src: string): WebGLShader | null {
    const sh = gl.createShader(type);
    if (!sh) return null;
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      gl.deleteShader(sh);
      return null;
    }
    return sh;
  }

  private resize = (): void => {
    this.width = Math.max(1, window.innerWidth);
    this.height = Math.max(1, window.innerHeight);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.floor(this.width * this.dpr);
    this.canvas.height = Math.floor(this.height * this.dpr);
    if (this.gl) {
      this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    } else if (this.ctx2d) {
      this.ctx2d.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    }
    this.renderOnce(this.reducedMq.matches ? 0 : (performance.now() - this.startT) / 1000);
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (e.pointerType !== 'mouse') {
      this.targetMouseActive = 0;
      return;
    }
    this.mouseNdc.x = (e.clientX / Math.max(1, this.width)) * 2 - 1;
    this.mouseNdc.y = -((e.clientY / Math.max(1, this.height)) * 2 - 1);
    this.targetMouseActive = 1;
  };

  private onMouseLeave = (): void => {
    this.targetMouseActive = 0;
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
    const shouldRun = !document.hidden && !this.reducedMq.matches;
    if (!shouldRun) {
      this.stop();
      this.morph = 1;
      this.scatter = 0;
      this.targetScatter = 0;
      this.smoothFrame = { ...this.targetFrame };
      this.renderOnce(0);
      return;
    }
    if (this.rafId === 0) {
      this.lastT = performance.now();
      this.fpsLast = this.lastT;
      this.rafId = window.requestAnimationFrame(this.loop);
    }
  }

  private loop = (now: number): void => {
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastT) / 1000));
    this.lastT = now;

    // Smooth state integration
    const damp = 1 - Math.exp(-5.2 * dt);
    this.morph = Math.min(1, this.morph + dt * 0.92);
    this.smoothFrame.offsetX += (this.targetFrame.offsetX - this.smoothFrame.offsetX) * damp;
    this.smoothFrame.offsetY += (this.targetFrame.offsetY - this.smoothFrame.offsetY) * damp;
    this.smoothFrame.scale += (this.targetFrame.scale - this.smoothFrame.scale) * damp;

    this.smoothMouse.x += (this.mouseNdc.x - this.smoothMouse.x) * (1 - Math.exp(-10 * dt));
    this.smoothMouse.y += (this.mouseNdc.y - this.smoothMouse.y) * (1 - Math.exp(-10 * dt));
    this.mouseActive += (this.targetMouseActive - this.mouseActive) * damp;

    this.rot.x += dt * 0.14 + this.dragVel.x;
    this.rot.y = Math.max(-0.95, Math.min(0.95, this.rot.y + this.dragVel.y));
    const angularDamp = Math.exp(-4.5 * dt);
    this.dragVel.x *= angularDamp;
    this.dragVel.y *= angularDamp;

    this.pulseAge += dt;
    this.scrollVel *= Math.exp(-6.5 * dt);
    this.scatter += (this.targetScatter - this.scatter) * (1 - Math.exp(-7 * dt));

    this.fpsFrames += 1;
    if (now - this.fpsLast >= 600) {
      this.fps = Math.round((this.fpsFrames * 1000) / (now - this.fpsLast));
      this.fpsFrames = 0;
      this.fpsLast = now;
      this.emitStats();
    }

    this.renderOnce((now - this.startT) / 1000);
    this.rafId = window.requestAnimationFrame(this.loop);
  };

  private renderOnce(timeSec: number): void {
    const reduced = this.reducedMq.matches;
    const parallaxX = reduced ? 0 : this.smoothMouse.x * 0.28 * this.mouseActive;
    const parallaxY = reduced ? 0 : -this.smoothMouse.y * 0.22 * this.mouseActive;
    const tiltBase =
      this.currentId === 'project-alerting'
        ? 0.48
        : this.currentId === 'skill-sql'
          ? 0.36
          : this.currentId === 'horizon'
            ? 0.32
            : this.currentId === 'project-mailgo'
              ? 0.14
              : this.currentId === 'project-moon'
                ? 0.12
                : 0.18;
    const rotX = this.rot.x + parallaxX;
    const rotY = tiltBase + (reduced ? 0 : this.rot.y * 0.55 + parallaxY);

    if (this.gl && this.program) {
      const gl = this.gl;
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform1f(this.uniforms.u_time, timeSec);
      gl.uniform1f(this.uniforms.u_morph, this.morph);
      gl.uniform1f(this.uniforms.u_dpr, this.dpr);
      gl.uniform2f(this.uniforms.u_res, this.canvas.width, this.canvas.height);
      gl.uniform2f(this.uniforms.u_rot, rotX, rotY);
      gl.uniform2f(this.uniforms.u_offset, this.smoothFrame.offsetX, this.smoothFrame.offsetY);
      gl.uniform1f(this.uniforms.u_scale, this.smoothFrame.scale);
      gl.uniform2f(this.uniforms.u_mouse, this.smoothMouse.x, this.smoothMouse.y);
      gl.uniform1f(this.uniforms.u_mouse_active, this.mouseActive);
      gl.uniform2f(this.uniforms.u_pulse_pos, this.pulsePos.x, this.pulsePos.y);
      gl.uniform1f(this.uniforms.u_pulse_age, Math.min(this.pulseAge, 5));
      gl.uniform1f(this.uniforms.u_scroll_vel, this.scrollVel);
      gl.uniform1f(this.uniforms.u_scatter, this.scatter);
      gl.uniform1f(this.uniforms.u_reduced, reduced ? 1 : 0);
      gl.drawArrays(gl.POINTS, 0, this.count);
      return;
    }

    // Lightweight Canvas 2D fallback (renders clean subsampled point cloud if WebGL unavailable)
    if (this.ctx2d) {
      const ctx = this.ctx2d;
      ctx.clearRect(0, 0, this.width, this.height);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cx = this.width * (0.5 + this.smoothFrame.offsetX * 0.5);
      const cy = this.height * (0.5 - this.smoothFrame.offsetY * 0.5);
      const unit = Math.min(this.width, this.height) * 0.42 * this.smoothFrame.scale;
      const step = Math.max(1, Math.floor(this.count / 900));

      for (let i = 0; i < this.count; i += step) {
        const o = i * 3;
        const px = this.currentPosA[o] + (this.currentPosB[o] - this.currentPosA[o]) * this.morph;
        const py =
          this.currentPosA[o + 1] + (this.currentPosB[o + 1] - this.currentPosA[o + 1]) * this.morph;
        const pz =
          this.currentPosA[o + 2] + (this.currentPosB[o + 2] - this.currentPosA[o + 2]) * this.morph;

        const rx = px * cosX - pz * sinX;
        const rz1 = px * sinX + pz * cosX;
        const ry = py * cosY - rz1 * sinY;
        const rz = py * sinY + rz1 * cosY;

        const persp = 2.45 / Math.max(1.1, 4.6 - rz);
        const sx = cx + rx * persp * unit;
        const sy = cy - ry * persp * unit;
        const depth = Math.max(0, Math.min(1, (rz + 1.8) / 3.6));
        ctx.fillStyle = `rgba(241, 239, 232, ${(0.14 + depth * 0.65).toFixed(2)})`;
        ctx.fillRect(sx, sy, 1.4 + depth * 1.4, 1.4 + depth * 1.4);
      }
    }
  }

  private emitStats(): void {
    this.onStats?.({
      count: this.count,
      renderer: this.renderer,
      fps: this.fps,
      manifold: this.currentId,
    });
  }
}
