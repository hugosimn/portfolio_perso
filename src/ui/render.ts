import { TOTAL_SECRETS } from '../core/secrets';
import { highlightCode } from '../core/syntax';
import { DAG_SCENARIOS, DOSSIERS, PROFILE, SQL_PRESETS, type DossierItem } from '../data/lab';

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const ICON_PLAY = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="6 4 20 12 6 20 6 4"></polygon></svg>`;
const ICON_CLOSE = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>`;
const ICON_ARROW = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><line x1="5" y1="12" x2="19" y2="12"></line><polyline points="12 5 19 12 12 19"></polyline></svg>`;
const ICON_EXT = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M7 17 17 7"></path><polyline points="8 7 17 7 17 16"></polyline></svg>`;
const ICON_CMD = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M18 3a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3H6a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3V6a3 3 0 0 0-3-3 3 3 0 0 0-3 3 3 3 0 0 0 3 3h12a3 3 0 0 0 3-3 3 3 0 0 0-3-3z"></path></svg>`;
const ICON_LAYERS = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline></svg>`;
const ICON_SEARCH = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>`;
const ICON_SFX_OFF = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>`;
const ICON_SFX_ON = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.5 8.5a5 5 0 0 1 0 7"></path><path d="M19 5a10 10 0 0 1 0 14"></path></svg>`;

export function getSfxIcon(enabled: boolean): string {
  return enabled ? ICON_SFX_ON : ICON_SFX_OFF;
}

