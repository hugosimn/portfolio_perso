import type { VisualMode } from '../data/profile';

interface Ripple {
  x: number;
  y: number;
  age: number;
}

interface Telemetry {
  x: number;
  y: number;
  fps: number;
  engine: 'CANVAS-2D' | 'WEBGL-GLSL' | 'CANVAS-FALLBACK';
}

const VERT_SRC = `
attribute vec2 a_pos;
void main() {
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

// Lightweight domain-warped FBM liquid shader with mouse lensing & click shockwave.
const FRAG_SRC = `
precision mediump float;
uniform vec2 u_res;
uniform float u_time;
uniform vec2 u_mouse;
uniform vec2 u_click;
uniform float u_click_age;
uniform float u_overdrive;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.80, 0.60, -0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = rot * p * 2.02;
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * u_res) / min(u_res.x, u_res.y);
  vec2 mouse = (u_mouse - 0.5 * u_res) / min(u_res.x, u_res.y);
  vec2 click = (u_click - 0.5 * u_res) / min(u_res.x, u_res.y);

  // Subtle gravitational lens distortion around cursor
  vec2 md = uv - mouse;
  float mdist = length(md);
  float lens = exp(-mdist * 3.4) * 0.16;
  uv -= md * lens;

  // Expanding click shockwave ring
  float cdist = length(uv - click);
  float waveRadius = u_click_age * 1.15;
  float wave = exp(-pow((cdist - waveRadius) * 14.0, 2.0)) * max(0.0, 1.0 - u_click_age * 0.72);
  uv += normalize(uv - click + 0.0001) * wave * 0.06;

  float t = u_time * (0.14 + u_overdrive * 0.16);
  vec2 q = vec2(fbm(uv * 1.8 + vec2(0.0, t)), fbm(uv * 1.8 + vec2(4.2, -t * 0.8)));
  vec2 r = vec2(fbm(uv * 2.2 + 1.8 * q + vec2(1.7, 9.2 + t * 0.6)), fbm(uv * 2.2 + 1.8 * q + vec2(8.3, 2.8 - t * 0.5)));
  float f = fbm(uv * 2.0 + 1.6 * r);

  // Topographic iso-lines
  float contour = abs(fract(f * 7.0) - 0.5);
  float line = smoothstep(0.055, 0.012, contour);

  vec3 base = vec3(0.012, 0.016, 0.032);
  vec3 cyan = vec3(0.09, 0.72, 0.88);
  vec3 violet = vec3(0.55, 0.30, 0.92);
  vec3 hot = vec3(0.95, 0.24, 0.38);

  vec3 accentA = mix(cyan, hot, u_overdrive);
  vec3 accentB = mix(violet, vec3(0.98, 0.78, 0.16), u_overdrive);

  vec3 col = base;
  col += mix(accentA, accentB, smoothstep(0.22, 0.85, f)) * (f * f * 0.34);
  col += accentA * line * 0.16;
  col += accentA * exp(-mdist * 2.8) * 0.22;
  col += mix(accentA, vec3(1.0), 0.35) * wave * 0.55;

  // Gentle vignette to keep foreground copy razor-readable
  float vig = smoothstep(1.35, 0.28, length((gl_FragCoord.xy / u_res) - 0.5) * 1.5);
  col *= mix(0.45, 1.0, vig);

  gl_FragColor = vec4(col, 1.0);
}
`;

export class DualBackgroundEngine {
  private canvas: HTMLCanvasElement;
  private mode: VisualMode;
  private onTelemetry: (t: Telemetry) => void;

  private rafId = 0;
  private lastTime = 0;
  private fpsFrames = 0;
  private fpsTime = 0;
  private currentFps = 60;
  private reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  private overdrive = false;

  private mouse = { x: window.innerWidth * 0.5, y: window.innerHeight * 0.4 };
  private click = { x: window.innerWidth * 0.5, y: window.innerHeight * 0.4, age: 99 };
  private ripples: Ripple[] = [];

  // Canvas 2D state
  private ctx2d: CanvasRenderingContext2D | null = null;
  private dots: { bx: number; by: number; x: number; y: number; vx: number; vy: number }[] = [];

  // WebGL state
  private gl: WebGLRenderingContext | null = null;
  private glUniforms: Record<string, WebGLUniformLocation | null> = {};
  private glProgram: WebGLProgram | null = null;
  private activeEngine: Telemetry['engine'] = 'CANVAS-2D';

  constructor(canvas: HTMLCanvasElement, initialMode: VisualMode, onTelemetry: (t: Telemetry) => void) {
    this.canvas = canvas;
    this.mode = initialMode;
    this.onTelemetry = onTelemetry;

    window.addEventListener('resize', this.handleResize, { passive: true });
    window.addEventListener('pointermove', this.handlePointerMove, { passive: true });
    window.addEventListener('pointerdown', this.handlePointerDown, { passive: true });
    document.addEventListener('visibilitychange', this.handleVisibility);

    this.initEngine();
    this.start();
  }

  setMode(mode: VisualMode): void {
    if (this.mode === mode) return;
    this.mode = mode;
    this.replaceCanvas();
    this.initEngine();
    this.triggerPulse(window.innerWidth * 0.5, window.innerHeight * 0.45);
    if (this.reducedMotion) this.renderSingleFrame(0);
  }

  setOverdrive(active: boolean): void {
    this.overdrive = active;
    if (active) this.triggerPulse(window.innerWidth * 0.5, window.innerHeight * 0.5);
    if (this.reducedMotion) this.renderSingleFrame(0);
  }

  triggerPulse(x: number, y: number): void {
    this.click.x = x;
    this.click.y = y;
    this.click.age = 0;
    this.ripples.push({ x, y, age: 0 });
    if (this.ripples.length > 5) this.ripples.shift();
  }

  destroy(): void {
    window.cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerdown', this.handlePointerDown);
    document.removeEventListener('visibilitychange', this.handleVisibility);
    this.gl?.getExtension('WEBGL_lose_context')?.loseContext();
    this.gl = null;
    this.glProgram = null;
    this.ctx2d = null;
  }

  // A canvas element locks to one context type (2d or webgl), so swap cleanly on mode toggle.
  private replaceCanvas(): void {
    if (this.gl) {
      this.gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
    const fresh = this.canvas.cloneNode(false) as HTMLCanvasElement;
    this.canvas.replaceWith(fresh);
    this.canvas = fresh;
    this.ctx2d = null;
    this.gl = null;
    this.glProgram = null;
  }

  private initEngine(): void {
    if (this.mode === 'webgl' && this.initWebGL()) {
      this.activeEngine = 'WEBGL-GLSL';
    } else {
      this.activeEngine = this.mode === 'webgl' ? 'CANVAS-FALLBACK' : 'CANVAS-2D';
      this.ctx2d = this.canvas.getContext('2d');
      this.handleResize();
    }
    this.emitTelemetry();
  }

  private initWebGL(): boolean {
    const gl = this.canvas.getContext('webgl', { antialias: false, powerPreference: 'high-performance' });
    if (!gl) return false;

    const vert = this.compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const frag = this.compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vert || !frag) {
      if (vert) gl.deleteShader(vert);
      if (frag) gl.deleteShader(frag);
      return false;
    }

    const prog = gl.createProgram();
    if (!prog) {
      gl.deleteShader(vert);
      gl.deleteShader(frag);
      return false;
    }
    gl.attachShader(prog, vert);
    gl.attachShader(prog, frag);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      gl.deleteShader(vert);
      gl.deleteShader(frag);
      return false;
    }

    gl.useProgram(prog);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW,
    );

    const posLoc = gl.getAttribLocation(prog, 'a_pos');
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    this.gl = gl;
    this.glProgram = prog;
    this.glUniforms = {
      u_res: gl.getUniformLocation(prog, 'u_res'),
      u_time: gl.getUniformLocation(prog, 'u_time'),
      u_mouse: gl.getUniformLocation(prog, 'u_mouse'),
      u_click: gl.getUniformLocation(prog, 'u_click'),
      u_click_age: gl.getUniformLocation(prog, 'u_click_age'),
      u_overdrive: gl.getUniformLocation(prog, 'u_overdrive'),
    };
    this.handleResize();
    return true;
  }

  private compileShader(gl: WebGLRenderingContext, type: number, src: string): WebGLShader | null {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, src);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  private buildDots(): void {
    const w = window.innerWidth;
    const h = window.innerHeight;
    const spacing = w < 640 ? 48 : 54;
    this.dots = [];
    for (let y = spacing * 0.5; y < h; y += spacing) {
      for (let x = spacing * 0.5; x < w; x += spacing) {
        this.dots.push({ bx: x, by: y, x, y, vx: 0, vy: 0 });
      }
    }
  }

  private handleResize = (): void => {
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (this.gl) {
      // Cap shader DPR at 1.25 for silky 60/120fps on retina displays.
      const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      this.canvas.width = Math.max(1, Math.floor(w * dpr));
      this.canvas.height = Math.max(1, Math.floor(h * dpr));
      this.gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    } else if (this.ctx2d) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.canvas.width = Math.max(1, Math.floor(w * dpr));
      this.canvas.height = Math.max(1, Math.floor(h * dpr));
      this.ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.buildDots();
    }
    if (this.reducedMotion) this.renderSingleFrame(0);
  };

  private handlePointerMove = (e: PointerEvent): void => {
    this.mouse.x = e.clientX;
    this.mouse.y = e.clientY;
  };

  private handlePointerDown = (e: PointerEvent): void => {
    this.triggerPulse(e.clientX, e.clientY);
  };

  private handleVisibility = (): void => {
    if (document.hidden) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    } else if (!this.reducedMotion && this.rafId === 0) {
      this.lastTime = performance.now();
      this.start();
    }
  };

  private start(): void {
    this.lastTime = performance.now();
    this.fpsTime = this.lastTime;
    if (this.reducedMotion) {
      this.renderSingleFrame(0);
      return;
    }
    const loop = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
      this.lastTime = now;
      this.click.age += dt;

      this.fpsFrames += 1;
      if (now - this.fpsTime >= 500) {
        this.currentFps = Math.round((this.fpsFrames * 1000) / (now - this.fpsTime));
        this.fpsFrames = 0;
        this.fpsTime = now;
        this.emitTelemetry();
      }

      this.renderSingleFrame(now / 1000, dt);
      this.rafId = window.requestAnimationFrame(loop);
    };
    this.rafId = window.requestAnimationFrame(loop);
  }

  private renderSingleFrame(timeSec: number, dt = 0.016): void {
    if (this.gl && this.glProgram) {
      this.renderWebGL(timeSec);
    } else if (this.ctx2d) {
      this.renderCanvas2D(timeSec, dt);
    }
  }

  private renderWebGL(timeSec: number): void {
    const gl = this.gl!;
    const dprX = this.canvas.width / Math.max(1, window.innerWidth);
    const dprY = this.canvas.height / Math.max(1, window.innerHeight);

    gl.uniform2f(this.glUniforms.u_res, this.canvas.width, this.canvas.height);
    gl.uniform1f(this.glUniforms.u_time, timeSec);
    gl.uniform2f(
      this.glUniforms.u_mouse,
      this.mouse.x * dprX,
      this.canvas.height - this.mouse.y * dprY,
    );
    gl.uniform2f(
      this.glUniforms.u_click,
      this.click.x * dprX,
      this.canvas.height - this.click.y * dprY,
    );
    gl.uniform1f(this.glUniforms.u_click_age, Math.min(this.click.age, 10));
    gl.uniform1f(this.glUniforms.u_overdrive, this.overdrive ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  private renderCanvas2D(timeSec: number, dt: number): void {
    const ctx = this.ctx2d!;
    const w = window.innerWidth;
    const h = window.innerHeight;
    ctx.clearRect(0, 0, w, h);

    if (this.mode === 'webgl') {
      // Graceful fallback gradient if WebGL is unavailable.
      const g = ctx.createRadialGradient(
        this.mouse.x,
        this.mouse.y,
        20,
        this.mouse.x,
        this.mouse.y,
        Math.max(w, h) * 0.6,
      );
      g.addColorStop(0, this.overdrive ? 'rgba(244,63,94,0.28)' : 'rgba(34,211,238,0.24)');
      g.addColorStop(0.5, 'rgba(167,139,250,0.08)');
      g.addColorStop(1, 'rgba(3,4,7,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    }

    const accentRgb = this.overdrive
      ? '251, 113, 133'
      : this.mode === 'lab'
        ? '74, 222, 128'
        : '103, 232, 249';

    // Cursor spotlight glow
    const spot = ctx.createRadialGradient(this.mouse.x, this.mouse.y, 0, this.mouse.x, this.mouse.y, 260);
    spot.addColorStop(0, `rgba(${accentRgb}, 0.11)`);
    spot.addColorStop(1, `rgba(${accentRgb}, 0)`);
    ctx.fillStyle = spot;
    ctx.fillRect(0, 0, w, h);

    // Update click ripples
    for (let i = this.ripples.length - 1; i >= 0; i -= 1) {
      this.ripples[i].age += dt;
      if (this.ripples[i].age > 1.4) this.ripples.splice(i, 1);
    }

    // Spring-displaced dot/vector field
    const influenceRadius = 175;
    for (const d of this.dots) {
      // Ambient tiny drift
      const driftX = Math.sin(timeSec * 0.6 + d.by * 0.015) * 1.4;
      const driftY = Math.cos(timeSec * 0.5 + d.bx * 0.015) * 1.4;

      // Cursor repulsion / swirl
      const dx = d.x - this.mouse.x;
      const dy = d.y - this.mouse.y;
      const dist = Math.hypot(dx, dy);
      if (dist < influenceRadius && dist > 0.1) {
        const force = (1 - dist / influenceRadius) * 28;
        d.vx += (dx / dist) * force * dt * 9;
        d.vy += (dy / dist) * force * dt * 9;
      }

      // Click shockwave impulse
      for (const r of this.ripples) {
        const rx = d.x - r.x;
        const ry = d.y - r.y;
        const rdist = Math.hypot(rx, ry);
        const radius = r.age * 520;
        const band = Math.abs(rdist - radius);
        if (band < 48 && rdist > 0.1) {
          const push = (1 - band / 48) * (1 - r.age / 1.4) * 24;
          d.vx += (rx / rdist) * push * dt * 12;
          d.vy += (ry / rdist) * push * dt * 12;
        }
      }

      // Spring back to lattice home
      d.vx += (d.bx + driftX - d.x) * 18 * dt;
      d.vy += (d.by + driftY - d.y) * 18 * dt;
      d.vx *= 0.84;
      d.vy *= 0.84;
      d.x += d.vx;
      d.y += d.vy;

      const disp = Math.hypot(d.x - d.bx, d.y - d.by);
      if (disp > 2.2) {
        const alpha = Math.min(0.68, disp / 26);
        ctx.strokeStyle = `rgba(${accentRgb}, ${alpha * 0.7})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(d.bx, d.by);
        ctx.lineTo(d.x, d.y);
        ctx.stroke();

        ctx.fillStyle = `rgba(${accentRgb}, ${Math.min(0.95, 0.35 + alpha)})`;
        ctx.beginPath();
        ctx.arc(d.x, d.y, Math.min(2.6, 1.15 + disp * 0.06), 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
        ctx.fillRect(d.x - 0.75, d.y - 0.75, 1.5, 1.5);
      }
    }

    // Crisp ripple rings
    for (const r of this.ripples) {
      const alpha = Math.max(0, 1 - r.age / 1.4) * 0.45;
      ctx.strokeStyle = `rgba(${accentRgb}, ${alpha})`;
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.age * 520, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  private emitTelemetry(): void {
    this.onTelemetry({
      x: Math.round(this.mouse.x),
      y: Math.round(this.mouse.y),
      fps: this.currentFps,
      engine: this.activeEngine,
    });
  }
}
