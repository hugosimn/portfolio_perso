import { bus } from '../core/bus';
import { secrets } from '../core/secrets';
import { DAG_EDGES, DAG_NODES, DAG_SCENARIOS, type DagNodeDef } from '../data/lab';
import { synth } from '../fx/audio';

interface LiveNode extends DagNodeDef {
  px: number;
  py: number;
}

const SVG_NS = 'http://www.w3.org/2000/svg';

function svgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number>,
): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  return el;
}

export class RouterSandbox {
  private root: HTMLElement;
  private stage: HTMLElement;
  private svg: SVGSVGElement;
  private logEl: HTMLElement;
  private latencyEl: HTMLElement;
  private costEl: HTMLElement;
  private tempReadout: HTMLElement;
  private faultBtn: HTMLButtonElement;
  private runBtn: HTMLButtonElement;

  private nodes: LiveNode[] = DAG_NODES.map((n) => ({ ...n, px: 0, py: 0 }));
  private nodeEls = new Map<string, HTMLButtonElement>();
  private edgePaths = new Map<string, SVGPathElement>();
  private activeScenario = 0;
  private routerFault = false;
  private running = false;
  private temperature = 0.3;
  private timers: number[] = [];

  constructor(root: HTMLElement) {
    this.root = root;
    this.stage = root.querySelector('[data-dag-stage]') as HTMLElement;
    this.svg = root.querySelector('[data-dag-svg]') as SVGSVGElement;
    this.logEl = root.querySelector('[data-dag-log]') as HTMLElement;
    this.latencyEl = root.querySelector('[data-dag-latency]') as HTMLElement;
    this.costEl = root.querySelector('[data-dag-cost]') as HTMLElement;
    this.tempReadout = root.querySelector('[data-dag-temp]') as HTMLElement;
    this.faultBtn = root.querySelector('[data-dag-fault]') as HTMLButtonElement;
    this.runBtn = root.querySelector('[data-dag-run]') as HTMLButtonElement;

    this.mountGraph();
    this.bindControls();
    this.bindKnob();
    window.addEventListener('resize', this.layoutFromPercent, { passive: true });
    this.appendLog('info', 'SYS // Prêt. Lance un scénario ou double-clique LLM ROUTER pour injecter une panne.');
  }

  run(): void {
    if (this.running) return;
    this.running = true;
    this.runBtn.disabled = true;
    this.clearTimers();

    const scenario = DAG_SCENARIOS[this.activeScenario];
    const startTs = performance.now();
    this.clearActiveStates();

    this.appendLog('info', `RUN [${scenario.label}] payload=${scenario.payload}`);
    bus.emit('signal:spike', { intensity: 0.55, source: 'router' });

    const steps: { from: string; to: string; delay: number; msg: string; fault?: boolean }[] = [];
    if (this.routerFault) {
      steps.push(
        { from: 'trigger', to: 'router', delay: 220, msg: 'DISPATCH → LLM ROUTER (probe)...', fault: true },
        { from: 'trigger', to: 'python', delay: 620, msg: 'FALLBACK ← timeout router ; déroutage direct PY WORKER', fault: true },
        { from: 'python', to: 'verify', delay: 1120, msg: 'PY WORKER → VERIFIER (mode dégradé sûr)' },
        { from: 'verify', to: 'sink', delay: 1580, msg: 'VERIFIER → OUTPUT (réponse validée)' },
      );
    } else {
      steps.push({ from: 'trigger', to: 'router', delay: 220, msg: 'TRIGGER → LLM ROUTER (plan structuré)' });
      let t = 660;
      for (const b of scenario.branch) {
        if (b !== 'verify') {
          steps.push({
            from: 'router',
            to: b,
            delay: t,
            msg: `ROUTER → ${this.getNode(b)?.label ?? b} (temp=${this.temperature.toFixed(2)})`,
          });
          t += 220;
        }
      }
      t += 220;
      for (const b of scenario.branch) {
        if (b !== 'verify') {
          steps.push({
            from: b,
            to: 'verify',
            delay: t,
            msg: `${this.getNode(b)?.label ?? b} → VERIFIER (merge)`,
          });
          t += 160;
        }
      }
      steps.push({ from: 'verify', to: 'sink', delay: t + 200, msg: 'VERIFIER → OUTPUT (stream SSE)' });
    }

    const tempFactor = 0.85 + this.temperature * 0.55;
    let totalMs = 0;
    let totalCost = 0;

    for (const s of steps) {
      const target = this.getNode(s.to);
      if (target) {
        totalMs += Math.round(target.baseMs * tempFactor);
        totalCost += target.cost * (s.fault ? 0.35 : tempFactor);
      }

      const id = window.setTimeout(() => {
        this.animatePacket(s.from, s.to, Boolean(s.fault));
        this.markNode(s.to, s.fault ? 'is-fault-hit' : 'is-active');
        this.appendLog(s.fault ? 'warn' : 'ok', s.msg);
        bus.emit('router:packet', { from: s.from, to: s.to, fault: s.fault });
        if (s.fault) synth.playFault();
        else synth.playPacket(0.4 + Math.random() * 0.8);
      }, s.delay);
      this.timers.push(id);
    }

    const lastDelay = steps[steps.length - 1].delay + 480;
    const finishId = window.setTimeout(() => {
      const elapsed = Math.max(totalMs, Math.round(performance.now() - startTs));
      this.latencyEl.textContent = `${totalMs} ms`;
      this.costEl.textContent = `$${totalCost.toFixed(4)}`;
      this.appendLog(
        this.routerFault ? 'warn' : 'done',
        `DONE · latence sim. ${totalMs}ms · coût est. $${totalCost.toFixed(4)} (${elapsed}ms réel)`,
      );
      bus.emit('router:done', { scenario: scenario.label, latencyMs: totalMs, costUsd: totalCost });
      this.running = false;
      this.runBtn.disabled = false;
    }, lastDelay);
    this.timers.push(finishId);
  }