export function renderApp(root: HTMLElement): void {
  const scenarioButtons = DAG_SCENARIOS.map(
    (s, i) => `
      <button type="button" class="pill-btn" data-scenario-idx="${i}" aria-pressed="${i === 0}" data-cursor="RUN">
        ${escapeHtml(s.label)}
      </button>
    `,
  ).join('');

  const sqlPresetButtons = SQL_PRESETS.map(
    (p, i) => `
      <button type="button" class="pill-btn" data-sql-preset="${i}" data-cursor="EXEC">
        ${escapeHtml(p.label)}
      </button>
    `,
  ).join('');

  const dossierRows = DOSSIERS.map(
    (d) => `
      <button
        type="button"
        class="dossier-row"
        data-dossier-id="${escapeHtml(d.id)}"
        data-dossier-plate="${escapeHtml(d.plate)}"
        data-dossier-code="${escapeHtml(d.code)}"
        data-cursor="OPEN"
      >
        <span class="dr-code">${escapeHtml(d.code)}</span>
        <span class="dr-title">${escapeHtml(d.title)}</span>
        <span class="dr-disc">${escapeHtml(d.discipline)}</span>
        <span class="dr-metric">${escapeHtml(d.metric)}</span>
        <span class="dr-year">${escapeHtml(d.year)}</span>
        <span class="dr-arrow">${ICON_ARROW}</span>
      </button>
    `,
  ).join('');

  root.innerHTML = `
    <canvas id="pcb-canvas" aria-hidden="true"></canvas>
    <div class="grain-layer" aria-hidden="true"></div>
    <div class="crt-overlay" aria-hidden="true"></div>

    <!-- Live CAD drafting rulers -->
    <div class="ruler-top" aria-hidden="true">
      <div class="ruler-marker-x" id="ruler-x"></div>
      <span class="ruler-readout" id="ruler-readout">X:0000 Y:0000</span>
    </div>
    <div class="ruler-left" aria-hidden="true">
      <div class="ruler-marker-y" id="ruler-y"></div>
    </div>

    <div class="bench-shell" id="bench-shell">
      <header class="topbar">
        <div class="topbar-inner">
          <a href="#top" class="brand-mark" data-cursor="HOME">
            <span class="status-led" aria-hidden="true"></span>
            <span class="brand-id">${escapeHtml(PROFILE.id)}</span>
            <span class="brand-sep">/</span>
            <span class="brand-handle">${escapeHtml(PROFILE.handle)}</span>
          </a>

          <nav class="top-nav" aria-label="Navigation des instruments">
            <a href="#router" data-cursor="01">01 Routeur</a>
            <a href="#sql" data-cursor="02">02 SQL</a>
            <a href="#scope" data-cursor="03">03 Scope</a>
            <a href="#dossiers" data-cursor="04">04 Dossiers</a>
          </nav>

          <div class="topbar-controls">
            <button
              type="button"
              id="btn-surface"
              class="ctrl-btn"
              aria-label="Basculer entre Carbon et Paper Blueprint"
              data-cursor="SURFACE"
            >
              <span class="swatch-dot" aria-hidden="true"></span>
              <span id="surface-label">CARBON</span>
            </button>
            <button
              type="button"
              id="btn-cmd"
              class="ctrl-btn"
              aria-label="Ouvrir la palette de commandes"
              data-cursor="CMD"
            >
              ${ICON_CMD}
              <span class="hide-sm">⌘K</span>
            </button>
          </div>
        </div>
      </header>

      <main id="main" class="bench-main">
        <!-- ================= HERO ================= -->
        <section id="top" class="hero-stage" data-layer="0" data-layer-name="LAYER 00 · IDENTITY">
          <div class="hero-copy">
            <div class="spec-strip">
              <span class="spec-chip"><span class="led-sm"></span>${escapeHtml(PROFILE.status)}</span>
              <span class="spec-chip">${escapeHtml(PROFILE.location)}</span>
              <span class="spec-chip">0 RUNTIME DEP</span>
            </div>

            <h1 class="hero-headline">
              Machines qui<br />
              <em>pensent</em>, code<br />
              qui ne plie pas.
            </h1>

            <p class="hero-sub">
              Ingénierie <strong>IA</strong>, <strong>automation</strong>, <strong>Python</strong>,
              <strong>React</strong>, <strong>SQL</strong> &amp; <strong>Rust</strong>.
              Cette page n’est pas une brochure — chaque panneau ci-dessous exécute vraiment quelque chose.
            </p>

            <div class="hero-actions">
              <a href="#router" class="btn-solid" data-cursor="BOOT">
                ${ICON_PLAY} Lancer le banc
              </a>
              <button type="button" id="btn-hero-cmd" class="btn-wire" data-cursor="SHELL">
                Ouvrir le shell <kbd class="kbd">⌘K</kbd>
              </button>
            </div>
          </div>

          <figure class="plate-mount" id="hero-plate-mount" data-cursor="INSPECT">
            <div class="plate-frame">
              <img
                src="${escapeHtml(PROFILE.heroPlate)}"
                alt="Instrument aluminium anodisé noir avec molette orange signal, interrupteurs et pistes PCB cuivre"
                width="1200"
                height="900"
                fetchpriority="high"
              />
              <div class="plate-sheen" aria-hidden="true"></div>
              <div class="plate-crosshair plate-ch-tl" aria-hidden="true">+</div>
              <div class="plate-crosshair plate-ch-br" aria-hidden="true">+</div>
            </div>
            <figcaption class="plate-caption">
              <span>PLATE 00 · COMPUTE MODULE</span>
              <span id="hero-tilt-readout">TILT +0.0° / +0.0°</span>
            </figcaption>
          </figure>
        </section>

        <!-- ================= INSTRUMENT 01 : DAG ROUTER ================= -->
        <section id="router" class="rack-section" data-layer="1" data-layer-name="LAYER 01 · DAG_ROUTER">
          <div class="rack-head">
            <div>
              <p class="rack-index">INSTRUMENT 01 · IA / AUTOMATION / PYTHON</p>
              <h2 class="rack-title">Routeur Multi-Agents <em>exécutable</em></h2>
            </div>
            <p class="rack-note">
              Déplace les nœuds, choisis un scénario ou injecte une panne sur
              <strong>LLM ROUTER</strong> (double-clic ou bouton) pour voir la bascule automatique.
            </p>
          </div>

          <div class="rack-panel" id="router-widget">
            <div class="rack-toolbar">
              <div class="pill-group" role="group" aria-label="Scénarios de pipeline">
                ${scenarioButtons}
              </div>
              <div class="toolbar-right">
                <button type="button" class="btn-solid btn-sm" data-dag-run data-cursor="EXEC">
                  ${ICON_PLAY} Run
                </button>
                <button type="button" class="btn-wire btn-sm btn-danger" data-dag-fault aria-pressed="false" data-cursor="FAULT">
                  Simuler panne
                </button>
                <button type="button" class="btn-wire btn-sm" data-dag-reset data-cursor="RESET">
                  Reset
                </button>
              </div>
            </div>

            <div class="dag-layout">
              <div class="dag-stage" data-dag-stage aria-label="Graphe de routage interactif">
                <svg class="dag-svg" data-dag-svg aria-hidden="true"></svg>
              </div>

              <aside class="dag-side">
                <div class="knob-module">
                  <div class="knob-ring">
                    <button
                      type="button"
                      class="rotary-knob"
                      data-dag-knob
                      aria-label="Régler la température du routeur"
                      data-cursor="DRAG ↕"
                    >
                      <span class="knob-notch" aria-hidden="true"></span>
                    </button>
                  </div>
                  <div class="knob-info">
                    <span class="meter-label">TEMPERATURE</span>
                    <span class="meter-value" data-dag-temp>0.30</span>
                    <span class="knob-tip">glisse ↑↓</span>
                  </div>
                </div>

                <div class="meter-grid">
                  <div class="meter-cell">
                    <span class="meter-label">LATENCE SIM.</span>
                    <span class="meter-value" data-dag-latency>— ms</span>
                  </div>
                  <div class="meter-cell">
                    <span class="meter-label">COÛT EST.</span>
                    <span class="meter-value" data-dag-cost>$0.0000</span>
                  </div>
                </div>

                <div class="dag-log" data-dag-log aria-live="polite"></div>
              </aside>
            </div>
          </div>
        </section>

        <!-- ================= INSTRUMENT 02 : LIVE SQL ================= -->
        <section id="sql" class="rack-section" data-layer="2" data-layer-name="LAYER 02 · SQL_ENGINE">
          <div class="rack-head">
            <div>
              <p class="rack-index">INSTRUMENT 02 · SQL / RUST / DATA</p>
              <h2 class="rack-title">Console SQL <em>locale</em> &amp; plan d’exécution</h2>
            </div>
            <p class="rack-note">
              Vrai mini-parseur TypeScript exécuté dans ton navigateur (<code>SELECT</code>, <code>WHERE</code>,
              <code>GROUP BY</code>, <code>ORDER BY</code>, <code>EXPLAIN ANALYZE</code>).
              Une table cachée existe — tape <code>SELECT * FROM secrets;</code>
            </p>
          </div>

          <div class="rack-panel" id="sql-widget">
            <div class="rack-toolbar">
              <div class="pill-group" role="group" aria-label="Requêtes SQL prêtes">
                ${sqlPresetButtons}
              </div>
              <button type="button" class="btn-solid btn-sm" data-sql-run data-cursor="EXEC">
                ${ICON_PLAY} Exécuter
              </button>
            </div>

            <div class="sql-editor-wrap">
              <label for="sql-input" class="sql-prompt">bench=#</label>
              <textarea
                id="sql-input"
                data-sql-input
                class="sql-input"
                rows="2"
                spellcheck="false"
                aria-label="Requête SQL interactive"
              ></textarea>
            </div>

            <div class="sql-meta-bar">
              <span class="sql-status is-ok" data-sql-status>Prêt</span>
              <span class="sql-hint">⌘/Ctrl + Enter pour lancer</span>
            </div>

            <div class="sql-split">
              <div class="sql-output" data-sql-output></div>
              <div class="sql-plan" data-sql-plan></div>
            </div>
          </div>
        </section>

        <!-- ================= INSTRUMENT 03 : OSCILLOSCOPE ================= -->
        <section id="scope" class="rack-section" data-layer="3" data-layer-name="LAYER 03 · CRT_SCOPE">
          <div class="rack-head">
            <div>
              <p class="rack-index">INSTRUMENT 03 · TÉLÉMÉTRIE / WEB AUDIO</p>
              <h2 class="rack-title">Oscilloscope phosphore <em>couplé au banc</em></h2>
            </div>
            <p class="rack-note">
              Réagit à la vitesse de ta souris, aux paquets du routeur et aux requêtes SQL.
              Tourne les potards ou passe en courbe de Lissajous.
            </p>
          </div>

          <div class="rack-panel scope-rack">
            <div class="scope-screen-wrap">
              <canvas id="scope-canvas" aria-label="Oscilloscope temps réel"></canvas>
              <div class="scope-hud-tl" id="scope-mode-tag">CH1 · TIME-DOMAIN</div>
              <div class="scope-hud-br">LIVE SIGNAL</div>
            </div>

            <div class="scope-controls">
              <div class="pill-group" role="group" aria-label="Mode oscilloscope">
                <button type="button" class="pill-btn" data-scope-mode="scope" aria-pressed="true">SCOPE</button>
                <button type="button" class="pill-btn" data-scope-mode="lissajous" aria-pressed="false">LISSAJOUS</button>
                <button type="button" class="pill-btn" data-scope-mode="fft" aria-pressed="false">FFT</button>
                <button type="button" class="btn-wire btn-sm" id="btn-scope-freeze" aria-pressed="false">Freeze</button>
              </div>

              <div class="slider-bank">
                <label class="fader">
                  <span>TIME/DIV <strong id="val-time">1.0×</strong></span>
                  <input type="range" id="scope-time" min="0.4" max="2.4" step="0.1" value="1.0" />
                </label>
                <label class="fader">
                  <span>GAIN <strong id="val-gain">1.0×</strong></span>
                  <input type="range" id="scope-gain" min="0.4" max="1.8" step="0.1" value="1.0" />
                </label>
                <label class="fader">
                  <span>PERSIST <strong id="val-decay">0.22</strong></span>
                  <input type="range" id="scope-decay" min="0.08" max="0.55" step="0.02" value="0.22" />
                </label>
              </div>
            </div>
          </div>
        </section>

        <!-- ================= ARCHIVE : DOSSIER LEDGER ================= -->
        <section id="dossiers" class="rack-section" data-layer="4" data-layer-name="LAYER 04 · ARCHIVE">
          <div class="rack-head">
            <div>
              <p class="rack-index">ARCHIVE · DOSSIERS TECHNIQUES</p>
              <h2 class="rack-title">Planches &amp; <em>études de cas</em></h2>
            </div>
            <p class="rack-note">
              Survole une ligne pour révéler sa planche photo. Clique pour ouvrir le dossier complet
              avec extraits Python, Rust, SQL &amp; TS. Contenu éditable dans <code>src/data/lab.ts</code>.
            </p>
          </div>

          <div class="dossier-ledger" id="dossier-ledger">
            <div class="dossier-head-row" aria-hidden="true">
              <span>CODE</span>
              <span>TITRE</span>
              <span>DISCIPLINE</span>
              <span>FOCUS</span>
              <span>ANNÉE</span>
              <span></span>
            </div>
            ${dossierRows}
          </div>
        </section>

        <!-- ================= CONTACT ================= -->
        <section id="contact" class="rack-section contact-section" data-layer="5" data-layer-name="LAYER 05 · LINK">
          <div class="contact-card">
            <div>
              <p class="rack-index">TRANSMISSION · DIRECT LINE</p>
              <h2 class="contact-title">Un système critique à <em>construire</em> ?</h2>
              <p class="contact-sub">
                Agents IA fiables, automatisations costaudes, outils Rust/SQL rapides ou UI d’ingénierie qui marquent.
              </p>
            </div>
            <div class="contact-links">
              <a href="mailto:${escapeHtml(PROFILE.email)}" class="btn-solid" data-cursor="MAIL">
                ${escapeHtml(PROFILE.email)} ${ICON_EXT}
              </a>
              <a
                href="${escapeHtml(PROFILE.githubUrl)}"
                target="_blank"
                rel="noopener noreferrer"
                class="btn-wire"
                data-cursor="CODE"
              >
                GitHub ${ICON_EXT}
              </a>
              <a
                href="${escapeHtml(PROFILE.linkedinUrl)}"
                target="_blank"
                rel="noopener noreferrer"
                class="btn-wire"
                data-cursor="LINK"
              >
                LinkedIn ${ICON_EXT}
              </a>
            </div>
          </div>
        </section>
      </main>

      <footer class="bench-footer">
        <span>${escapeHtml(PROFILE.id)} · ${escapeHtml(PROFILE.handle)} · Pure TS + Canvas 2D + Web Audio</span>
        <span>Indice : <code>SELECT * FROM secrets;</code> · Konami code · touches <code>L</code> / <code>X</code> / <code>⌘K</code></span>
      </footer>
    </div>

    <!-- Floating hover preview plate for Dossier ledger -->
    <div class="hover-plate-preview" id="hover-plate" aria-hidden="true" hidden>
      <img id="hover-plate-img" src="" alt="" />
      <span id="hover-plate-code"></span>
    </div>

    <!-- Compact Hardware Dock -->
    <div class="hw-dock" role="toolbar" aria-label="Outils rapides du laboratoire">
      <button type="button" class="dock-btn" id="dock-cmd" aria-label="Ouvrir la palette ⌘K" data-cursor="SHELL">
        ${ICON_CMD}<span>⌘K</span>
      </button>
      <button type="button" class="dock-btn" id="dock-loupe" aria-pressed="false" aria-label="Loupe d'inspection optique" data-cursor="LOUPE">
        ${ICON_SEARCH}<span>Loupe</span>
      </button>
      <button type="button" class="dock-btn" id="dock-exploded" aria-pressed="false" aria-label="Vue éclatée 3D CAD" data-cursor="3D CAD">
        ${ICON_LAYERS}<span>3D</span>
      </button>
      <button type="button" class="dock-btn" id="dock-sfx" aria-pressed="false" aria-label="Effets sonores synthétisés" data-cursor="AUDIO">
        <span id="dock-sfx-icon">${ICON_SFX_OFF}</span><span id="dock-sfx-label">SFX</span>
      </button>
      <button type="button" class="dock-secrets" id="dock-secrets" aria-label="Progression des secrets découverts" data-cursor="HINT">
        <span class="led-sm"></span>
        <span id="secrets-count">0/${TOTAL_SECRETS}</span>
      </button>
    </div>

    <!-- Dossier Tear-Sheet Drawer -->
    <div class="drawer-backdrop" id="dossier-drawer" hidden>
      <aside class="drawer-panel" role="dialog" aria-modal="true" aria-labelledby="drawer-title" tabindex="-1">
        <div class="drawer-head">
          <div>
            <p class="rack-index" id="drawer-meta"></p>
            <h2 class="drawer-title" id="drawer-title"></h2>
          </div>
          <button type="button" class="drawer-close" id="drawer-close" aria-label="Fermer le dossier" data-cursor="CLOSE">
            ${ICON_CLOSE}
          </button>
        </div>

        <figure class="drawer-plate">
          <img id="drawer-img" src="" alt="" />
        </figure>

        <p class="drawer-brief" id="drawer-brief"></p>

        <div class="drawer-pipeline" id="drawer-pipeline"></div>

        <div class="drawer-section">
          <p class="rack-index">DÉCISIONS D’ARCHITECTURE</p>
          <ul class="drawer-list" id="drawer-decisions"></ul>
        </div>

        <div class="drawer-section" id="drawer-code-section">
          <div class="code-tabs" id="drawer-code-tabs" role="tablist"></div>
          <div class="code-frame">
            <div class="code-filename" id="drawer-code-file"></div>
            <pre><code id="drawer-code-body"></code></pre>
          </div>
        </div>

        <div class="drawer-actions">
          <a id="drawer-repo" href="#" target="_blank" rel="noopener noreferrer" class="btn-solid">
            Voir le dépôt ${ICON_EXT}
          </a>
          <button type="button" class="btn-wire" id="drawer-close-alt">Fermer</button>
        </div>
      </aside>
    </div>

    <div class="toast" id="toast" role="status" aria-live="polite"></div>
  `;
}

