import './style.css';
import { PROJECTS, type VisualMode } from './data/profile';
import { synth } from './fx/audio';
import { DualBackgroundEngine } from './fx/background';
import { initMagneticCursor } from './fx/cursor';
import { ChipPhysicsArena } from './fx/physics';
import { createKonamiTracker, scrambleElement } from './fx/scramble';
import { fillProjectModal, getSoundIcon, renderApp } from './ui/render';

const MODE_STORAGE_KEY = 'portfolio_visual_mode';

function getInitialMode(): VisualMode {
  try {
    const saved = localStorage.getItem(MODE_STORAGE_KEY);
    if (saved === 'lab' || saved === 'webgl') return saved;
  } catch {
    // Ignore storage access errors in restricted contexts.
  }
  return 'lab';
}

function showToast(message: string): void {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = message;
  el.classList.add('is-visible');
  window.clearTimeout(Number(el.dataset.timerId || 0));
  const timerId = window.setTimeout(() => {
    el.classList.remove('is-visible');
  }, 2800);
  el.dataset.timerId = String(timerId);
}

function printConsoleGreeting(): void {
  console.log(
    '%c hugo.dev // dual engine ready ',
    'background:#22c55e;color:#050709;font-weight:700;padding:4px 8px;border-radius:3px;',
  );
  console.log('Raccourcis: [1] LAB · [2] WEBGL · [G] Gravité · [X] X-Ray · [M] Audio · Konami Code');
}

