/** Subtle magnetic pull on key controls + minimal dot cursor (desktop fine pointer only). */
export function initMagneticPointer(): void {
  const reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const fineMq = window.matchMedia('(pointer: fine)');
  const dot = document.getElementById('pointer-dot');

  let tx = window.innerWidth * 0.5;
  let ty = window.innerHeight * 0.5;
  let dx = tx;
  let dy = ty;
  let rafId = 0;

  const isEnabled = () => !reducedMq.matches && fineMq.matches;

  const hideDot = () => {
    if (!dot) return;
    dot.style.opacity = '0';
    dot.classList.remove('is-hover');
  };

  const stopLoop = () => {
    if (rafId !== 0) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const tick = () => {
    dx += (tx - dx) * 0.2;
    dy += (ty - dy) * 0.2;
    if (dot) dot.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    if (Math.abs(tx - dx) < 0.1 && Math.abs(ty - dy) < 0.1) {
      rafId = 0;
      return;
    }
    rafId = window.requestAnimationFrame(tick);
  };

  window.addEventListener(
    'pointermove',
    (e) => {
      if (!isEnabled() || e.pointerType !== 'mouse') {
        hideDot();
        stopLoop();
        return;
      }
      tx = e.clientX;
      ty = e.clientY;
      if (dot) {
        dot.style.opacity = '1';
        const hit = Boolean((e.target as HTMLElement | null)?.closest('a, button'));
        dot.classList.toggle('is-hover', hit);
      }
      if (rafId === 0) rafId = window.requestAnimationFrame(tick);
    },
    { passive: true },
  );

  const resetAll = () => {
    stopLoop();
    hideDot();
  };
  window.addEventListener('resize', resetAll, { passive: true });
  document.addEventListener('mouseleave', hideDot);
  reducedMq.addEventListener('change', () => {
    if (!isEnabled()) resetAll();
  });
  fineMq.addEventListener('change', () => {
    if (!isEnabled()) resetAll();
  });

  // Gentle magnetic translation on elements tagged [data-magnetic]
  document.querySelectorAll<HTMLElement>('[data-magnetic]').forEach((el) => {
    el.addEventListener('pointermove', (e) => {
      if (!isEnabled() || e.pointerType !== 'mouse') return;
      const r = el.getBoundingClientRect();
      const ox = (e.clientX - (r.left + r.width * 0.5)) * 0.18;
      const oy = (e.clientY - (r.top + r.height * 0.5)) * 0.22;
      el.style.transform = `translate3d(${ox.toFixed(1)}px, ${oy.toFixed(1)}px, 0)`;
    });
    el.addEventListener('pointerleave', () => {
      el.style.transform = '';
    });
  });
}