export function populateDrawer(dossier: DossierItem): void {
  const meta = document.getElementById('drawer-meta');
  const title = document.getElementById('drawer-title');
  const img = document.getElementById('drawer-img') as HTMLImageElement | null;
  const brief = document.getElementById('drawer-brief');
  const pipe = document.getElementById('drawer-pipeline');
  const decisions = document.getElementById('drawer-decisions');
  const tabs = document.getElementById('drawer-code-tabs');
  const fileEl = document.getElementById('drawer-code-file');
  const bodyEl = document.getElementById('drawer-code-body');
  const repo = document.getElementById('drawer-repo') as HTMLAnchorElement | null;

  if (meta) {
    meta.textContent = `${dossier.code} · ${dossier.discipline} · ${dossier.year}${dossier.placeholder ? ' · [TEMPLATE]' : ''}`;
  }
  if (title) title.textContent = dossier.title;
  if (img) {
    img.src = dossier.plate;
    img.alt = dossier.plateAlt;
  }
  if (brief) brief.textContent = dossier.brief;
  if (repo) repo.href = dossier.repoUrl;

  if (pipe) {
    const nodes: HTMLElement[] = [];
    dossier.pipeline.forEach((step, idx) => {
      const chip = document.createElement('span');
      chip.className = 'pipe-step';
      chip.textContent = step;
      nodes.push(chip);
      if (idx < dossier.pipeline.length - 1) {
        const sep = document.createElement('span');
        sep.className = 'pipe-arrow';
        sep.textContent = '→';
        nodes.push(sep);
      }
    });
    pipe.replaceChildren(...nodes);
  }

  if (decisions) {
    decisions.replaceChildren(
      ...dossier.decisions.map((text) => {
        const li = document.createElement('li');
        li.textContent = text;
        return li;
      }),
    );
  }

  if (tabs && fileEl && bodyEl && dossier.snippets.length > 0) {
    const showTab = (index: number) => {
      const snip = dossier.snippets[index];
      if (!snip) return;
      fileEl.textContent = snip.filename;
      bodyEl.innerHTML = highlightCode(snip.code, snip.lang);
      tabs.querySelectorAll('button').forEach((b, i) => {
        b.setAttribute('aria-selected', String(i === index));
      });
    };

    tabs.replaceChildren(
      ...dossier.snippets.map((snip, i) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.role = 'tab';
        btn.className = 'code-tab';
        btn.textContent = snip.label;
        btn.setAttribute('aria-selected', String(i === 0));
        btn.addEventListener('click', () => showTab(i));
        return btn;
      }),
    );
    showTab(0);
  }
}
