const GLYPHS = '01#%&*+/<>[]{}~ABCDEF';

export const KONAMI_SEQUENCE = [
  'ArrowUp',
  'ArrowUp',
  'ArrowDown',
  'ArrowDown',
  'ArrowLeft',
  'ArrowRight',
  'ArrowLeft',
  'ArrowRight',
  'b',
  'a',
] as const;

/** Pure Konami sequence tracker (easy to test in Node). */
export function createKonamiTracker(onUnlock: () => void): (key: string) => boolean {
  let index = 0;
  return (rawKey: string): boolean => {
    const normalized = rawKey.length === 1 ? rawKey.toLowerCase() : rawKey;
    const expected = KONAMI_SEQUENCE[index];
    if (normalized === expected) {
      index += 1;
      if (index === KONAMI_SEQUENCE.length) {
        index = 0;
        onUnlock();
        return true;
      }
      return false;
    }
    index = normalized === KONAMI_SEQUENCE[0] ? 1 : 0;
    return false;
  };
}

/** Deterministic single frame of scrambled text for pure testing & animation. */
export function computeScrambleFrame(target: string, progress: number, seed: number): string {
  const clamped = Math.max(0, Math.min(1, progress));
  const revealCount = Math.floor(clamped * target.length);
  let out = '';
  for (let i = 0; i < target.length; i += 1) {
    const ch = target[i];
    if (ch === ' ' || i < revealCount) {
      out += ch;
    } else {
      const idx = Math.abs((seed + i * 7) % GLYPHS.length);
      out += GLYPHS[idx];
    }
  }
  return out;
}

const activeTimers = new WeakMap<HTMLElement, number>();

export function scrambleElement(el: HTMLElement, durationMs = 420): void {
  const target = el.dataset.scrambleText ?? el.textContent ?? '';
  if (!target) return;
  el.dataset.scrambleText = target;

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    el.textContent = target;
    return;
  }

  const prev = activeTimers.get(el);
  if (prev !== undefined) window.cancelAnimationFrame(prev);

  const start = performance.now();
  const tick = (now: number) => {
    const progress = (now - start) / durationMs;
    if (progress >= 1) {
      el.textContent = target;
      activeTimers.delete(el);
      return;
    }
    const seed = Math.floor(now / 32);
    el.textContent = computeScrambleFrame(target, progress, seed);
    activeTimers.set(el, window.requestAnimationFrame(tick));
  };

  activeTimers.set(el, window.requestAnimationFrame(tick));
}