  toggleFault(force?: boolean): boolean {
    this.routerFault = force !== undefined ? force : !this.routerFault;
    this.faultBtn.setAttribute('aria-pressed', String(this.routerFault));
    this.faultBtn.textContent = this.routerFault ? 'Panne active : ON' : 'Simuler panne';
    const routerEl = this.nodeEls.get('router');
    routerEl?.classList.toggle('is-offline', this.routerFault);
    const fallbackEdge = this.edgePaths.get('trigger->python');
    fallbackEdge?.classList.toggle('is-fallback-hot', this.routerFault);
    if (this.routerFault) {
      secrets.discover('fault');
      synth.playFault();
      this.appendLog('warn', 'FAULT INJECTED // LLM ROUTER hors ligne — le prochain run bascule en fallback.');
    } else {
      synth.playRelay();
      this.appendLog('info', 'RECOVER // LLM ROUTER rétabli.');
    }
    return this.routerFault;
  }

  resetLayout(): void {
    this.nodes.forEach((n, i) => {
      n.x = DAG_NODES[i].x;
      n.y = DAG_NODES[i].y;
    });
    this.layoutFromPercent();
    this.clearActiveStates();
    this.toggleFault(false);
    synth.playRelay();
  }

  destroy(): void {
    this.clearTimers();
    window.removeEventListener('resize', this.layoutFromPercent);
  }

  private getNode(id: string): LiveNode | undefined {
    return this.nodes.find((n) => n.id === id);
  }

  private clearTimers(): void {
    for (const id of this.timers) window.clearTimeout(id);
    this.timers = [];
  }

  private clearActiveStates(): void {
    for (const el of this.nodeEls.values()) {
      el.classList.remove('is-active', 'is-fault-hit');
    }
    for (const p of this.edgePaths.values()) {
      p.classList.remove('is-lit');
    }
  }

  private markNode(id: string, cls: string): void {
    const el = this.nodeEls.get(id);
    if (!el) return;
    el.classList.add(cls);
  }

  private mountGraph(): void {
    // Create SVG edges
    for (const edge of DAG_EDGES) {
      const path = svgEl('path', {
        class: `dag-edge ${edge.dashed ? 'is-dashed' : ''}`,
      });
      this.svg.appendChild(path);
      this.edgePaths.set(`${edge.from}->${edge.to}`, path);
    }

    // Create draggable nodes
    for (const node of this.nodes) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `dag-node role-${node.role}`;
      btn.dataset.nodeId = node.id;
      btn.dataset.cursor = node.id === 'router' ? 'DBL=FAULT' : 'DRAG';

      const title = document.createElement('span');
      title.className = 'dag-node-title';
      title.textContent = node.label;

      const sub = document.createElement('span');
      sub.className = 'dag-node-sub';
      sub.textContent = node.sub;

      btn.append(title, sub);
      this.stage.appendChild(btn);
      this.nodeEls.set(node.id, btn);

      if (node.id === 'router') {
        btn.addEventListener('dblclick', () => this.toggleFault());
      }
      this.bindNodeDrag(node, btn);
    }

