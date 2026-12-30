// What the player sees of the prison: the sections as neighbourhoods, who holds them, who is in them, what is for
// sale and how closely they are watched. Only what a man inside could know.
import { yearOf } from '../calendar';
import type { Person, World } from '../types';
import { isAlive } from '../world';
import { GOODS, SECTIONS, goodDef, schemeDef, threadDef, sectionDef, sectionName, sectionsOf } from './kit';
import { juiceWord } from './juice';
import { mvOf, shut } from './play';
import { cardTarget } from './story';
import { ctxOf } from '../world';
import { carOf, carsOf, hereIn, holderOf, meOf, staffAt } from './state';

export interface SectionView {
  key: string; name: string; blurb: string; here: number; you: boolean;
  holder?: string; mine: boolean; yours: number; scrut: string; shut: boolean;
  goods: { name: string; price: string }[];
}
export interface CarView { key: string; name: string; men: number; power: number; mine: boolean; holds: string[]; boss?: string }
export interface StaffView { id: number; at: string; name: string; trait: string; post: string; owner?: string; price: number }
export interface PrisonPanel {
  at: string; atName: string; blurb: string; juice: number; juiceWord: string; fear: number; scrut: number; lock: number; tension: number;
  sections: SectionView[]; cars: CarView[]; staff: StaffView[]; here: Person[];
  hole?: number;
  schemes: { name: string; step: string; wait: string }[]; owes: string[]; owed: string[]; pipe?: string; prices: { name: string; word: string }[];
  cards: { name: string; text: string; due: string; options: { label: string; hint: string; target: number; hard?: boolean; enabled: boolean; reason: string }[] }[]; riot: boolean;
  news: string[]; threats: string[]; marks: { name: string; by: string; saved: boolean }[];
}

function cardsOf(w: World, pl: Person) {
  const c = ctxOf(w);
  const m = mvOf(c);
  const my = meOf(pl.inside!);
  if (!m) return [];
  return (my.threads ?? []).flatMap((r, i) => {
    const def = threadDef(r.key); const st = def?.stages[r.stage];
    if (!def || !st) return [];
    const who = r.who !== undefined ? w.people[r.who] : undefined;
    return [{
      name: def.name, text: st.text(m, who), due: r.due - w.day <= 1 ? 'it will be answered for you today' : `answered for you in ${Math.ceil(r.due - w.day)} days`,
      options: st.opts.map((o, j) => { const no = o.needs?.(m, who); return { label: o.label, hint: o.hint, target: cardTarget(i, j), hard: o.hard, enabled: !no, reason: no ?? '' }; }),
    }];
  });
}

const scrutWord = (n: number) => (n >= 70 ? 'guards on every door' : n >= 45 ? 'watched' : n >= 25 ? 'a guard now and then' : 'nobody is looking');
const priceWord = (x: number) => (x >= 1.8 ? 'dear' : x >= 1.3 ? 'up' : x <= 0.8 ? 'cheap' : 'the usual');
const LOCK = ['normal', 'restricted', 'lockdown', 'full lockdown'];
export const lockWord = (n: number) => LOCK[Math.max(0, Math.min(3, n))];

