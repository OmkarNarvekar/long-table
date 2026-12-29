// What a check of one mechanic needs: a city, somebody to press things and answer letters, and a count of what has been said. Every word that
// goes past is linted. READ=1 prints it.
import { installV2 } from '../sim/v2';
import { memoryLine } from '../sim/text';
import { isInside } from '../sim/world';
import { releaseFromPrison } from '../sim/prison';
import { me, offer, perform, zOf, type Ctx } from '../sim/v2/kit';
import { cityIn } from './aged';
import { lint, report, type Slips } from './slips';

export function rig(year: number, seed: number, path: string, mine: string, heritage = 'italian') {
  installV2(); const h = cityIn(year, seed, path, heritage), w = h.w!, c = (h as unknown as { c: Ctx }).c, slips: Slips = new Map(), said = new Map<string, number>(), read = !!process.env.READ; let bad = 0;
  const no = (t: string) => { bad++; if (bad < 25) console.log(`  NO  ${t}`); };
  const words = (at: string, x: unknown): void => { if (typeof x === 'string') { if (x.length > 9 && x.includes(' ')) lint(slips, at, x); if (/\{[a-zA-Z.]+\}/.test(x)) no(`${at}: ${x.slice(0, 90)}`); } else if (Array.isArray(x)) x.forEach((y) => words(at, y)); else if (x && typeof x === 'object') Object.entries(x).forEach(([k, y]) => { if (k === 'refs') return; if (!['label', 'talk', 'half', 'heard', 'ask', 'clue', 'clue2'].includes(k) || typeof y !== 'string' || /^[A-Z"]/.test(y)) words(at, y); }); };
  const count = (k: string) => said.set(k, (said.get(k) ?? 0) + 1);
  /** Press something, if it can be pressed. */
  const act = (k: string, t = 0, a = '') => { w.player.ap = 6; const o = offer(zOf(c), k, t); if (o.block !== undefined || (o.subs && !o.subs.some((s) => s.key === a))) return undefined; words(k, [o.label, o.hint, o.tip, o.subs]); const r = perform(c, `${k}:${t}`, a); words(`${k} after`, r); count(k); if (read) console.log(`\n* ${o.label} ${a}\n${String(r)}`); return String(r ?? ''); };
  const least = (kind: string, keys: string[]) => [...keys].sort((a, b) => (said.get(`${kind}:${a}`) ?? 0) - (said.get(`${kind}:${b}`) ?? 0))[0];
  /** Whatever is waiting, answered by `how`. The rest is thrown away. */
  const answer = (how: (kind: string, keys: string[]) => string = least) => { for (let g = 0; g < 30; g++) { const d = w.pending.find((q) => q.kind.startsWith(mine)); if (!d) break; words(d.kind, [d.title, d.text, ...d.options.map((o) => [o.label, o.hint])]); const keys = d.options.filter((o) => !o.off).map((o) => o.key), k = how(d.kind, keys); if (!keys.includes(k)) no(`${d.kind} has no ${k}`); count(`${d.kind}:${k}`); const r = h.command({ c: 'decide', id: d.id, key: k } as never); words(`${d.kind}:${k}`, r); if (read) console.log(`\n## ${d.title}\n${d.text}\n${d.options.map((o) => `   ${o.key === k ? '>' : '-'} ${o.label}${o.hint ? ` (${o.hint})` : ''}`).join('\n')}\n${String(r)}`); w.pending = w.pending.filter((q) => q.id !== d.id); } w.pending = []; w.player.talk = undefined; };
  /** Rested, fed, at home, and with something in his pocket. */
  const fresh = (money = 9000) => { w.pending = []; w.player.talk = undefined; const p = me(w); if (isInside(w, p)) releaseFromPrison(c, p, 'served'); p.wealth = money; p.health = 90; };
  /** Is it all right so far? Says what was pressed, and lints every word that went past. */
  const well = (name: string): boolean => {
    for (const r of Object.values(w.rels)) for (const m of r.mems) if (String(m.act).startsWith(mine)) { const p = w.people[r.a]; if (p) for (const you of [true, false]) { const t = memoryLine(w, p, m, you); words('memory', t); if (read) console.log(t); } }
    console.log(`  ${[...said].sort().map(([k, n]) => `${k.replace(mine, '')} ${n}`).join(', ')}`); const n = report(slips); console.log(`\n${name}: ${bad || n ? `${bad} wrong, ${n} slips` : 'all right'}`); return !bad && !n;
  };
  const done = (name: string) => process.exit(well(name) ? 0 : 1);
  /** So many months of it, answering whatever comes. `each` is what he does with a month. */
  const months = (n: number, each: (m: number) => void) => { for (let m = 0; m < n; m++) { const p = me(w); if (!p || p.died !== undefined) return m; p.health = 95; if (isInside(w, p)) releaseFromPrison(c, p, 'served'); each(m); const to = w.day + 30; for (let g = 0; g < 60 && w.day < to; g++) { answer(); h.step(to - w.day); } answer(); } return n; };
  const page = (name: string) => { const x = h.query({ q: 'ext', page: name } as never); words(name, x); return x; };
  return { h, w, c, rng: c.rng, no, words, act, answer, least, fresh, done, well, months, page, said, read, z: () => zOf(c) };
}
