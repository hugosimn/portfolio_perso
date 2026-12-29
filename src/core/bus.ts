export type BusEvents = {
  'signal:spike': { intensity: number; source: 'router' | 'sql' | 'click' | 'cursor' | 'fault' | 'boot' };
  'router:packet': { from: string; to: string; fault?: boolean };
  'router:done': { scenario: string; latencyMs: number; costUsd: number };
  'sql:executed': { query: string; rows: number; planMs: number; usedIndex: boolean; secret?: boolean };
  'secret:found': { id: string; label: string; count: number; total: number };
  'surface:change': { surface: 'carbon' | 'paper' };
};

type Handler<T> = (payload: T) => void;

class EventBus {
  private map = new Map<keyof BusEvents, Set<Handler<unknown>>>();

  on<K extends keyof BusEvents>(event: K, handler: Handler<BusEvents[K]>): () => void {
    let set = this.map.get(event);
    if (!set) {
      set = new Set();
      this.map.set(event, set);
    }
    set.add(handler as Handler<unknown>);
    return () => set?.delete(handler as Handler<unknown>);
  }

  emit<K extends keyof BusEvents>(event: K, payload: BusEvents[K]): void {
    const set = this.map.get(event);
    if (!set) return;
    for (const fn of set) fn(payload);
  }
}

export const bus = new EventBus();
