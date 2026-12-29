// Custom magnetic cursor with contextual micro-label (desktop fine pointer only).

export function initMagneticCursor(): () => void {
  const isFine = window.matchMedia('(pointer: fine)').matches;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!isFine || reduced) return () => {};

  const dot = document.createElement('div');
  dot.className = 'cursor-dot';
  dot.setAttribute('aria-hidden', 'true');

  const ring = document.createElement('div');
  ring.className = 'cursor-ring';
  ring.setAttribute('aria-hidden', 'true');

  const label = document.createElement('span');
  label.className = 'cursor-label';
  ring.appendChild(label);

  document.body.append(dot, ring);
  document.documentElement.classList.add('has-custom-cursor');

  let tx = window.innerWidth * 0.5;
  let ty = window.innerHeight * 0.5;
  let rx = tx;
  let ry = ty;
  let rafId = 0;

  const clearHover = () => {
    ring.classList.remove('is-hover', 'has-label');
    label.textContent = '';
  };

  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') {
      dot.style.opacity = '0';
      ring.style.opacity = '0';
      clearHover();
      return;
    }
    dot.style.opacity = '1';
    ring.style.opacity = '1';
    tx = e.clientX;
    ty = e.clientY;
    dot.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;

    const target = (e.target as HTMLElement | null)?.closest<HTMLElement>(
      '[data-cursor], a, button',
    );
    if (target) {
      ring.classList.add('is-hover');
      const customLabel = target.dataset.cursor ?? '';
      label.textContent = customLabel;
      ring.classList.toggle('has-label', customLabel.length > 0);
    } else {
      clearHover();
    }
  };

  const onDown = () => ring.classList.add('is-down');
  const onUp = () => ring.classList.remove('is-down');
  const onLeave = () => {
    dot.style.opacity = '0';
    ring.style.opacity = '0';
    clearHover();
  };
  const onEnter = () => {
    dot.style.opacity = '1';
    ring.style.opacity = '1';
  };
  const onResize = () => {
    clearHover();
    if (window.innerWidth < 768) {
      dot.style.opacity = '0';
      ring.style.opacity = '0';
    }
  };

  const tick = () => {
    rx += (tx - rx) * 0.16;
    ry += (ty - ry) * 0.16;
    ring.style.transform = `translate3d(${rx}px, ${ry}px, 0)`;
    rafId = window.requestAnimationFrame(tick);
  };

  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('pointerdown', onDown, { passive: true });
  window.addEventListener('pointerup', onUp, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });
  document.addEventListener('mouseleave', onLeave);
  document.addEventListener('mouseenter', onEnter);
  rafId = window.requestAnimationFrame(tick);

  return () => {
    window.cancelAnimationFrame(rafId);
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('resize', onResize);
    document.removeEventListener('mouseleave', onLeave);
    document.removeEventListener('mouseenter', onEnter);
    dot.remove();
    ring.remove();
    document.documentElement.classList.remove('has-custom-cursor');
  };
}
