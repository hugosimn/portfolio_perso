import { bus } from '../core/bus';
import { executeMiniSql } from '../core/miniSql';
import { secrets } from '../core/secrets';
import { LAB_DB, SQL_PRESETS } from '../data/lab';
import { synth } from '../fx/audio';

export class SqlWorkbench {
  private root: HTMLElement;
  private input: HTMLTextAreaElement;
  private outputEl: HTMLElement;
  private planEl: HTMLElement;
  private statusEl: HTMLElement;

  constructor(root: HTMLElement) {
    this.root = root;
    this.input = root.querySelector('[data-sql-input]') as HTMLTextAreaElement;
    this.outputEl = root.querySelector('[data-sql-output]') as HTMLElement;
    this.planEl = root.querySelector('[data-sql-plan]') as HTMLElement;
    this.statusEl = root.querySelector('[data-sql-status]') as HTMLElement;

    this.input.value = SQL_PRESETS[0].query;
    this.bind();
    this.runQuery(this.input.value, false);
  }

  runCustom(query: string): void {
    this.input.value = query;
    this.runQuery(query, true);
  }

  private bind(): void {
    this.root.querySelector('[data-sql-run]')?.addEventListener('click', () => {
      this.runQuery(this.input.value, true);
    });

    this.input.addEventListener('keydown', (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        this.runQuery(this.input.value, true);
      }
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-sql-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const idx = Number(btn.dataset.sqlPreset ?? 0);
        const preset = SQL_PRESETS[idx];
        if (!preset) return;
        this.input.value = preset.query;
        this.runQuery(preset.query, true);
      });
    });
  }

  private runQuery(query: string, announce: boolean): void {
    const res = executeMiniSql(query, LAB_DB);
    if (!res.ok) {
      this.statusEl.textContent = 'ERREUR';
      this.statusEl.className = 'sql-status is-err';
      const p = document.createElement('p');
      p.className = 'sql-error-msg';
      p.textContent = res.error;
      this.outputEl.replaceChildren(p);
      this.planEl.replaceChildren();
      if (announce) synth.playQuery(false);
      return;
    }

    if (res.isSecretQuery) {
      secrets.discover('sql_secrets');
      if (announce) synth.playSecret();
    } else if (announce) {
      synth.playQuery(true);
    }

    this.statusEl.textContent = `${res.rows.length} ligne${res.rows.length > 1 ? 's' : ''} · ${res.plan.simulatedMs} ms · ${res.plan.strategy}`;
    this.statusEl.className = res.isSecretQuery ? 'sql-status is-secret' : 'sql-status is-ok';

    // Build safe DOM table
    if (res.rows.length === 0) {
      const empty = document.createElement('p');
      empty.className = 'sql-empty';
      empty.textContent = '(0 rows matched)';
      this.outputEl.replaceChildren(empty);
    } else {
      const table = document.createElement('table');
      table.className = 'sql-table';

      const thead = document.createElement('thead');
      const hrow = document.createElement('tr');
      for (const col of res.columns) {
        const th = document.createElement('th');
        th.textContent = col;
        hrow.appendChild(th);
      }
      thead.appendChild(hrow);

      const tbody = document.createElement('tbody');
      for (const row of res.rows) {
        const tr = document.createElement('tr');
        for (const col of res.columns) {
          const td = document.createElement('td');
          td.textContent = row[col] === null || row[col] === undefined ? 'NULL' : String(row[col]);
          tr.appendChild(td);
        }
        tbody.appendChild(tr);
      }
      table.append(thead, tbody);
      this.outputEl.replaceChildren(table);
    }

    // Build EXPLAIN ANALYZE plan bars
    const head = document.createElement('div');
    head.className = 'plan-head';
    const title = document.createElement('span');
    title.textContent = `EXPLAIN ANALYZE · ${res.plan.usedIndex ? 'INDEX HIT' : 'SEQ SCAN'}`;
    const cmp = document.createElement('span');
    cmp.className = 'plan-compare';
    cmp.textContent = `${res.plan.simulatedMs} ms vs ${res.plan.naiveMs} ms naïf`;
    head.append(title, cmp);

    const bars = document.createElement('div');
    bars.className = 'plan-bars';
    for (const step of res.plan.steps) {
      const row = document.createElement('div');
      row.className = 'plan-row';
      const label = document.createElement('span');
      label.className = 'plan-label';
      label.textContent = step.label;
      const track = document.createElement('div');
      track.className = 'plan-track';
      const fill = document.createElement('div');
      fill.className = `plan-fill ${res.plan.usedIndex ? 'is-fast' : 'is-slow'}`;
      fill.style.width = `${Math.max(12, Math.min(100, step.costPct))}%`;
      track.appendChild(fill);
      const detail = document.createElement('span');
      detail.className = 'plan-detail';
      detail.textContent = step.detail;
      row.append(label, track, detail);
      bars.appendChild(row);
    }

    this.planEl.replaceChildren(head, bars);
    bus.emit('sql:executed', {
      query,
      rows: res.rows.length,
      planMs: res.plan.simulatedMs,
      usedIndex: res.plan.usedIndex,
      secret: res.isSecretQuery,
    });
  }
}
