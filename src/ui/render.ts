import { PRINCIPLES, PROFILE, PROJECTS, SKILLS, type ProjectItem } from '../data/profile';

const ICON_SOUND_OFF = `
<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
  <line x1="23" y1="9" x2="17" y2="15"></line>
  <line x1="17" y1="9" x2="23" y2="15"></line>
</svg>`;

const ICON_SOUND_ON = `
<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
  <path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path>
  <path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path>
</svg>`;

const ICON_XRAY = `
<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <rect x="3" y="3" width="18" height="18" rx="2"></rect>
  <path d="M3 9h18M9 21V9"></path>
</svg>`;

const ICON_GRAVITY = `
<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <line x1="12" y1="3" x2="12" y2="15"></line>
  <polyline points="7 10 12 15 17 10"></polyline>
  <line x1="5" y1="20" x2="19" y2="20"></line>
</svg>`;

const ICON_RESET = `
<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d="M3 12a9 9 0 1 0 3-6.7L3 8"></path>
  <path d="M3 3v5h5"></path>
</svg>`;

const ICON_ARROW = `
<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <line x1="5" y1="12" x2="19" y2="12"></line>
  <polyline points="12 5 19 12 12 19"></polyline>
</svg>`;

const ICON_CLOSE = `
<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <line x1="18" y1="6" x2="6" y2="18"></line>
  <line x1="6" y1="6" x2="18" y2="18"></line>
</svg>`;

const ICON_EXTERNAL = `
<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  <path d="M7 17 17 7"></path>
  <polyline points="8 7 17 7 17 16"></polyline>
</svg>`;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function getSoundIcon(enabled: boolean): string {
  return enabled ? ICON_SOUND_ON : ICON_SOUND_OFF;
}

