// Talks to the simulation: in a Web Worker where possible, on the main thread if the browser refuses.
import type { Command, Query } from '../sim/host';
import type { Summary } from '../sim/viewtypes';
import SimWorker from '../sim/worker?worker&inline';

type Pending = { resolve: (v: unknown) => void; reject: (e: unknown) => void };

export class SimClient {
  private worker?: Worker;
  private host?: import('../sim/host').SimHost;
  private seq = 1;
  private pending = new Map<number, Pending>();
  private listeners = new Set<(s: Summary) => void>();
  latest?: Summary;
  mode: 'worker' | 'inline' = 'worker';

  async start(): Promise<void> {
    try {
      this.worker = new SimWorker();
      this.worker.onmessage = (ev: MessageEvent) => this.onMessage(ev.data);
      // a worker that cannot start (a page opened from disk, say) gives up at once rather than after the timeout
      let started = false;
      let fail: (e: unknown) => void = () => {};
      const failed = new Promise<never>((_, rej) => { fail = rej; });
      this.worker.onerror = (e) => { if (started) console.error('worker error', e); else fail(new Error('the worker could not start here')); };
      // a round trip proves the worker is alive
      await Promise.race([
        this.call('query', { q: 'help' }),
        failed,
        new Promise((_, rej) => setTimeout(() => rej(new Error('worker timeout')), 2500)),
      ]);
      started = true;
      this.mode = 'worker';
    } catch (e) {
      console.info('Running the simulation on the main thread:', (e as Error)?.message ?? e);
      this.worker?.terminate();
      this.worker = undefined;
      const { SimHost } = await import('../sim/host');
      this.host = new SimHost();
      this.mode = 'inline';
      let last = performance.now();
      setInterval(() => {
        const now = performance.now();
        const moved = this.host!.frame(now - last);
        last = now;
        if (moved) this.emit();
      }, 50);
    }
  }

  private onMessage(d: { id?: number; result?: unknown; type?: string; summary?: Summary }) {
    if (d.type === 'summary' && d.summary) { this.latest = d.summary; for (const l of this.listeners) l(d.summary); return; }
    if (d.id !== undefined) { const p = this.pending.get(d.id); if (p) { this.pending.delete(d.id); p.resolve(d.result); } }
  }

  private emit() {
    if (!this.host) return;
    const s = this.host.summary();
    if (s) { this.latest = s; for (const l of this.listeners) l(s); }
  }

  private call(kind: 'query' | 'command', payload: Query | Command): Promise<unknown> {
    if (this.host) {
      const r = kind === 'query' ? this.host.query(payload as Query) : this.host.command(payload as Command);
      if (kind === 'command' && !this.host.quiet(payload as Command)) this.emit();
      return Promise.resolve(r);
    }
    const id = this.seq++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.worker!.postMessage({ id, kind, payload });
    });
  }

  query<T>(q: Query): Promise<T> { return this.call('query', q) as Promise<T>; }
  command<T = unknown>(c: Command): Promise<T> { return this.call('command', c) as Promise<T>; }
  subscribe(fn: (s: Summary) => void): () => void { this.listeners.add(fn); return () => this.listeners.delete(fn); }
}

export const sim = new SimClient();
