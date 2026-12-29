import './style.css';
import { bus } from './core/bus';
import { createKonamiTracker, secrets, TOTAL_SECRETS } from './core/secrets';
import { DOSSIERS, PROFILE } from './data/lab';
import { synth } from './fx/audio';
import { PrecisionCursor } from './fx/cursor';
import { PhosphorScope, type ScopeMode } from './fx/oscilloscope';
import { PcbSignalField } from './fx/pcbField';
import { CommandPalette, type PaletteCommand } from './ui/commandPalette';
import { getSfxIcon, populateDrawer, renderApp } from './ui/render';
import { RouterSandbox } from './ui/routerWidget';
import { SqlWorkbench } from './ui/sqlWidget';

const SURFACE_KEY = 'bench01_surface_v1';

function showToast(message: string): void {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = message;
  el.classList.add('is-visible');
  window.clearTimeout(Number(el.dataset.timerId || 0));
  const timerId = window.setTimeout(() => el.classList.remove('is-visible'), 2900);
  el.dataset.timerId = String(timerId);
}

function getInitialSurface(): 'carbon' | 'paper' {
  try {
    return localStorage.getItem(SURFACE_KEY) === 'paper' ? 'paper' : 'carbon';
  } catch {
    return 'carbon';
  }
}

function printConsoleGreeting(): void {
  console.log(
    '%c HUGO // BENCH-01 ',
    'background:#ff5a1f;color:#0b0b0a;font-weight:700;padding:4px 8px;',
  );
  console.log('Essaie : SELECT * FROM secrets; · ⌘K · L (loupe) · X (3D CAD) · Konami code');
}

