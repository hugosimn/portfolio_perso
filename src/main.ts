import './style.css';
import { PROFILE, PROJECTS, SKILLS, type Project } from './data/content';
import { DotCloudCanvas } from './dotCloud';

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
      <div class="skill-row reveal">
        <span class="skill-idx">${escapeHtml(s.index)}</span>
        <span class="skill-name">${escapeHtml(s.name)}</span>
        <span class="skill-scope">${escapeHtml(s.scope)}</span>
      </div>
    `,
  ).join('');

  const projectsHtml = PROJECTS.map(
    (p) => `
      <article class="project-card reveal">
        <div class="project-media">
          <canvas
            class="cloud-canvas"
            data-cloud="${escapeHtml(p.cloud)}"
            aria-hidden="true"
          ></canvas>
          <span class="project-index-mark" aria-hidden="true">${escapeHtml(p.index)}</span>
        </div>
        <div class="project-meta">
          <h3 class="project-title">
            <button type="button" class="project-hit" data-project-id="${escapeHtml(p.id)}">${escapeHtml(p.title)}</button>
          </h3>
          <span class="project-info">${escapeHtml(p.category)} · ${escapeHtml(p.year)}</span>
        </div>
      </article>
    `,
  ).join('');

  root.innerHTML = `
    <div class="ambient-light" aria-hidden="true"></div>
    <div class="pointer-dot" id="pointer-dot" aria-hidden="true"></div>

    <div class="shell">
      <header class="header">
        <div class="container header-inner">
          <a href="#top" class="wordmark">
            <span class="wordmark-dot" aria-hidden="true"></span>
            <span>${escapeHtml(PROFILE.name)}</span>
          </a>
          <nav class="nav" aria-label="Navigation">
            <a href="#competences">Compétences</a>
            <a href="#projets">Projets</a>
            <a href="#contact">Contact</a>
          </nav>
        </div>
      </header>

      <main id="main">
        <section id="top" class="hero">
          <div class="container hero-grid">
            <div>
              <h1 class="hero-name">${escapeHtml(PROFILE.name)}</h1>
              <p class="hero-line">${escapeHtml(PROFILE.line)}</p>
            </div>
            <div class="hero-cloud-wrap">
              <canvas
                class="cloud-canvas"
                id="hero-cloud"
                aria-hidden="true"
              ></canvas>
            </div>
          </div>
        </section>

        <section id="competences" class="section">
          <div class="container">
            <h2 class="section-label">Compétences</h2>
            <div class="skills-list">${skillsHtml}</div>
          </div>
        </section>

        <section id="projets" class="section">
          <div class="container">
            <h2 class="section-label">Projets</h2>
            <div class="projects-grid">${projectsHtml}</div>
          </div>
        </section>

        <section id="contact" class="section contact">
          <div class="container">
            <h2 class="section-label">Contact</h2>
            <div class="contact-email-wrap">
              <a class="contact-email" href="mailto:${escapeHtml(PROFILE.email)}">${escapeHtml(PROFILE.email)}</a>
              <button type="button" class="copy-btn" id="copy-email">Copier</button>
              <span class="sr-only" id="copy-status" aria-live="polite"></span>
            </div>
            <div class="contact-links">
              <a href="${escapeHtml(PROFILE.github)}" target="_blank" rel="noopener noreferrer">GitHub ↗</a>
              <a href="${escapeHtml(PROFILE.linkedin)}" target="_blank" rel="noopener noreferrer">LinkedIn ↗</a>
            </div>
          </div>
        </section>
      </main>

      <footer class="footer">
        <div class="container footer-inner">
          <span>${escapeHtml(PROFILE.name)}</span>
          <span>${new Date().getFullYear()}</span>
        </div>
      </footer>
    </div>

    <div class="modal-backdrop" id="modal" hidden>
      <div class="modal-sheet" role="dialog" aria-modal="true" aria-labelledby="modal-title" tabindex="-1">
        <div class="modal-media">
          <canvas class="cloud-canvas" id="modal-cloud" aria-hidden="true"></canvas>
        </div>
        <div class="modal-body">
          <div class="modal-top">
            <div>
              <p class="modal-kicker" id="modal-kicker"></p>
              <h2 class="modal-title" id="modal-title"></h2>
            </div>
            <button type="button" class="modal-close" id="modal-close" aria-label="Fermer">${ICON_CLOSE}</button>
          </div>
          <p class="modal-summary" id="modal-summary"></p>
          <div class="modal-foot">
            <span class="modal-stack" id="modal-stack"></span>
            <a id="modal-link" class="modal-link" href="#" target="_blank" rel="noopener noreferrer">Voir ↗</a>
          </div>
        </div>
      </div>
    </div>
  `;
}

function initAmbientPointer(): void {
  const reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)');
  const fineMq = window.matchMedia('(pointer: fine)');
  const dot = document.getElementById('pointer-dot');

  let tx = window.innerWidth * 0.5;
  let ty = window.innerHeight * 0.3;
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
    dx += (tx - dx) * 0.18;
    dy += (ty - dy) * 0.18;
    if (dot) dot.style.transform = `translate3d(${dx.toFixed(1)}px, ${dy.toFixed(1)}px, 0)`;
    if (Math.abs(tx - dx) < 0.1 && Math.abs(ty - dy) < 0.1) {
      rafId = 0;
      return;
    }
    rafId = window.requestAnimationFrame(tick);
  };

  const onMove = (e: PointerEvent) => {
    if (!isEnabled() || e.pointerType !== 'mouse') {
      hideDot();
      stopLoop();
      return;
    }
    tx = e.clientX;
    ty = e.clientY;
    document.documentElement.style.setProperty('--mx', `${tx}px`);
    document.documentElement.style.setProperty('--my', `${ty}px`);
    if (dot) {
      dot.style.opacity = '1';
      const interactive = Boolean((e.target as HTMLElement | null)?.closest('a, button'));
      dot.classList.toggle('is-hover', interactive);
    }
    if (rafId === 0) rafId = window.requestAnimationFrame(tick);
  };

  const onModeChange = () => {
    if (!isEnabled()) {
      stopLoop();
      hideDot();
    }
  };

  const onResize = () => {
    tx = Math.min(tx, window.innerWidth);
    ty = Math.min(ty, window.innerHeight);
    dx = tx;
    dy = ty;
    hideDot();
    stopLoop();
  };

  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('resize', onResize, { passive: true });
  document.addEventListener('mouseleave', hideDot);
  reducedMq.addEventListener('change', onModeChange);
  fineMq.addEventListener('change', onModeChange);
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
    { threshold: 0.12 },
  );
  items.forEach((el) => io.observe(el));
}

function fillModal(p: Project): void {
  const kicker = document.getElementById('modal-kicker');
  const title = document.getElementById('modal-title');
  const summary = document.getElementById('modal-summary');
  const stack = document.getElementById('modal-stack');
  const link = document.getElementById('modal-link') as HTMLAnchorElement | null;

  if (kicker) kicker.textContent = `${p.index} · ${p.category} · ${p.year}`;
  if (title) title.textContent = p.title;
  if (summary) summary.textContent = p.summary;
  if (stack) stack.textContent = p.stack.join(' · ');
  if (link) link.href = p.url;
}

function bootstrap(): void {
  const root = document.getElementById('app');
  if (!root) return;

  render(root);
  initAmbientPointer();
  initReveals();

  // Mount live procedural 3D dot-cloud sculptures
  const heroCanvas = document.getElementById('hero-cloud') as HTMLCanvasElement | null;
  if (heroCanvas) new DotCloudCanvas(heroCanvas, 'torus', true);

  document.querySelectorAll<HTMLCanvasElement>('[data-cloud]').forEach((canvas) => {
    const kind = canvas.dataset.cloud as Project['cloud'];
    new DotCloudCanvas(canvas, kind, false);
  });

  const modal = document.getElementById('modal') as HTMLElement;
  const sheet = modal.querySelector('.modal-sheet') as HTMLElement;
  const modalCanvas = document.getElementById('modal-cloud') as HTMLCanvasElement;
  let modalCloud: DotCloudCanvas | null = null;
  let lastFocused: HTMLElement | null = null;

  const openModal = (id: string) => {
    const project = PROJECTS.find((p) => p.id === id);
    if (!project) return;
    lastFocused = document.activeElement as HTMLElement | null;
    fillModal(project);
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    if (!modalCloud) {
      modalCloud = new DotCloudCanvas(modalCanvas, project.cloud, false);
    } else {
      modalCloud.setKind(project.cloud);
    }
    sheet.focus();
  };

  const closeModal = () => {
    if (modal.hidden) return;
    modal.hidden = true;
    document.body.style.overflow = '';
    modalCloud?.destroy();
    modalCloud = null;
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
    if (e.target === modal) closeModal();
  });

  window.addEventListener('keydown', (e) => {
    if (modal.hidden) return;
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
        copyBtn.textContent = 'Copier';
        if (copyStatus) copyStatus.textContent = '';
      }, 2000);
    };
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      showResult('Copié', 'Adresse e-mail copiée');
    } catch {
      showResult('Échec', 'Impossible de copier automatiquement');
    }
  });
}

bootstrap();