export function prisonPanel(w: World, pl: Person): PrisonPanel | undefined {
  const ins = pl.inside;
  const ps = w.prisons?.find((p) => p.key === ins?.prison);
  if (!ins || !ps?.sec) return undefined;
  const my = meOf(ins);
  const year = yearOf(w.day);
  const cars = carsOf(w, ps);
  const mine = carOf(cars, pl);
  const at = my.hole && my.hole > w.day ? 'hole' : my.at && ps.sec[my.at] ? my.at : 'yard';
  const sections: SectionView[] = sectionsOf(ps.key, year).filter((d) => ps.sec![d.key]).map((d) => {
    const s = ps.sec![d.key];
    const h = cars.find((x) => x.key === holderOf(s));
    return {
      key: d.key, name: sectionName(d, ps.key), blurb: d.blurb, here: d.key === 'hole' ? 0 : hereIn(w, ps, d.key).length, you: d.key === at,
      holder: h?.name, mine: !!h && h === mine, yours: Math.round(s.inf[mine?.key ?? 'loners'] ?? 0), scrut: scrutWord(s.scrut), shut: shut(ps, d.key),
      goods: Object.entries(d.goods).filter(([g]) => { const gd = goodDef(g); return gd && (!gd.since || year >= gd.since) && (!gd.has || gd.has(ps.key, year)); }).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([g]) => ({ name: goodDef(g)!.name, price: priceWord(ps.market?.[g] ?? 1) })),
    };
  });
  const d = sectionDef(at)!;
  return {
    at, atName: sectionName(d, ps.key), blurb: d.blurb, juice: Math.round(ins.juice), juiceWord: juiceWord(ins.juice), fear: Math.round(my.fear), scrut: Math.round(my.scrut),
    lock: ps.lock ?? 0, tension: Math.round(ps.tension),
    sections,
    cars: cars.map((x) => ({
      key: x.key, name: x.name, men: x.men.length, power: Math.round(x.power), mine: x === mine, boss: x.boss ? `${x.boss.first} ${x.boss.last}` : undefined,
      holds: Object.entries(ps.sec!).filter(([k, s]) => k !== 'hole' && holderOf(s) === x.key).map(([k]) => sectionName(sectionDef(k)!, ps.key)),
    })),
    staff: (ps.staff ?? []).map((g) => ({ id: g.id, at: g.post, name: g.name, trait: g.trait, post: sectionName(sectionDef(g.post)!, ps.key), owner: g.owner ? cars.find((x) => x.key === g.owner)?.name : undefined, price: g.price })),
    here: hereIn(w, ps, at).filter((x) => isAlive(x) && x.id !== pl.id),
    hole: my.hole && my.hole > w.day ? my.hole : undefined,
    schemes: (my.schemes ?? []).map((r) => { const d = schemeDef(r.key)!; const wo = r.who ? w.people[r.who] : undefined; return { name: `${d.name}${wo ? `, ${wo.first} ${wo.last}` : ''}`, step: d.stages[r.stage].label, wait: w.day < r.ready ? `ready in ${Math.ceil(r.ready - w.day)} days` : 'ready' }; }),
    owes: my.owes.map((o) => `$${o.amt} to ${cars.find((x) => x.key === o.to)?.name ?? 'the tier'}${w.day - o.day > 30 ? ', late' : ''}`),
    owed: my.owed.map((o) => `${w.people[o.from] ? `${w.people[o.from].first} ${w.people[o.from].last}` : 'a man'} owes you $${o.amt}`),
    pipe: my.pipe && my.pipe.until > w.day ? `${my.pipe.good} through ${my.pipe.via}, until ${Math.ceil((my.pipe.until - w.day) / 30)} months from now` : undefined,
    prices: GOODS.filter((g) => (!g.since || year >= g.since) && (!g.has || g.has(ps.key, year))).map((g) => ({ name: g.name, word: priceWord(ps.market?.[g.key] ?? 1) })),
    cards: cardsOf(w, pl),
    riot: (ps.riotUntil ?? 0) > w.day,
    news: (my.news ?? []).slice(-4).reverse(),
    threats: (my.threats ?? []).map((t) => { const x = w.people[t.by]; const d = Math.max(0, Math.ceil(t.due - w.day)); return `${x ? `${x.first} ${x.last}` : 'Somebody'} means to ${t.kind === 'shank' ? 'cut you' : 'beat you'}, ${d <= 1 ? 'any hour now' : `within ${d} days`}.`; }),
    marks: (ps.marks ?? []).filter((k) => w.people[k.id]).map((k) => ({ name: `${w.people[k.id].first} ${w.people[k.id].last}`, by: cars.find((x) => x.key === k.by)?.name ?? 'somebody', saved: !!k.prot })),
  };
}
void SECTIONS; void GOODS; void staffAt;
