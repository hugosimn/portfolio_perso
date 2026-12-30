import './style.css';
import { PROFILE, PROJECTS, SKILLS, type ManifoldId, type Project } from './data/content';
import { ParticleMonolithEngine } from './gl/particleEngine';
import { initMagneticPointer } from './ui/magnetic';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const ICON_CLOSE = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`;

function render(root: HTMLElement): void {
  const skillsHtml = SKILLS.map(
    (s) => `
      <button
        type="button"
        class="skill-row reveal"
        data-skill-manifold="${escapeHtml(s.manifold)}"
      >
        <span class="skill-idx">${escapeHtml(s.index)}</span>
        <span class="skill-name">${escapeHtml(s.name)}</span>
        <span class="skill-scope">${escapeHtml(s.scope)}</span>
      </button>
    `,
  ).join('');

  const projectsHtml = PROJECTS.map(
    (p) => `
      <article class="project-item reveal" data-project-manifold="${escapeHtml(p.manifold)}">
        <button type="button" class="project-trigger" data-project-id="${escapeHtml(p.id)}">
          <span class="project-idx">${escapeHtml(p.index)}</span>
          <span class="project-head">
            <span class="project-title">${escapeHtml(p.title)}</span>
            <span class="project-meta">${escapeHtml(p.category)} · ${escapeHtml(p.year)}</span>
          </span>
          <span class="project-arrow" aria-hidden="true">↗</span>
        </button>
      </article>
    `,
  ).join('');

  root.innerHTML = `
    <canvas id="monolith-canvas" aria-hidden="true"></canvas>
    <div class="stage-vignette" aria-hidden="true"></div>
    <div class="scroll-progress" id="scroll-progress" aria-hidden="true"></div>
    <div class="pointer-dot" id="pointer-dot" aria-hidden="true"></div>

    <div class="shell">
      <header class="header">
        <div class="container header-inner">
          <nav class="nav" aria-label="Primary navigation">
            <a href="#skills" data-magnetic>Skills</a>
            <a href="#projects" data-magnetic>Projects</a>
            <a href="#contact" data-magnetic>Contact</a>
          </nav>
        </div>
      </header>

      <main id="main">
        <section id="top" class="hero" data-stage="hero">
          <div class="container">
            <div class="hero-copy">
              <h1 class="hero-name">${escapeHtml(PROFILE.name)}</h1>
              <p class="hero-line">${escapeHtml(PROFILE.line)}</p>
            </div>
          </div>
        </section>

        <section id="skills" class="section" data-stage="skills">
          <div class="container">
            <div class="section-col">
              <h2 class="section-label">Skills</h2>
              <div class="skills-list">${skillsHtml}</div>
            </div>
          </div>
        </section>

        <section id="projects" class="section" data-stage="projects">
          <div class="container">
            <div class="section-col">
              <h2 class="section-label">Projects</h2>
              <div class="projects-list">${projectsHtml}</div>
            </div>
          </div>
        </section>

        <section id="contact" class="section contact" data-stage="contact">
          <div class="container">
            <h2 class="section-label">Contact</h2>
            <div class="contact-email-wrap">
              <a class="contact-email" href="mailto:${escapeHtml(PROFILE.email)}">${escapeHtml(PROFILE.email)}</a>
              <button type="button" class="copy-btn" id="copy-email" data-magnetic>Copy</button>
              <span class="sr-only" id="copy-status" aria-live="polite"></span>
            </div>
            <div class="contact-links">
              <a href="${escapeHtml(PROFILE.github)}" target="_blank" rel="noopener noreferrer" data-magnetic>GitHub ↗</a>
              <a href="${escapeHtml(PROFILE.linkedin)}" target="_blank" rel="noopener noreferrer" data-magnetic>LinkedIn ↗</a>
            </div>
          </div>
        </section>
      </main>

      <footer class="footer">
        <div class="container footer-inner">
          <span>${escapeHtml(PROFILE.name)} · ${new Date().getFullYear()}</span>
          <span id="engine-telemetry" aria-live="off"></span>
        </div>
      </footer>
    </div>

    <div class="modal-backdrop" id="modal" hidden>
      <span class="modal-orbit-hint" aria-hidden="true">Drag to orbit · Esc to close</span>
      <div class="modal-sheet" role="dialog" aria-modal="true" aria-labelledby="modal-title" tabindex="-1">
        <div class="modal-top">
          <div>
            <p class="modal-kicker" id="modal-kicker"></p>
            <h2 class="modal-title" id="modal-title"></h2>
          </div>
          <button type="button" class="modal-close" id="modal-close" aria-label="Close">${ICON_CLOSE}</button>
        </div>
        <p class="modal-summary" id="modal-summary"></p>
        <div class="modal-foot">
          <span class="modal-stack" id="modal-stack"></span>
          <a id="modal-link" class="modal-link" href="#" target="_blank" rel="noopener noreferrer">View ↗</a>
          <span id="modal-private" class="modal-private" hidden>In-house · Private</span>
        </div>
      </div>
    </div>
  `;
}

function initReveals(): void {
  const items = document.querySelectorAll('.reveal');
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('is-visible'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.1 },
  );
  items.forEach((el) => io.observe(el));
}

function fillModal(p: Project): void {
  const kicker = document.getElementById('modal-kicker');
  const title = document.getElementById('modal-title');
  const summary = document.getElementById('modal-summary');
  const stack = document.getElementById('modal-stack');
  const link = document.getElementById('modal-link') as HTMLAnchorElement | null;
  const priv = document.getElementById('modal-private');

  if (kicker) kicker.textContent = `${p.index} · ${p.category} · ${p.year}`;
  if (title) title.textContent = p.title;
  if (summary) summary.textContent = p.summary;
  if (stack) stack.textContent = p.stack.join(' · ');
  if (link) {
    if (p.url) {
      link.href = p.url;
      link.hidden = false;
    } else {
      link.removeAttribute('href');
      link.hidden = true;
    }
  }
  if (priv) priv.hidden = Boolean(p.url);
}

function bootstrap(): void {
  const root = document.getElementById('app');
  if (!root) return;

  render(root);
  initMagneticPointer();
  initReveals();

  const canvas = document.getElementById('monolith-canvas') as HTMLCanvasElement;
  const telemetryEl = document.getElementById('engine-telemetry');
  const progressEl = document.getElementById('scroll-progress');
  const modal = document.getElementById('modal') as HTMLElement;
  const sheet = modal.querySelector('.modal-sheet') as HTMLElement;

  const engine = new ParticleMonolithEngine(canvas, (stats) => {
    if (telemetryEl) {
      telemetryEl.textContent = `${stats.count.toLocaleString('en-US')} pts · ${stats.renderer} · ${stats.fps} fps`;
    }
  });
  const shellEl = document.querySelector<HTMLElement>('.shell');

  type StageName = 'hero' | 'skills' | 'projects' | 'contact';
  let activeStage: StageName = 'hero';
  let modalOpen = false;
  let lastFocused: HTMLElement | null = null;

  const applyStageFrame = (stage: StageName) => {
    const narrow = window.innerWidth < 900;
    if (modalOpen) {
      if (narrow) engine.setFrame(0, 0.34, 0.62);
      else engine.setFrame(-0.34, 0, 0.92);
      return;
    }
    if (stage === 'hero') {
      engine.setFrame(narrow ? 0 : 0.35, narrow ? -0.26 : 0, narrow ? 0.68 : 0.88);
    } else if (stage === 'skills') {
      engine.setFrame(narrow ? 0.24 : 0.44, 0, narrow ? 0.56 : 0.78);
    } else if (stage === 'projects') {
      engine.setFrame(narrow ? 0.22 : 0.44, 0, narrow ? 0.58 : 0.82);
    } else {
      engine.setFrame(0, -0.34, narrow ? 0.72 : 0.94);
    }
  };

  const stageDefaultManifold: Record<StageName, ManifoldId> = {
    hero: 'knot',
    skills: 'skill-ai',
    projects: 'project-mailgo',
    contact: 'horizon',
  };

  applyStageFrame('hero');

  // Scroll choreography: section morphs + hairline progress + scroll velocity warp
  let lastScrollY = window.scrollY;
  const updateScroll = () => {
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    const pct = Math.max(0, Math.min(1, window.scrollY / maxScroll));
    if (progressEl) progressEl.style.transform = `scaleX(${pct.toFixed(4)})`;

    const dy = window.scrollY - lastScrollY;
    lastScrollY = window.scrollY;
    engine.feedScrollVelocity(dy);
  };
  window.addEventListener('scroll', updateScroll, { passive: true });
  window.addEventListener('resize', () => applyStageFrame(activeStage), { passive: true });

  if ('IntersectionObserver' in window) {
    const sectionObserver = new IntersectionObserver(
      (entries) => {
        if (modalOpen) return;
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const stage = (entry.target as HTMLElement).dataset.stage as StageName | undefined;
          if (!stage || stage === activeStage) continue;
          activeStage = stage;
          applyStageFrame(stage);
          engine.morphTo(stageDefaultManifold[stage]);
        }
      },
      { rootMargin: '-35% 0px -35% 0px', threshold: 0 },
    );
    document.querySelectorAll<HTMLElement>('[data-stage]').forEach((sec) => {
      sectionObserver.observe(sec);
    });
  }

  // Hover/focus on Skills morphs the 18k-particle sculpture smoothly
  const skillBtns = document.querySelectorAll<HTMLButtonElement>('[data-skill-manifold]');
  skillBtns.forEach((btn) => {
    const activate = () => {
      if (modalOpen) return;
      const m = btn.dataset.skillManifold as ManifoldId | undefined;
      if (m) engine.morphTo(m);
      skillBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
    };
    btn.addEventListener('pointerenter', activate);
    btn.addEventListener('focus', activate);
    btn.addEventListener('click', activate);
  });

  // Hover/focus on Projects morphs the 18k-particle sculpture smoothly
  const projectItems = document.querySelectorAll<HTMLElement>('[data-project-manifold]');
  projectItems.forEach((item) => {
    const activate = () => {
      if (modalOpen) return;
      const m = item.dataset.projectManifold as ManifoldId | undefined;
      if (m) engine.morphTo(m);
      projectItems.forEach((it) => it.classList.toggle('is-active', it === item));
    };
    item.addEventListener('pointerenter', activate);
    item.addEventListener('focusin', activate);
  });

  // Direct 3D drag-to-orbit on empty space or modal orbit zone + click shockwave
  let dragging = false;
  let moved = false;
  let startX = 0;
  let startY = 0;
  let lastX = 0;
  let lastY = 0;

  window.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const t = e.target as HTMLElement | null;
    if (t?.closest('a, button, .modal-sheet, .header')) return;
    dragging = true;
    moved = false;
    startX = e.clientX;
    startY = e.clientY;
    lastX = e.clientX;
    lastY = e.clientY;
  });

  window.addEventListener(
    'pointermove',
    (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      if (Math.hypot(e.clientX - startX, e.clientY - startY) > 4) moved = true;
      lastX = e.clientX;
      lastY = e.clientY;
      engine.addOrbitDelta(dx, dy);
    },
    { passive: true },
  );

  window.addEventListener('pointerup', (e) => {
    if (!dragging) return;
    dragging = false;
    if (!moved) engine.triggerPulse(e.clientX, e.clientY);
  });

  window.addEventListener('pointercancel', () => {
    dragging = false;
  });

  // Project Modal (glides the live WebGL sculpture into specimen spotlight)
  const openModal = (id: string) => {
    const project = PROJECTS.find((p) => p.id === id);
    if (!project) return;
    lastFocused = document.activeElement as HTMLElement | null;
    fillModal(project);
    modalOpen = true;
    modal.hidden = false;
    document.documentElement.setAttribute('data-modal', 'open');
    if (shellEl) shellEl.inert = true;
    document.body.style.overflow = 'hidden';
    engine.morphTo(project.manifold);
    applyStageFrame(activeStage);
    sheet.focus();
  };

  const closeModal = () => {
    if (modal.hidden) return;
    modalOpen = false;
    modal.hidden = true;
    document.documentElement.removeAttribute('data-modal');
    if (shellEl) shellEl.inert = false;
    document.body.style.overflow = '';
    applyStageFrame(activeStage);
    lastFocused?.focus();
    lastFocused = null;
  };

  document.querySelectorAll<HTMLButtonElement>('[data-project-id]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.projectId;
      if (id) openModal(id);
    });
  });

  document.getElementById('modal-close')?.addEventListener('click', closeModal);
  modal.addEventListener('click', (e) => {
    if (e.target === modal && !moved) closeModal();
  });

  // Keyboard: modal focus trap + hidden Spacebar particle dispersion
  window.addEventListener('keydown', (e) => {
    if (!modal.hidden) {
      if (e.key === 'Escape') {
        closeModal();
      } else if (e.key === 'Tab') {
        const focusables = Array.from(
          sheet.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'),
        );
        if (focusables.length === 0) {
          e.preventDefault();
          sheet.focus();
          return;
        }
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (!sheet.contains(document.activeElement)) {
          e.preventDefault();
          (e.shiftKey ? last : first).focus();
        } else if (e.shiftKey && (document.activeElement === first || document.activeElement === sheet)) {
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
    const active = document.activeElement as HTMLElement | null;
    if (e.code === 'Space' && !active?.matches('a, button, input, textarea')) {
      e.preventDefault();
      engine.setScatter(true);
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') engine.setScatter(false);
  });

  window.addEventListener('blur', () => {
    engine.setScatter(false);
  });

  // Inline email copy feedback
  const copyBtn = document.getElementById('copy-email');
  const copyStatus = document.getElementById('copy-status');
  let copyTimer = 0;
  copyBtn?.addEventListener('click', async () => {
    const showResult = (label: string, status: string) => {
      copyBtn.textContent = label;
      if (copyStatus) copyStatus.textContent = status;
      window.clearTimeout(copyTimer);
      copyTimer = window.setTimeout(() => {
        copyBtn.textContent = 'Copy';
        if (copyStatus) copyStatus.textContent = '';
      }, 2000);
    };
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      showResult('Copied', 'Email address copied');
    } catch {
      showResult('Failed', 'Unable to copy automatically');
    }
  });
}

bootstrap();
