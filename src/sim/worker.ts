// The simulation thread. The UI never stutters during a monthly tick.
import { SimHost, type Command, type Query } from './host';

const host = new SimHost();
let last = Date.now();
let lastVersionSent = -1;
let dirty = true;

type Msg = { id: number; kind: 'query'; payload: Query } | { id: number; kind: 'command'; payload: Command };

self.onmessage = (ev: MessageEvent<Msg>) => {
  const m = ev.data;
  let result: unknown;
  try {
    result = m.kind === 'query' ? host.query(m.payload) : host.command(m.payload);
  } catch (e) {
    result = { error: String(e) };
    console.error(e);
  }
  if (m.kind === 'command' && !host.quiet(m.payload)) dirty = true;
  (self as unknown as Worker).postMessage({ id: m.id, result });
  if (dirty) pushSummary();
};

function pushSummary() {
  const s = host.summary();
  if (!s) return;
  dirty = false;
  lastVersionSent = s.version;
  (self as unknown as Worker).postMessage({ type: 'summary', summary: s });
}

setInterval(() => {
  const now = Date.now();
  const dt = now - last;
  last = now;
  const moved = host.frame(dt);
  if (moved || dirty) pushSummary();
}, 50);
void lastVersionSent;