function bootstrap(): void {
  const root = document.getElementById('app');
  if (!root) return;

  renderApp(root);

  const html = document.documentElement;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let surface: 'carbon' | 'paper' = getInitialSurface();
  let crt = false;
  let exploded = false;
  let lastFocused: HTMLElement | null = null;

  const pcbCanvas = document.getElementById('pcb-canvas') as HTMLCanvasElement;
  const scopeCanvas = document.getElementById('scope-canvas') as HTMLCanvasElement;
  const routerRoot = document.getElementById('router-widget') as HTMLElement;
  const sqlRoot = document.getElementById('sql-widget') as HTMLElement;
  const drawerBackdrop = document.getElementById('dossier-drawer') as HTMLElement;
  const drawerPanel = drawerBackdrop.querySelector('.drawer-panel') as HTMLElement;
  const surfaceLabel = document.getElementById('surface-label');
  const secretsCountEl = document.getElementById('secrets-count');
  const dockLoupe = document.getElementById('dock-loupe');
  const dockExploded = document.getElementById('dock-exploded');
  const dockSfx = document.getElementById('dock-sfx');
  const dockSfxIcon = document.getElementById('dock-sfx-icon');
  const rulerX = document.getElementById('ruler-x');
  const rulerY = document.getElementById('ruler-y');
  const rulerReadout = document.getElementById('ruler-readout');

  const pcb = new PcbSignalField(pcbCanvas);
  const scope = new PhosphorScope(scopeCanvas);
  const router = new RouterSandbox(routerRoot);
  const sql = new SqlWorkbench(sqlRoot);
  const cursor = new PrecisionCursor();

  const updateSecretsBadge = () => {
    if (secretsCountEl) secretsCountEl.textContent = `${secrets.count()}/${TOTAL_SECRETS}`;
  };
  updateSecretsBadge();

  bus.on('secret:found', ({ label, count, total }) => {
    updateSecretsBadge();
    synth.playSecret();
    showToast(`SECRET ${count}/${total} — ${label}`);
  });

  const applySurface = (next: 'carbon' | 'paper', announce = false) => {
    surface = next;
    html.setAttribute('data-surface', next);
    if (surfaceLabel) surfaceLabel.textContent = next.toUpperCase();
    pcb.setSurface(next);
    bus.emit('surface:change', { surface: next });
    try {
      localStorage.setItem(SURFACE_KEY, next);
    } catch {
      // Ignore storage errors.
    }
    if (next === 'paper') secrets.discover('paper');
    if (announce) {
      synth.playRelay();
      showToast(next === 'paper' ? 'Surface · PAPER BLUEPRINT' : 'Surface · CARBON GRAPHITE');
    }
  };
  applySurface(surface, false);

  const toggleSurface = () => applySurface(surface === 'carbon' ? 'paper' : 'carbon', true);

  const toggleLoupe = () => {
    const active = cursor.setLoupe(!cursor.isLoupe());
    dockLoupe?.setAttribute('aria-pressed', String(active));
    if (active) {
      secrets.discover('loupe');
      showToast('Loupe optique active — survole un élément (L)');
    } else if (window.matchMedia('(pointer: fine)').matches && !reducedMotion) {
      showToast('Loupe optique coupée');
    } else {
      showToast('Loupe réservée au pointeur desktop');
    }
    synth.playTick();
  };

  const toggleExploded = () => {
    exploded = !exploded;
    html.setAttribute('data-exploded', String(exploded));
    dockExploded?.setAttribute('aria-pressed', String(exploded));
    if (exploded) {
      secrets.discover('exploded');
      showToast('Vue éclatée 3D CAD active — X ou Esc pour revenir');
    } else {
      showToast('Vue éclatée fermée');
    }
    synth.playRelay();
  };

  const toggleSfx = () => {
    const on = synth.toggle();
    dockSfx?.setAttribute('aria-pressed', String(on));
    if (dockSfxIcon) dockSfxIcon.innerHTML = getSfxIcon(on);
    showToast(on ? 'Synthé Web Audio activé' : 'Audio coupé');
  };

  const toggleCrt = () => {
    crt = !crt;
    html.setAttribute('data-crt', String(crt));
    pcb.setCrt(crt);
    scope.setCrt(crt);
    scope.injectBurst(2.0);
    if (crt) {
      secrets.discover('konami');
      synth.playCrtBoot();
      showToast('PROTOTYPE-99 // CRT AMBER ONLINE');
    } else {
      synth.playRelay();
      showToast('CRT désactivé');
    }
  };

  const jumpTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
  };

  const openDrawer = (id: string) => {
    const dossier = DOSSIERS.find((d) => d.id === id);
    if (!dossier) return;
    lastFocused = document.activeElement as HTMLElement | null;
    populateDrawer(dossier);
    drawerBackdrop.hidden = false;
    document.body.style.overflow = 'hidden';
    drawerPanel.focus();
    synth.playRelay();
  };

  const closeDrawer = () => {
    if (drawerBackdrop.hidden) return;
    drawerBackdrop.hidden = true;
    document.body.style.overflow = '';
    lastFocused?.focus();
    lastFocused = null;
  };

  // Command palette commands
  const commands: PaletteCommand[] = [
    { id: 'nav-router', group: 'GO', label: '01 · Routeur Multi-Agents', hint: '01', action: () => jumpTo('router') },
    { id: 'nav-sql', group: 'GO', label: '02 · Console SQL locale', hint: '02', action: () => jumpTo('sql') },
    { id: 'nav-scope', group: 'GO', label: '03 · Oscilloscope CRT', hint: '03', action: () => jumpTo('scope') },
    { id: 'nav-dossiers', group: 'GO', label: '04 · Dossiers & code', hint: '04', action: () => jumpTo('dossiers') },
    { id: 'run-dag', group: 'LAB', label: 'Exécuter le pipeline DAG', keywords: 'run pipeline agent', action: () => { jumpTo('router'); router.run(); } },
    { id: 'fault-dag', group: 'LAB', label: 'Injecter / réparer panne LLM ROUTER', keywords: 'fault error fallback', action: () => { jumpTo('router'); router.toggleFault(); } },
    { id: 'sql-secrets', group: 'SQL', label: 'SELECT * FROM secrets;', keywords: 'secret easter egg sql', action: () => { jumpTo('sql'); sql.runCustom('SELECT * FROM secrets;'); } },
    { id: 'sql-tables', group: 'SQL', label: 'SHOW TABLES;', keywords: 'schema tables sql', action: () => { jumpTo('sql'); sql.runCustom('SHOW TABLES;'); } },
    { id: 'surface', group: 'UI', label: 'Basculer Carbon / Paper Blueprint', keywords: 'theme light dark paper', action: toggleSurface },
    { id: 'loupe', group: 'FX', label: 'Activer / couper Loupe optique', hint: 'L', action: toggleLoupe },
    { id: 'exploded', group: 'FX', label: 'Activer / couper Vue éclatée 3D CAD', hint: 'X', action: toggleExploded },
    { id: 'crt', group: 'FX', label: 'Basculer PROTOTYPE-99 (CRT Amber)', keywords: 'konami retro', action: toggleCrt },
    { id: 'sfx', group: 'FX', label: 'Activer / couper Synthé Audio', hint: 'M', action: toggleSfx },
    {
      id: 'whoami',
      group: 'SHELL',
      label: 'whoami — Fiche ingénieur',
      action: () => showToast(`${PROFILE.handle} · IA · Automation · Python · React · SQL · Rust`),
    },
    {
      id: 'secrets',
      group: 'SHELL',
      label: `secrets — Voir la progression (${secrets.count()}/${TOTAL_SECRETS})`,
      action: () => {
        const missing = secrets.list().find((s) => !s.found);
        showToast(
          missing
            ? `${secrets.count()}/${TOTAL_SECRETS} trouvés — piste : ${missing.label}`
            : `Bravo ! ${TOTAL_SECRETS}/${TOTAL_SECRETS} secrets découverts.`,
        );
      },
    },
  ];
  const palette = new CommandPalette(commands);

  // Topbar & Dock bindings
  document.getElementById('btn-surface')?.addEventListener('click', toggleSurface);
  document.getElementById('btn-cmd')?.addEventListener('click', () => palette.toggle());
  document.getElementById('btn-hero-cmd')?.addEventListener('click', () => palette.open());
  document.getElementById('dock-cmd')?.addEventListener('click', () => palette.toggle());
  dockLoupe?.addEventListener('click', toggleLoupe);
  dockExploded?.addEventListener('click', toggleExploded);
  dockSfx?.addEventListener('click', toggleSfx);
  document.getElementById('dock-secrets')?.addEventListener('click', () => {
    const missing = secrets.list().find((s) => !s.found);
    showToast(
      missing
        ? `Secrets ${secrets.count()}/${TOTAL_SECRETS} · à trouver : ${missing.label}`
        : `Tous les secrets trouvés (${TOTAL_SECRETS}/${TOTAL_SECRETS}) !`,
    );
  });

  // Live CAD rulers + subtle 3D orbit when exploded
  const benchShell = document.getElementById('bench-shell');
  window.addEventListener(
    'pointermove',
    (e) => {
      if (rulerX) rulerX.style.transform = `translateX(${Math.max(0, e.clientX - 24)}px)`;
      if (rulerY) rulerY.style.transform = `translateY(${Math.max(0, e.clientY - 24)}px)`;
      if (rulerReadout) {
        rulerReadout.textContent = `X:${String(Math.round(e.clientX)).padStart(4, '0')} Y:${String(Math.round(e.clientY)).padStart(4, '0')}`;
      }
      if (exploded && benchShell && !reducedMotion && e.pointerType === 'mouse') {
        const rx = 18 - ((e.clientY / window.innerHeight) - 0.5) * 10;
        const rz = -8 + ((e.clientX / window.innerWidth) - 0.5) * 12;
        benchShell.style.transform = `perspective(1600px) rotateX(${rx.toFixed(1)}deg) rotateZ(${rz.toFixed(1)}deg) scale(0.76)`;
      }
    },
    { passive: true },
  );

  // Hero optical plate tilt & specular sheen
  const heroMount = document.getElementById('hero-plate-mount');
  const heroFrame = heroMount?.querySelector<HTMLElement>('.plate-frame');
  const tiltReadout = document.getElementById('hero-tilt-readout');
  if (heroMount && heroFrame) {
    heroMount.addEventListener('pointermove', (e) => {
      const r = heroFrame.getBoundingClientRect();
      const px = ((e.clientX - r.left) / r.width) * 100;
      const py = ((e.clientY - r.top) / r.height) * 100;
      heroFrame.style.setProperty('--px', `${px.toFixed(1)}%`);
      heroFrame.style.setProperty('--py', `${py.toFixed(1)}%`);
      if (!reducedMotion && e.pointerType === 'mouse') {
        const rx = ((py / 100) - 0.5) * -8;
        const ry = ((px / 100) - 0.5) * 10;
        heroFrame.style.transform = `perspective(1000px) rotateX(${rx.toFixed(1)}deg) rotateY(${ry.toFixed(1)}deg)`;
        if (tiltReadout) {
          tiltReadout.textContent = `TILT ${rx >= 0 ? '+' : ''}${rx.toFixed(1)}° / ${ry >= 0 ? '+' : ''}${ry.toFixed(1)}°`;
        }
      }
    });
    heroMount.addEventListener('pointerleave', () => {
      heroFrame.style.transform = '';
      if (tiltReadout) tiltReadout.textContent = 'TILT +0.0° / +0.0°';
    });
  }

  // Oscilloscope controls
  const scopeModeTag = document.getElementById('scope-mode-tag');
  document.querySelectorAll<HTMLButtonElement>('[data-scope-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.scopeMode as ScopeMode;
      scope.setMode(mode);
      document.querySelectorAll<HTMLButtonElement>('[data-scope-mode]').forEach((b) => {
        b.setAttribute('aria-pressed', String(b === btn));
      });
      if (scopeModeTag) {
        scopeModeTag.textContent =
          mode === 'scope' ? 'CH1 · TIME-DOMAIN' : mode === 'lissajous' ? 'CH1×CH2 · XY PHASE' : 'FFT · SPECTRUM';
      }
      synth.playTick();
    });
  });

  document.getElementById('btn-scope-freeze')?.addEventListener('click', (e) => {
    const frozen = scope.toggleFreeze();
    (e.currentTarget as HTMLElement).setAttribute('aria-pressed', String(frozen));
    synth.playRelay();
  });

  const bindRange = (id: string, valId: string, fmt: (v: number) => string, apply: (v: number) => void) => {
    const el = document.getElementById(id) as HTMLInputElement | null;
    const out = document.getElementById(valId);
    el?.addEventListener('input', () => {
      const v = Number(el.value);
      if (out) out.textContent = fmt(v);
      apply(v);
    });
  };
  bindRange('scope-time', 'val-time', (v) => `${v.toFixed(1)}×`, (v) => scope.setParams({ timeDiv: v }));
  bindRange('scope-gain', 'val-gain', (v) => `${v.toFixed(1)}×`, (v) => scope.setParams({ gain: v }));
  bindRange('scope-decay', 'val-decay', (v) => v.toFixed(2), (v) => scope.setParams({ decay: v }));

  // Dossier ledger hover floating plate preview + drawer trigger
  const hoverPlate = document.getElementById('hover-plate');
  const hoverImg = document.getElementById('hover-plate-img') as HTMLImageElement | null;
  const hoverCode = document.getElementById('hover-plate-code');
  const ledger = document.getElementById('dossier-ledger');

  let hx = 0;
  let hy = 0;
  let tx = 0;
  let ty = 0;
  let hoverVisible = false;
  const tickHover = () => {
    if (hoverVisible && hoverPlate) {
      hx += (tx - hx) * 0.16;
      hy += (ty - hy) * 0.16;
      hoverPlate.style.transform = `translate3d(${(hx + 24).toFixed(1)}px, ${(hy - 95).toFixed(1)}px, 0) rotate(${((tx - hx) * 0.08).toFixed(1)}deg)`;
      window.requestAnimationFrame(tickHover);
    }
  };

  ledger?.querySelectorAll<HTMLButtonElement>('.dossier-row').forEach((row) => {
    row.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse' || !hoverPlate || !hoverImg || !hoverCode) return;
      hoverImg.src = row.dataset.dossierPlate ?? '';
      hoverCode.textContent = row.dataset.dossierCode ?? '';
      tx = e.clientX;
      ty = e.clientY;
      hx = tx;
      hy = ty;
      hoverPlate.hidden = false;
      if (!hoverVisible) {
        hoverVisible = true;
        window.requestAnimationFrame(tickHover);
      }
      synth.playTick();
    });
    row.addEventListener('pointermove', (e) => {
      tx = e.clientX;
      ty = e.clientY;
    });
    row.addEventListener('pointerleave', () => {
      hoverVisible = false;
      if (hoverPlate) hoverPlate.hidden = true;
    });
    row.addEventListener('click', () => {
      hoverVisible = false;
      if (hoverPlate) hoverPlate.hidden = true;
      const id = row.dataset.dossierId;
      if (id) openDrawer(id);
    });
  });

  // Drawer close handlers
  document.getElementById('drawer-close')?.addEventListener('click', closeDrawer);
  document.getElementById('drawer-close-alt')?.addEventListener('click', closeDrawer);
  drawerBackdrop.addEventListener('click', (e) => {
    if (e.target === drawerBackdrop) closeDrawer();
  });

  // Konami secret CRT
  const checkKonami = createKonamiTracker(toggleCrt);

  // Global keyboard shortcuts & modal focus traps
  window.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (!drawerBackdrop.hidden) closeDrawer();
      palette.toggle();
      return;
    }

    if (palette.isOpen()) return;

    if (!drawerBackdrop.hidden) {
      if (e.key === 'Escape') {
        closeDrawer();
      } else if (e.key === 'Tab') {
        const focusables = Array.from(
          drawerPanel.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'),
        );
        if (focusables.length === 0) {
          e.preventDefault();
          drawerPanel.focus();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === drawerPanel)) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
      return;
    }

    const target = e.target as HTMLElement | null;
    if (target?.matches('input, textarea, select, [contenteditable="true"]')) return;

    if (e.key === 'Escape') {
      if (exploded) {
        toggleExploded();
        if (benchShell) benchShell.style.transform = '';
      } else if (cursor.isLoupe()) {
        toggleLoupe();
      } else if (crt) {
        toggleCrt();
      }
      return;
    }

    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (checkKonami(e.key)) return;

    const k = e.key.toLowerCase();
    if (k === 'l') toggleLoupe();
    else if (k === 'x') {
      toggleExploded();
      if (!exploded && benchShell) benchShell.style.transform = '';
    } else if (k === 'm') toggleSfx();
    else if (k === 's') toggleSurface();
  });

  // Sonar spike on empty background click
  document.addEventListener('pointerdown', (e) => {
    const t = e.target as HTMLElement | null;
    if (!t?.closest('a, button, input, textarea, .drawer-panel, .palette-dialog, .hw-dock, .topbar')) {
      synth.playSonar();
      bus.emit('signal:spike', { intensity: 0.75, source: 'click' });
    }
  });

  printConsoleGreeting();
}

bootstrap();