function bootstrap(): void {
  const root = document.getElementById('app');
  if (!root) return;

  renderApp(root);

  const html = document.documentElement;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let currentMode: VisualMode = getInitialMode();
  let overdrive = false;
  let lastFocused: HTMLElement | null = null;

  const canvas = document.getElementById('fx-canvas') as HTMLCanvasElement;
  const telemetryEngine = document.getElementById('telemetry-engine');
  const telemetryCoords = document.getElementById('telemetry-coords');
  const telemetryFps = document.getElementById('telemetry-fps');
  const panelModeBadge = document.getElementById('panel-mode-badge');
  const physicsStatus = document.getElementById('physics-status');
  const skillTooltip = document.getElementById('skill-tooltip');
  const btnXray = document.getElementById('btn-xray');
  const btnSound = document.getElementById('btn-sound');
  const btnGravity = document.getElementById('btn-gravity');
  const btnReset = document.getElementById('btn-reset-chips');
  const btnHeroGravity = document.getElementById('btn-hero-gravity');
  const soundIconSlot = document.getElementById('sound-icon-slot');
  const soundLabel = document.getElementById('sound-label');
  const modalBackdrop = document.getElementById('project-modal');
  const modalDialog = modalBackdrop?.querySelector<HTMLElement>('.modal-dialog') ?? null;
  const modalClose = document.getElementById('modal-close');
  const modalCloseSecondary = document.getElementById('modal-close-secondary');
  const chipsStage = document.getElementById('chips-stage');

  const bg = new DualBackgroundEngine(canvas, currentMode, (t) => {
    if (telemetryEngine) telemetryEngine.textContent = t.engine;
    if (telemetryCoords) {
      telemetryCoords.textContent = `X:${String(t.x).padStart(4, '0')} Y:${String(t.y).padStart(4, '0')}`;
    }
    if (telemetryFps) telemetryFps.textContent = `${t.fps} FPS`;
  });

  const arena = chipsStage ? new ChipPhysicsArena(chipsStage) : null;
  initMagneticCursor();

  const applyMode = (mode: VisualMode, announce = false) => {
    currentMode = mode;
    html.setAttribute('data-theme', mode);
    try {
      localStorage.setItem(MODE_STORAGE_KEY, mode);
    } catch {
      // Ignore storage access errors.
    }
    document.querySelectorAll<HTMLButtonElement>('.mode-btn').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.mode === mode));
    });
    if (panelModeBadge) {
      panelModeBadge.textContent = `MODE: ${mode.toUpperCase()}`;
    }
    bg.setMode(mode);
    document.querySelectorAll<HTMLElement>('[data-scramble]').forEach((el) => {
      if (el.id !== 'hero-title') scrambleElement(el, 380);
    });
    if (announce) {
      synth.playSwitch(mode === 'webgl');
      showToast(mode === 'lab' ? 'Direction 01 · Labo Cyber-Minimal' : 'Direction 02 · Playground WebGL GLSL');
    }
  };

  const syncGravityUI = (active: boolean) => {
    btnGravity?.setAttribute('aria-pressed', String(active));
    if (physicsStatus) {
      physicsStatus.textContent = active
        ? 'Gravité active · lance les blocs ou clique Reset'
        : 'Mode grille · cliquez-glissez un bloc ou pressez G';
    }
  };

  const toggleGravity = () => {
    if (!arena) return;
    const active = arena.toggleGravity();
    syncGravityUI(active);
    synth.playPulse();
    showToast(active ? 'Gravité activée — attrape et lance !' : 'Stack réinitialisée');
  };

  const toggleXray = () => {
    const next = html.getAttribute('data-xray') !== 'true';
    html.setAttribute('data-xray', String(next));
    btnXray?.setAttribute('aria-pressed', String(next));
    synth.playClick();
    if (next) {
      const nodes = document.querySelectorAll('*').length;
      showToast(`X-Ray actif · ${nodes} nœuds DOM inspectés`);
    } else {
      showToast('X-Ray désactivé');
    }
  };

  const toggleSound = () => {
    const enabled = synth.toggle();
    btnSound?.setAttribute('aria-pressed', String(enabled));
    if (soundIconSlot) soundIconSlot.innerHTML = getSoundIcon(enabled);
    if (soundLabel) soundLabel.textContent = enabled ? 'SFX On' : 'SFX Off';
    showToast(enabled ? 'Synthé Web Audio activé' : 'Audio coupé');
  };

  const openModal = (projectId: string) => {
    const project = PROJECTS.find((p) => p.id === projectId);
    if (!project || !modalBackdrop || !modalDialog) return;
    lastFocused = document.activeElement as HTMLElement | null;
    fillProjectModal(project);
    modalBackdrop.hidden = false;
    document.body.style.overflow = 'hidden';
    modalDialog.focus();
    synth.playClick();
  };

  const closeModal = () => {
    if (!modalBackdrop || modalBackdrop.hidden) return;
    modalBackdrop.hidden = true;
    document.body.style.overflow = '';
    lastFocused?.focus();
    lastFocused = null;
  };

  // Initial mode sync
  applyMode(currentMode, false);

  // Mode switcher buttons
  document.querySelectorAll<HTMLButtonElement>('.mode-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.mode as VisualMode;
      if (mode === 'lab' || mode === 'webgl') applyMode(mode, true);
    });
  });

  // HUD & playground buttons
  btnXray?.addEventListener('click', toggleXray);
  btnSound?.addEventListener('click', toggleSound);
  btnGravity?.addEventListener('click', toggleGravity);
  btnHeroGravity?.addEventListener('click', () => {
    document.getElementById('stack')?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
    arena?.enableGravity();
    syncGravityUI(true);
    synth.playPulse();
    showToast('Gravité activée — lance les blocs !');
  });
  btnReset?.addEventListener('click', () => {
    arena?.reset();
    syncGravityUI(false);
    synth.playClick();
    showToast('Stack remise en grille');
  });

  // Skill chip hover/focus details
  document.querySelectorAll<HTMLButtonElement>('.skill-chip').forEach((chip) => {
    const show = () => {
      const name = chip.dataset.skillLabel ?? '';
      const detail = chip.dataset.skillDetail ?? '';
      if (skillTooltip) {
        const strong = document.createElement('strong');
        strong.textContent = name;
        skillTooltip.replaceChildren(strong, document.createTextNode(` — ${detail}`));
      }
      synth.playHover();
    };
    chip.addEventListener('pointerenter', show);
    chip.addEventListener('focus', show);
  });

  // Project cards: 3D tilt, spotlight coordinates & modal trigger
  document.querySelectorAll<HTMLButtonElement>('.project-card').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      card.style.setProperty('--mx', `${x}px`);
      card.style.setProperty('--my', `${y}px`);
      if (!reducedMotion && e.pointerType === 'mouse') {
        const rx = ((y / rect.height) - 0.5) * -5;
        const ry = ((x / rect.width) - 0.5) * 6;
        card.style.transform = `perspective(900px) rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) translateY(-2px)`;
      }
    });
    card.addEventListener('pointerleave', () => {
      card.style.transform = '';
    });
    card.addEventListener('pointerenter', () => {
      const title = card.querySelector<HTMLElement>('[data-scramble]');
      if (title) scrambleElement(title, 340);
      synth.playHover();
    });
    card.addEventListener('click', () => {
      const id = card.dataset.projectId;
      if (id) openModal(id);
    });
  });

  // Scramble on hover for brand / kicker
  document.querySelectorAll<HTMLElement>('.hud [data-scramble], .hero-kicker [data-scramble]').forEach((el) => {
    el.addEventListener('pointerenter', () => scrambleElement(el, 320));
  });

  // Modal close handlers
  modalClose?.addEventListener('click', closeModal);
  modalCloseSecondary?.addEventListener('click', closeModal);
  modalBackdrop?.addEventListener('click', (e) => {
    if (e.target === modalBackdrop) closeModal();
  });

  // Konami overdrive easter egg
  const checkKonami = createKonamiTracker(() => {
    overdrive = !overdrive;
    html.setAttribute('data-overdrive', String(overdrive));
    bg.setOverdrive(overdrive);
    if (overdrive) {
      arena?.enableGravity();
      syncGravityUI(true);
      synth.playKonami();
      showToast('OVERDRIVE UNLOCKED — Konami actif !');
    } else {
      synth.playSwitch(currentMode === 'webgl');
      showToast('Overdrive désactivé');
    }
  });

  // Global keyboard shortcuts
  window.addEventListener('keydown', (e) => {
    const target = e.target as HTMLElement | null;
    const isInput = target?.matches('input, textarea, select, [contenteditable="true"]');
    if (isInput) return;

    if (e.key === 'Escape') {
      if (modalBackdrop && !modalBackdrop.hidden) {
        closeModal();
      } else if (html.getAttribute('data-xray') === 'true') {
        toggleXray();
      } else if (arena?.isActive()) {
        arena.reset();
        syncGravityUI(false);
        showToast('Stack réinitialisée');
      } else if (overdrive) {
        overdrive = false;
        html.setAttribute('data-overdrive', 'false');
        bg.setOverdrive(false);
        showToast('Overdrive désactivé');
      }
      return;
    }

    // Keep keyboard focus trapped inside the open modal and block background shortcuts.
    if (modalBackdrop && !modalBackdrop.hidden && modalDialog) {
      if (e.key === 'Tab') {
        const focusables = Array.from(
          modalDialog.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'),
        );
        if (focusables.length === 0) {
          e.preventDefault();
          modalDialog.focus();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && (document.activeElement === first || document.activeElement === modalDialog)) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
      return;
    }

    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (checkKonami(e.key)) return;

    if (e.key === '1') applyMode('lab', true);
    else if (e.key === '2') applyMode('webgl', true);
    else if (e.key.toLowerCase() === 'g') toggleGravity();
    else if (e.key.toLowerCase() === 'x') toggleXray();
    else if (e.key.toLowerCase() === 'm') toggleSound();
  });

  // Pulse sound on empty background click
  document.addEventListener('pointerdown', (e) => {
    const target = e.target as HTMLElement | null;
    if (!target?.closest('a, button, .modal-dialog, .hud')) {
      synth.playPulse();
    }
  });

  printConsoleGreeting();
}

bootstrap();
