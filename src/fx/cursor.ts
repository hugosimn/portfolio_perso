// Precision crosshair cursor + Optical Loupe inspector (desktop fine pointer only).

export class PrecisionCursor {
  private dot: HTMLDivElement | null = null;
  private ring: HTMLDivElement | null = null;
  private label: HTMLSpanElement | null = null;
  private loupe: HTMLDivElement | null = null;
  private loupeMeta: HTMLDivElement | null = null;
  private tx = 0;
  private ty = 0;
  private rx = 0;
  private ry = 0;
  private rafId = 0;
  private loupeActive = false;
  private active = false;

  constructor() {
    const isFine = window.matchMedia('(pointer: fine)').matches;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!isFine || reduced) return;

    this.active = true;
    this.dot = document.createElement('div');
    this.dot.className = 'cursor-dot';
    this.dot.setAttribute('aria-hidden', 'true');

    this.ring = document.createElement('div');
    this.ring.className = 'cursor-ring';
    this.ring.setAttribute('aria-hidden', 'true');

    this.label = document.createElement('span');
    this.label.className = 'cursor-label';
    this.ring.appendChild(this.label);

    this.loupe = document.createElement('div');
    this.loupe.className = 'optical-loupe';
    this.loupe.setAttribute('aria-hidden', 'true');
    this.loupe.hidden = true;
    this.loupeMeta = document.createElement('div');
    this.loupeMeta.className = 'optical-loupe-meta';
    this.loupe.appendChild(this.loupeMeta);

    document.body.append(this.dot, this.ring, this.loupe);
    document.documentElement.classList.add('has-custom-cursor');

    this.tx = window.innerWidth * 0.5;
    this.ty = window.innerHeight * 0.5;
    this.rx = this.tx;
    this.ry = this.ty;

    window.addEventListener('pointermove', this.onMove, { passive: true });
    window.addEventListener('pointerdown', this.onDown, { passive: true });
    window.addEventListener('pointerup', this.onUp, { passive: true });
    window.addEventListener('resize', this.onResize, { passive: true });
    document.addEventListener('mouseleave', this.onLeave);
    this.rafId = window.requestAnimationFrame(this.loop);
  }

  setLoupe(active: boolean): boolean {
    if (!this.active || !this.loupe) return false;
    this.loupeActive = active;
    this.loupe.hidden = !active;
    document.documentElement.setAttribute('data-loupe', String(active));
    return active;
  }

  isLoupe(): boolean {
    return this.loupeActive;
  }

  destroy(): void {
    if (!this.active) return;
    window.cancelAnimationFrame(this.rafId);
    window.removeEventListener('pointermove', this.onMove);
    window.removeEventListener('pointerdown', this.onDown);
    window.removeEventListener('pointerup', this.onUp);
    window.removeEventListener('resize', this.onResize);
    document.removeEventListener('mouseleave', this.onLeave);
    this.dot?.remove();
    this.ring?.remove();
    this.loupe?.remove();
    document.documentElement.classList.remove('has-custom-cursor');
    document.documentElement.removeAttribute('data-loupe');
  }

  private clearHover(): void {
    this.ring?.classList.remove('is-hover', 'has-label');
    if (this.label) this.label.textContent = '';
  }

  private onMove = (e: PointerEvent): void => {
    if (!this.dot || !this.ring || !this.label) return;
    if (e.pointerType !== 'mouse') {
      this.dot.style.opacity = '0';
      this.ring.style.opacity = '0';
      this.clearHover();
      return;
    }
    this.dot.style.opacity = '1';
    this.ring.style.opacity = '1';
    this.tx = e.clientX;
    this.ty = e.clientY;
    this.dot.style.transform = `translate3d(${this.tx}px, ${this.ty}px, 0)`;

    const rawTarget = e.target as HTMLElement | null;
    const interactive = rawTarget?.closest<HTMLElement>('[data-cursor], a, button, input');
    if (interactive && !this.loupeActive) {
      this.ring.classList.add('is-hover');
      const txt = interactive.dataset.cursor ?? '';
      this.label.textContent = txt;
      this.ring.classList.toggle('has-label', txt.length > 0);
    } else {
      this.clearHover();
    }

    if (this.loupeActive && this.loupe && this.loupeMeta && rawTarget) {
      this.loupe.style.transform = `translate3d(${this.tx}px, ${this.ty}px, 0)`;
      const rect = rawTarget.getBoundingClientRect();
      const cs = window.getComputedStyle(rawTarget);
      const tag = rawTarget.tagName.toLowerCase();
      const cls =
        typeof rawTarget.className === 'string' && rawTarget.className.trim()
          ? `.${rawTarget.className.trim().split(/\s+/)[0]}`
          : '';
      this.loupeMeta.replaceChildren(
        this.metaLine(`<${tag}${cls}>`, true),
        this.metaLine(`${Math.round(rect.width)}×${Math.round(rect.height)}px`),
        this.metaLine(`fg ${cs.color}`),
        this.metaLine(`font ${cs.fontSize}`),
      );
    }
  };

  private metaLine(text: string, accent = false): HTMLSpanElement {
    const span = document.createElement('span');
    span.textContent = text;
    if (accent) span.className = 'loupe-accent';
    return span;
  }

  private onDown = (): void => this.ring?.classList.add('is-down');
  private onUp = (): void => this.ring?.classList.remove('is-down');

  private onLeave = (): void => {
    if (this.dot) this.dot.style.opacity = '0';
    if (this.ring) this.ring.style.opacity = '0';
    this.clearHover();
  };

  private onResize = (): void => {
    this.clearHover();
    if (window.innerWidth < 768 && this.dot && this.ring) {
      this.dot.style.opacity = '0';
      this.ring.style.opacity = '0';
      if (this.loupeActive) this.setLoupe(false);
    }
  };

  private loop = (): void => {
    if (this.ring) {
      this.rx += (this.tx - this.rx) * 0.18;
      this.ry += (this.ty - this.ry) * 0.18;
      this.ring.style.transform = `translate3d(${this.rx}px, ${this.ry}px, 0)`;
    }
    this.rafId = window.requestAnimationFrame(this.loop);
  };
}