    this.layoutFromPercent();
  }

  private layoutFromPercent = (): void => {
    const w = this.stage.clientWidth || 720;
    const h = this.stage.clientHeight || 310;
    this.svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
    for (const n of this.nodes) {
      n.px = (n.x / 100) * w;
      n.py = (n.y / 100) * h;
      const el = this.nodeEls.get(n.id);
      if (el) el.style.transform = `translate3d(${n.px.toFixed(1)}px, ${n.py.toFixed(1)}px, 0) translate(-50%, -50%)`;
    }
    this.updateEdges();
  };

  private updateEdges(): void {
    for (const edge of DAG_EDGES) {
      const a = this.getNode(edge.from);
      const b = this.getNode(edge.to);
      const path = this.edgePaths.get(`${edge.from}->${edge.to}`);
      if (!a || !b || !path) continue;
      const dx = Math.max(48, Math.abs(b.px - a.px) * 0.48);
      const d = `M ${a.px.toFixed(1)} ${a.py.toFixed(1)} C ${(a.px + dx).toFixed(1)} ${a.py.toFixed(1)}, ${(b.px - dx).toFixed(1)} ${b.py.toFixed(1)}, ${b.px.toFixed(1)} ${b.py.toFixed(1)}`;
      path.setAttribute('d', d);
    }
  }

  private animatePacket(from: string, to: string, fault: boolean): void {
    const path = this.edgePaths.get(`${from}->${to}`);
    if (!path) return;
    path.classList.add('is-lit');
    const len = path.getTotalLength();
    const dot = svgEl('circle', {
      r: fault ? 5 : 4,
      class: `dag-packet ${fault ? 'is-fault' : ''}`,
    });
    this.svg.appendChild(dot);

    const start = performance.now();
    const dur = 360;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / dur);
      const p = path.getPointAtLength(t * len);
      dot.setAttribute('cx', p.x.toFixed(1));
      dot.setAttribute('cy', p.y.toFixed(1));
      if (t < 1) window.requestAnimationFrame(step);
      else dot.remove();
    };
    window.requestAnimationFrame(step);
  }

  private bindNodeDrag(node: LiveNode, el: HTMLButtonElement): void {
    let activeId: number | null = null;
    let ox = 0;
    let oy = 0;

    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      activeId = e.pointerId;
      el.setPointerCapture(activeId);
      const rect = this.stage.getBoundingClientRect();
      ox = e.clientX - rect.left - node.px;
      oy = e.clientY - rect.top - node.py;
      el.classList.add('is-dragging');
    });

    el.addEventListener('pointermove', (e) => {
      if (activeId !== e.pointerId) return;
      const rect = this.stage.getBoundingClientRect();
      const padX = 56;
      const padY = 34;
      node.px = Math.max(padX, Math.min(rect.width - padX, e.clientX - rect.left - ox));
      node.py = Math.max(padY, Math.min(rect.height - padY, e.clientY - rect.top - oy));
      node.x = (node.px / Math.max(1, rect.width)) * 100;
      node.y = (node.py / Math.max(1, rect.height)) * 100;
      el.style.transform = `translate3d(${node.px.toFixed(1)}px, ${node.py.toFixed(1)}px, 0) translate(-50%, -50%)`;
      this.updateEdges();
    });

    const release = (e: PointerEvent) => {
      if (activeId !== e.pointerId) return;
      el.classList.remove('is-dragging');
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
      activeId = null;
    };
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
  }

  private bindControls(): void {
    this.runBtn.addEventListener('click', () => this.run());
    this.faultBtn.addEventListener('click', () => this.toggleFault());
    this.root.querySelector('[data-dag-reset]')?.addEventListener('click', () => this.resetLayout());

    this.root.querySelectorAll<HTMLButtonElement>('[data-scenario-idx]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeScenario = Number(btn.dataset.scenarioIdx ?? 0);
        this.root.querySelectorAll<HTMLButtonElement>('[data-scenario-idx]').forEach((b) => {
          b.setAttribute('aria-pressed', String(b === btn));
        });
        synth.playTick();
        this.run();
      });
    });
  }

  private bindKnob(): void {
    const knob = this.root.querySelector<HTMLElement>('[data-dag-knob]');
    if (!knob) return;
    let dragging = false;
    let startY = 0;
    let startVal = this.temperature;

    const renderKnob = () => {
      const deg = -135 + this.temperature * 270;
      knob.style.transform = `rotate(${deg.toFixed(1)}deg)`;
      this.tempReadout.textContent = this.temperature.toFixed(2);
    };
    renderKnob();

    knob.addEventListener('pointerdown', (e) => {
      dragging = true;
      startY = e.clientY;
      startVal = this.temperature;
      knob.setPointerCapture(e.pointerId);
    });
    knob.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const delta = (startY - e.clientY) / 110;
      this.temperature = Math.max(0, Math.min(1, startVal + delta));
      renderKnob();
    });
    const end = (e: PointerEvent) => {
      dragging = false;
      if (knob.hasPointerCapture(e.pointerId)) knob.releasePointerCapture(e.pointerId);
    };
    knob.addEventListener('pointerup', end);
    knob.addEventListener('pointercancel', end);
    knob.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
        e.preventDefault();
        this.temperature = Math.min(1, this.temperature + 0.05);
        renderKnob();
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
        e.preventDefault();
        this.temperature = Math.max(0, this.temperature - 0.05);
        renderKnob();
      }
    });
  }

  private appendLog(level: 'info' | 'ok' | 'warn' | 'done', message: string): void {
    const line = document.createElement('div');
    line.className = `dag-log-line is-${level}`;
    const time = new Date().toLocaleTimeString('fr-FR', { hour12: false });
    const ts = document.createElement('span');
    ts.className = 'dag-log-ts';
    ts.textContent = time;
    const msg = document.createElement('span');
    msg.textContent = message;
    line.append(ts, msg);
    this.logEl.appendChild(line);
    while (this.logEl.children.length > 7) this.logEl.firstElementChild?.remove();
    this.logEl.scrollTop = this.logEl.scrollHeight;
  }
}