export function renderApp(root: HTMLElement): void {
  const skillsHtml = SKILLS.map(
    (s) => `
      <button
        type="button"
        class="skill-chip ${s.category === 'core' ? 'is-core' : ''}"
        data-skill-id="${escapeHtml(s.id)}"
        data-skill-detail="${escapeHtml(s.detail)}"
        data-skill-label="${escapeHtml(s.label)}"
        data-cursor="DRAG"
      >
        ${escapeHtml(s.label)}
      </button>
    `,
  ).join('');

  const projectsHtml = PROJECTS.map(
    (p) => `
      <button
        type="button"
        class="project-card"
        data-project-id="${escapeHtml(p.id)}"
        data-cursor="OPEN"
      >
        <div class="card-top">
          <span class="card-index">[${escapeHtml(p.index)}] · ${escapeHtml(p.year)}</span>
          <span class="card-badge">${p.placeholder ? 'Template éditable' : escapeHtml(p.kind)}</span>
        </div>
        <h3 class="card-title" data-scramble>${escapeHtml(p.title)}</h3>
        <p class="card-subtitle">${escapeHtml(p.subtitle)}</p>
        <p class="card-summary">${escapeHtml(p.summary)}</p>
        <div class="card-footer">
          <div class="stack-tags">
            ${p.stack.map((t) => `<span class="stack-tag">${escapeHtml(t)}</span>`).join('')}
          </div>
          <span class="card-arrow">Inspecter ${ICON_ARROW}</span>
        </div>
      </button>
    `,
  ).join('');

  const principlesHtml = PRINCIPLES.map(
    (item) => `
      <article class="principle-card">
        <p class="principle-code">// ${escapeHtml(item.code)}</p>
        <h3>${escapeHtml(item.title)}</h3>
        <p>${escapeHtml(item.desc)}</p>
      </article>
    `,
  ).join('');

  root.innerHTML = `
    <canvas id="fx-canvas" aria-hidden="true"></canvas>
    <div class="lab-grid-overlay" aria-hidden="true"></div>
    <div class="noise-vignette" aria-hidden="true"></div>

    <div class="app-shell">
      <header class="hud">
        <div class="hud-inner">
          <a href="#top" class="brand" data-cursor="HOME">
            <span class="brand-dot" aria-hidden="true"></span>
            <span data-scramble>${escapeHtml(PROFILE.handle)}</span>
          </a>

          <div class="mode-switch" role="group" aria-label="Comparer les deux directions visuelles">
            <button type="button" class="mode-btn" data-mode="lab" aria-pressed="true" data-cursor="LAB">
              01 · Lab
            </button>
            <button type="button" class="mode-btn" data-mode="webgl" aria-pressed="false" data-cursor="GPU">
              02 · WebGL
            </button>
          </div>

          <div class="hud-actions">
            <div class="hud-telemetry" aria-live="off">
              <span id="telemetry-engine">CANVAS-2D</span>
              <span id="telemetry-coords">X:0000 Y:0000</span>
              <span id="telemetry-fps">60 FPS</span>
            </div>

            <button
              type="button"
              id="btn-xray"
              class="icon-btn"
              aria-pressed="false"
              aria-label="Mode X-Ray blueprint"
              title="X-Ray (touche X)"
              data-cursor="X-RAY"
            >
              ${ICON_XRAY}
              <span class="btn-label">X-Ray</span>
            </button>

            <button
              type="button"
              id="btn-sound"
              class="icon-btn"
              aria-pressed="false"
              aria-label="Effets sonores synthétisés"
              title="Audio opt-in (touche M)"
              data-cursor="SFX"
            >
              <span id="sound-icon-slot">${ICON_SOUND_OFF}</span>
              <span class="btn-label" id="sound-label">SFX Off</span>
            </button>
          </div>
        </div>
      </header>

      <main id="main">
        <section id="top" class="hero" data-xray-tag="SECTION: HERO">
          <div>
            <p class="hero-kicker">
              <span class="pulse" aria-hidden="true"></span>
              <span data-scramble>${escapeHtml(PROFILE.availability)}</span>
            </p>
            <h1 class="hero-title" id="hero-title">
              Systèmes IA<span class="accent-mark">.</span><br />
              Perf &amp; Automation<span class="accent-mark">_</span>
            </h1>
            <p class="hero-lead">${escapeHtml(PROFILE.tagline)} ${escapeHtml(PROFILE.bio)}</p>
            <div class="hero-cta-row">
              <a href="#projects" class="btn btn-primary" data-cursor="VIEW">
                Voir les projets ${ICON_ARROW}
              </a>
              <button
                type="button"
                id="btn-hero-gravity"
                class="btn btn-ghost"
                data-cursor="DROP"
              >
                ${ICON_GRAVITY} Tester la gravité
              </button>
              <a href="#contact" class="btn btn-ghost" data-cursor="PING">
                Contact
              </a>
            </div>
          </div>

          <aside class="hero-panel" aria-label="Fiche technique rapide">
            <div class="panel-head">
              <span>SYS.PROFILE</span>
              <span id="panel-mode-badge">MODE: LAB</span>
            </div>
            <dl class="kv-list">
              <div class="kv-row">
                <dt>Focus</dt>
                <dd>IA · Automation</dd>
              </div>
              <div class="kv-row">
                <dt>Core</dt>
                <dd>Python · Rust · SQL</dd>
              </div>
              <div class="kv-row">
                <dt>Front</dt>
                <dd>React · TypeScript</dd>
              </div>
              <div class="kv-row">
                <dt>Localisation</dt>
                <dd>${escapeHtml(PROFILE.location)}</dd>
              </div>
              <div class="kv-row">
                <dt>Runtime</dt>
                <dd>0 dep · Pure TS</dd>
              </div>
            </dl>
            <div class="hint-strip" aria-label="Raccourcis clavier disponibles">
              <span><kbd class="kbd">1</kbd>/<kbd class="kbd">2</kbd> Mode</span>
              <span><kbd class="kbd">G</kbd> Gravité</span>
              <span><kbd class="kbd">X</kbd> X-Ray</span>
              <span><kbd class="kbd">M</kbd> Son</span>
            </div>
          </aside>
        </section>

        <section id="stack" class="section" data-xray-tag="SECTION: PHYSICS_STACK">
          <div class="section-head">
            <div>
              <p class="section-label">01 · Stack interactive</p>
              <h2 class="section-title" data-scramble>Attrape, lance ou fais tomber ma stack.</h2>
            </div>
            <p class="section-note">
              Glisse n’importe quel bloc ou déclenche la gravité pour tester la physique temps réel.
              Un clic n’importe où sur le fond envoie aussi une onde de choc.
            </p>
          </div>

          <div class="playground-bar">
            <span class="playground-hint" id="physics-status">
              Mode grille · cliquez-glissez un bloc ou pressez G
            </span>
            <div class="playground-controls">
              <button
                type="button"
                id="btn-gravity"
                class="icon-btn"
                aria-pressed="false"
                data-cursor="DROP"
              >
                ${ICON_GRAVITY}
                <span>Gravité</span>
              </button>
              <button
                type="button"
                id="btn-reset-chips"
                class="icon-btn"
                data-cursor="RESET"
              >
                ${ICON_RESET}
                <span>Reset</span>
              </button>
            </div>
          </div>

          <div class="chips-stage" id="chips-stage" aria-label="Compétences interactives">
            ${skillsHtml}
          </div>
          <p class="skill-tooltip" id="skill-tooltip" aria-live="polite">
            Survole ou sélectionne une techno pour voir comment je l’utilise.
          </p>
        </section>

        <section id="projects" class="section" data-xray-tag="SECTION: PROJECTS">
          <div class="section-head">
            <div>
              <p class="section-label">02 · Réalisations</p>
              <h2 class="section-title" data-scramble>Architectures sélectionnées</h2>
            </div>
            <p class="section-note">
              Fiches prêtes à être remplacées dans <code>src/data/profile.ts</code> par tes vrais projets et métriques.
            </p>
          </div>
          <div class="projects-grid">
            ${projectsHtml}
          </div>
        </section>

        <section id="approach" class="section" data-xray-tag="SECTION: PRINCIPLES">
          <div class="section-head">
            <div>
              <p class="section-label">03 · Approche</p>
              <h2 class="section-title" data-scramble>Du prototype au système blindé</h2>
            </div>
          </div>
          <div class="principles-grid">
            ${principlesHtml}
          </div>
        </section>

        <section id="contact" class="section" data-xray-tag="SECTION: CONTACT">
          <div class="contact-box">
            <div>
              <p class="section-label">04 · Contact</p>
              <h2>Construisons quelque chose de rapide.</h2>
              <p>
                Dispo pour échanger sur de l’IA appliquée, de l’automatisation, des outils Rust ou une interface sur-mesure.
              </p>
            </div>
            <div class="contact-actions">
              <a href="mailto:${escapeHtml(PROFILE.email)}" class="btn btn-primary" data-cursor="MAIL">
                Envoyer un mail ${ICON_EXTERNAL}
              </a>
              <a
                href="${escapeHtml(PROFILE.githubUrl)}"
                target="_blank"
                rel="noopener noreferrer"
                class="btn btn-ghost"
                data-cursor="CODE"
              >
                GitHub ${ICON_EXTERNAL}
              </a>
              <a
                href="${escapeHtml(PROFILE.linkedinUrl)}"
                target="_blank"
                rel="noopener noreferrer"
                class="btn btn-ghost"
                data-cursor="LINK"
              >
                LinkedIn ${ICON_EXTERNAL}
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer class="footer">
        <div class="footer-inner">
          <span>${escapeHtml(PROFILE.handle)} · Vite + Vanilla TS + GLSL</span>
          <span>Indice secret : ↑ ↑ ↓ ↓ ← → ← → B A</span>
        </div>
      </footer>
    </div>

    <div class="modal-backdrop" id="project-modal" hidden>
      <div
        class="modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        tabindex="-1"
      >
        <div class="modal-head">
          <div>
            <p class="section-label" id="modal-meta"></p>
            <h2 class="modal-title" id="modal-title"></h2>
          </div>
          <button
            type="button"
            class="modal-close"
            id="modal-close"
            aria-label="Fermer la fiche projet"
            data-cursor="CLOSE"
          >
            ${ICON_CLOSE}
          </button>
        </div>
        <p id="modal-summary" style="color: var(--fg-muted); margin: 0;"></p>
        <div class="arch-box" id="modal-arch"></div>
        <ul class="modal-list" id="modal-highlights"></ul>
        <div class="modal-actions">
          <a
            id="modal-repo"
            href="#"
            target="_blank"
            rel="noopener noreferrer"
            class="btn btn-primary"
          >
            Voir le dépôt ${ICON_EXTERNAL}
          </a>
          <button type="button" class="btn btn-ghost" id="modal-close-secondary">
            Fermer
          </button>
        </div>
      </div>
    </div>

    <div class="toast" id="toast" role="status" aria-live="polite"></div>
  `;
}

export function fillProjectModal(project: ProjectItem): void {
  const meta = document.getElementById('modal-meta');
  const title = document.getElementById('modal-title');
  const summary = document.getElementById('modal-summary');
  const arch = document.getElementById('modal-arch');
  const highlights = document.getElementById('modal-highlights');
  const repo = document.getElementById('modal-repo') as HTMLAnchorElement | null;

  if (meta) meta.textContent = `[${project.index}] · ${project.subtitle} · ${project.year}`;
  if (title) title.textContent = project.title;
  if (summary) summary.textContent = project.summary;
  if (arch) arch.textContent = project.architecture;
  if (highlights) {
    highlights.replaceChildren(
      ...project.highlights.map((text) => {
        const li = document.createElement('li');
        li.textContent = text;
        return li;
      }),
    );
  }
  if (repo) repo.href = project.repoUrl;
}
