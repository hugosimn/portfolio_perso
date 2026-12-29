export interface PaletteCommand {
  id: string;
  label: string;
  group: string;
  hint?: string;
  keywords?: string;
  action: () => void;
}

export class CommandPalette {
  private backdrop: HTMLElement;
  private dialog: HTMLElement;
  private input: HTMLInputElement;
  private list: HTMLElement;
  private commands: PaletteCommand[];
  private filtered: PaletteCommand[] = [];
  private activeIdx = 0;
  private lastFocused: HTMLElement | null = null;

  constructor(commands: PaletteCommand[]) {
    this.commands = commands;
    this.backdrop = document.createElement('div');
    this.backdrop.className = 'palette-backdrop';
    this.backdrop.hidden = true;

    this.dialog = document.createElement('div');
    this.dialog.className = 'palette-dialog';
    this.dialog.setAttribute('role', 'dialog');
    this.dialog.setAttribute('aria-modal', 'true');
    this.dialog.setAttribute('aria-label', 'Palette de commandes');

    const head = document.createElement('div');
    head.className = 'palette-head';
    const prompt = document.createElement('span');
    prompt.className = 'palette-prompt';
    prompt.textContent = 'bench>';
    this.input = document.createElement('input');
    this.input.type = 'text';
    this.input.className = 'palette-input';
    this.input.placeholder = 'Commande, section, ou easter egg (ex: sql, paper, loupe, secrets)...';
    this.input.setAttribute('aria-label', 'Rechercher une commande');
    const esc = document.createElement('kbd');
    esc.className = 'kbd';
    esc.textContent = 'ESC';
    head.append(prompt, this.input, esc);

    this.list = document.createElement('div');
    this.list.className = 'palette-list';
    this.list.setAttribute('role', 'listbox');

    this.dialog.append(head, this.list);
    this.backdrop.appendChild(this.dialog);
    document.body.appendChild(this.backdrop);

    this.backdrop.addEventListener('click', (e) => {
      if (e.target === this.backdrop) this.close();
    });
    this.input.addEventListener('input', () => {
      this.activeIdx = 0;
      this.renderList();
    });
    this.input.addEventListener('keydown', (e) => this.onKeydown(e));
  }

  isOpen(): boolean {
    return !this.backdrop.hidden;
  }

  open(): void {
    this.lastFocused = document.activeElement as HTMLElement | null;
    this.backdrop.hidden = false;
    document.body.style.overflow = 'hidden';
    this.input.value = '';
    this.activeIdx = 0;
    this.renderList();
    this.input.focus();
  }

  close(): void {
    if (this.backdrop.hidden) return;
    this.backdrop.hidden = true;
    document.body.style.overflow = '';
    this.lastFocused?.focus();
    this.lastFocused = null;
  }

  toggle(): void {
    if (this.isOpen()) this.close();
    else this.open();
  }

  destroy(): void {
    this.backdrop.remove();
  }

  private renderList(): void {
    const q = this.input.value.trim().toLowerCase();
    this.filtered = q
      ? this.commands.filter((c) =>
          `${c.label} ${c.group} ${c.keywords ?? ''}`.toLowerCase().includes(q),
        )
      : this.commands.slice();

    if (this.filtered.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'palette-empty';
      empty.textContent = `Aucune commande pour « ${this.input.value} ».`;
      this.list.replaceChildren(empty);
      return;
    }

    const items = this.filtered.map((cmd, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `palette-item ${idx === this.activeIdx ? 'is-selected' : ''}`;
      btn.setAttribute('role', 'option');
      btn.setAttribute('aria-selected', String(idx === this.activeIdx));

      const left = document.createElement('span');
      left.className = 'palette-item-label';
      const grp = document.createElement('span');
      grp.className = 'palette-item-group';
      grp.textContent = cmd.group;
      const lbl = document.createElement('span');
      lbl.textContent = cmd.label;
      left.append(grp, lbl);

      btn.appendChild(left);
      if (cmd.hint) {
        const hint = document.createElement('kbd');
        hint.className = 'kbd';
        hint.textContent = cmd.hint;
        btn.appendChild(hint);
      }

      btn.addEventListener('pointerenter', () => {
        this.activeIdx = idx;
        this.updateSelection();
      });
      btn.addEventListener('click', () => {
        this.close();
        cmd.action();
      });
      return btn;
    });

    this.list.replaceChildren(...items);
  }

  private updateSelection(): void {
    const children = this.list.querySelectorAll<HTMLButtonElement>('.palette-item');
    children.forEach((el, idx) => {
      const sel = idx === this.activeIdx;
      el.classList.toggle('is-selected', sel);
      el.setAttribute('aria-selected', String(sel));
      if (sel) el.scrollIntoView({ block: 'nearest' });
    });
  }

  private onKeydown(e: KeyboardEvent): void {
    if (e.key === 'Escape') {
      e.preventDefault();
      this.close();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (this.filtered.length > 0) {
        this.activeIdx = (this.activeIdx + 1) % this.filtered.length;
        this.updateSelection();
      }
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (this.filtered.length > 0) {
        this.activeIdx = (this.activeIdx - 1 + this.filtered.length) % this.filtered.length;
        this.updateSelection();
      }
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const chosen = this.filtered[this.activeIdx];
      if (chosen) {
        this.close();
        chosen.action();
      }
    }
  }
}
