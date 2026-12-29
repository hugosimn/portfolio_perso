import { bus } from './bus.ts';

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

export const SECRET_DEFINITIONS: Record<string, string> = {
  fault: 'Injection de panne sur le routeur DAG',
  sql_secrets: 'Table cachée SELECT * FROM secrets',
  exploded: 'Vue éclatée 3D CAD (X)',
  loupe: 'Loupe d’inspection optique (L)',
  paper: 'Surface archival PAPER BLUEPRINT',
  konami: 'Mode CRT PROTOTYPE-99 (Konami)',
};

export const TOTAL_SECRETS = Object.keys(SECRET_DEFINITIONS).length;

const STORAGE_KEY = 'bench01_secrets_v1';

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

class SecretRegistry {
  private found = new Set<string>();

  constructor() {
    if (typeof localStorage === 'undefined') return;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          for (const id of parsed) {
            if (typeof id === 'string' && id in SECRET_DEFINITIONS) this.found.add(id);
          }
        }
      }
    } catch {
      // Ignore storage access errors in restricted environments.
    }
  }

  discover(id: string): boolean {
    if (!(id in SECRET_DEFINITIONS) || this.found.has(id)) return false;
    this.found.add(id);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...this.found]));
    } catch {
      // Ignore storage access errors.
    }
    bus.emit('secret:found', {
      id,
      label: SECRET_DEFINITIONS[id],
      count: this.found.size,
      total: TOTAL_SECRETS,
    });
    return true;
  }

  count(): number {
    return this.found.size;
  }

  list(): { id: string; label: string; found: boolean }[] {
    return Object.entries(SECRET_DEFINITIONS).map(([id, label]) => ({
      id,
      label,
      found: this.found.has(id),
    }));
  }
}

export const secrets = new SecretRegistry();
