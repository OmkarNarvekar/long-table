// An hour in the yard. Four crews, six places to stand, and a man in the tower. Everybody's next move is on show, if you hold the
// bench, and nothing in the ten minutes is left to luck: what the preview says is what happens. The rules are only here, so the page,
// the robot that plays it for him and the check all play the same game.
import type { CrewKey, Hour, HourEvent, HourMan, Intent, Pen, Spot } from './types';

export const SPOTS: Record<Spot, string> = { weights: 'the weights', bench: 'the bench', dice: 'the dice', tap: 'the tap', court: 'the court', steps: 'the steps' };
export const SPOT_KEYS = Object.keys(SPOTS) as Spot[];
export const ROUNDS = 5, ORDERS = 3;
const ORDER: CrewKey[] = ['me', 'a', 'b', 'c'], RIVALS: CrewKey[] = ['a', 'b', 'c'];
const COUNT = ['nobody', 'one', 'two', 'three', 'four', 'five', 'six', 'seven'];

const rnd = (h: Hour): number => { let r = h.r >>> 0 || 1; r ^= r << 13; r >>>= 0; r ^= r >>> 17; r ^= r << 5; r >>>= 0; h.r = r; return r / 4294967296; };
/** One way of saying it, never the same one twice running for the same kind of thing. */
const pick = (h: Hour, k: string, l: string[]): string => { const s = (h.sung ??= {}); s[k] = (s[k] ?? h.said) + 1; return l[s[k] % l.length]; };
const bossOf = (h: Hour, c: CrewKey) => h.men.find((m) => m.c === c && m.boss);
/** What a crew is called: his people, or somebody's men. */
export const nameOf = (h: Hour, c: CrewKey): string => (c === 'me' ? 'your people' : `${bossOf(h, c)?.n ?? 'Nobody'}'s men`);
const Name = (h: Hour, c: CrewKey) => { const x = nameOf(h, c); return x[0].toUpperCase() + x.slice(1); };

const up = (m: HourMan) => !m.hurt && m.at !== 'gone';
export const at = (h: Hour, c: CrewKey, p: Spot | 'gone'): HourMan[] => h.men.filter((m) => m.c === c && m.at === p && up(m));
const worth = (l: HourMan[]) => l.reduce((n, m) => n + (m.boss ? 2 : 1), 0);
const side = (h: Hour, c: CrewKey): CrewKey[] => (h.pact && (c === 'me' || c === h.pact) ? ['me', h.pact] : [c]);
export const strength = (h: Hour, c: CrewKey, p: Spot | 'gone'): number => side(h, c).reduce((n, k) => n + worth(at(h, k, p)), 0);
const ally = (h: Hour, a: CrewKey, b: CrewKey) => a === b || side(h, a).includes(b);
export const holds = (h: Hour): number => SPOT_KEYS.filter((p) => h.held[p] === 'me').length;
const sore = (h: Hour, a: CrewKey, b: CrewKey, n: number) => { if (a !== 'me') h.grudge[a][b] = Math.max(0, (h.grudge[a][b] ?? 0) + n); };

/** Put the crews out in the yard as they stand this month. */
export function openHour(pen: Pen, seed: number, why: string, sought?: CrewKey, day = 0, more: { heard?: boolean; league?: CrewKey[] } = {}): Hour {
  const h: Hour = { r: (seed ^ 0x9e3779b9) >>> 0 || 7, round: 1, orders: ORDERS, cartons: pen.smokes, strikes: 0, blind: false, men: [], held: { ...pen.held }, grudge: { me: {}, a: { ...pen.crews.a.grudge }, b: { ...pen.crews.b.grudge }, c: { ...pen.crews.c.grudge } },
    told: {}, owed: {}, intents: [], log: [], lost: [], undo: [], said: seed % 97, why, sought };
  for (let i = 0; i < 6; i++) rnd(h);
  for (const c of ORDER) {
    const his = SPOT_KEYS.filter((p) => h.held[p] === c), men = pen.crews[c].men.filter((m) => !m.back || m.back <= day);
    men.forEach((m, i) => { const spot = !his.length ? 'court' : c === sought ? his[0] : c === 'me' && his.includes('bench') && i < 2 ? 'bench' : c === 'me' ? his[(his.length - 1 - (i % his.length) + his.length) % his.length] : i < 2 || his.length === 1 ? (i === men.length - 1 && men.length > 3 ? 'court' : his[0]) : his[i % his.length]; h.men.push({ id: m.id, n: m.n, c, at: spot, boss: !!m.boss, hurt: false }); });
  }
  if (sought) sore(h, sought, 'me', 4);
  if (more.heard) h.heard = 2;
  if (more.league) { h.league = more.league; for (const c of more.league) sore(h, c, 'me', 3); }
  settle(h); plan(h);
  return h;
}

function strike(h: Hour, by: CrewKey, ev: HourEvent[]) {
  if (h.blind) { ev.push({ t: 'The tower is looking at the river.', c: 'dim' }); return; }
  h.strikes++;
  if (h.strikes === 1) ev.push({ t: pick(h, 'whistle', ['A whistle from the tower. “Break it up!”', 'The tower blows his whistle, and two guards by the gate put their cigarettes out.', '“You! And you! Walk!” says the tower.']), c: 'warn' });
  else if (h.strikes === 2) ev.push({ t: 'Everybody is told to get on the ground. The next one is a bullet.', c: 'warn' });
  else {
    ev.push({ t: `The tower fires. ${Name(h, by)} started it, so ${by === 'me' ? 'you\'re the ones who go' : 'they\'re the ones who go'} to the hole.`, c: 'shot' });
    for (const m of h.men) if (m.c === by && up(m)) m.at = 'gone';
    for (const p of SPOT_KEYS) if (h.held[p] === by) h.held[p] = null;
    h.over ??= { k: 'shot', by, n: 0, keys: false, text: [] };
  }
}
function hurt(h: Hour, m: HourMan, by: CrewKey) { m.hurt = true; if (m.c === 'me') { h.lost.push(m.id); if (m.boss) h.over = { k: 'down', by, n: 0, keys: false, text: [] }; } }
const walkBack = (l: HourMan[]) => { for (const m of l) if (up(m)) m.at = m.was ?? m.at; };

/** One crew puts it to another at one of the places. The bigger number wins, and the same number is a long look. */
function fight(h: Hour, c: CrewKey, p: Spot, ev: HourEvent[], from: HourMan[]) {
  const d = h.held[p];
  if (!d || ally(h, d, c) || !side(h, d).some((k) => at(h, k, p).length)) { h.held[p] = c; ev.push({ t: `${Name(h, c)} walk over and take ${SPOTS[p]}. There's nobody to argue with.`, p, c: c === 'me' ? 'good' : undefined }); return; }
  const A = strength(h, c, p), B = strength(h, d, p), you = (m: HourMan) => m.c === 'me' && m.boss;
  const first = (k: CrewKey) => { const l = side(h, k).flatMap((x) => at(h, x, p)); return l.find((m) => !m.boss) ?? l[0]; };
  sore(h, d, c, 3);
  if (A > B) {
    const v = first(d); hurt(h, v, c);
    const away: Spot = p === 'court' ? 'tap' : 'court';
    for (const k of side(h, d)) for (const m of at(h, k, p)) m.at = away;
    h.held[p] = c;
    ev.push({ t: `${Name(h, c)} go through ${nameOf(h, d)} at ${SPOTS[p]}. ${you(v) ? 'You\'re at the bottom of it.' : pick(h, 'down', [`${v.n} doesn't get up.`, `Somebody has to come back for ${v.n}.`, `${v.n} is still looking for his teeth when it's over.`])}`, p, c: c === 'me' ? 'good' : d === 'me' ? 'bad' : undefined, hit: v.id });
    strike(h, c, ev);
  } else if (A === B) {
    ev.push({ t: `${Name(h, c)} and ${nameOf(h, d)} stand chest to chest at ${SPOTS[p]}. ${pick(h, 'chest', ['The dice stop. Then somebody laughs, and they walk back.', 'You can hear a tram on the other side of the wall. Then they walk back.', 'A man coughs, and forty others jump. They walk back.'])}`, p }); walkBack(from);
  } else {
    const v = from.find((m) => !m.boss && up(m)) ?? first(c); hurt(h, v, d);
    ev.push({ t: `${Name(h, c)} try ${nameOf(h, d)} at ${SPOTS[p]}, and they haven't counted. ${you(v) ? 'You go down first.' : `${v.n} is carried off.`}`, p, c: d === 'me' ? 'good' : c === 'me' ? 'bad' : undefined, hit: v.id }); walkBack(from);
    strike(h, c, ev);
  }
}
function settle(h: Hour) {
  for (const p of SPOT_KEYS) {
    const cs = ORDER.filter((c) => at(h, c, p).length), was = h.held[p];
    if (was && !cs.includes(was)) h.held[p] = null;
    if (!h.held[p] && cs.length === 1) h.held[p] = cs[0];
  }
}

/** Ten minutes. What everybody meant to do, they do. */
export function resolve(h: Hour): HourEvent[] {
  const ev: HourEvent[] = [], man = (id: number) => h.men.find((m) => m.id === id)!;
  for (const it of h.intents) { const to = it.k === 'hit' ? man(it.t!).at : it.p!; for (const m of it.men.map(man)) { m.was = m.at; if (up(m)) m.at = to; } }
  for (const it of h.intents) {
    if (h.over) break;
    const ms = it.men.map(man).filter(up); if (!ms.length) continue;
    if (it.k === 'take') { fight(h, it.c, it.p!, ev, ms); continue; }
    const t = man(it.t!); if (!up(t)) { walkBack(ms); continue; }
    const p = t.at as Spot, mates = side(h, t.c).flatMap((k) => at(h, k, p)).filter((m) => m !== t).length, you = t.c === 'me' && t.boss;
    if (mates >= ms.length) {
      const who = ms.map((m) => m.n).join(' and '), him = you ? 'you' : t.n;
      ev.push({ t: ms.length > 1 ? pick(h, 'many', [`${who} get within ten feet of ${him}, see who is standing there, and ask the time.`, `${who} start across the yard for ${him}. They count, and keep on walking.`]) : pick(h, 'one', [`${who} gets within ten feet of ${him}, sees who is standing there, and asks the time.`, `${who} comes over to ${him}, looks at the company, and ties his shoelace.`, `${who} starts across the yard for ${him}. He counts, and keeps on walking.`]), p, c: t.c === 'me' ? 'good' : undefined }); walkBack(ms);
    } else {
      hurt(h, t, it.c); sore(h, t.c, it.c, 3);
      ev.push({ t: you ? `You don't feel it. You think ${ms[0].n} has bumped into you.` : pick(h, 'hit', [`${t.n} sits down at ${SPOTS[p]} with his hands in his lap. By the time anybody looks, ${ms[0].n} is back where he started.`, `${ms[0].n} walks past ${t.n} at ${SPOTS[p]}. That's all anybody sees. ${t.n} says “Oh,” and leans on the wall.`, `Somebody calls ${t.n}'s name at ${SPOTS[p]}, and he turns round. It's ${ms[0].n}.`]), p, c: t.c === 'me' ? 'bad' : undefined, hit: t.id }); walkBack(ms);
    }
  }
  settle(h); return ev;
}

/** What each of the others means to do next. They go where they'd win, and for whoever they like least. */
function plan(h: Hour) {
  h.intents = []; const same = (a: CrewKey, b: CrewKey) => ally(h, a, b) || (!!h.league?.includes(a) && h.league.includes(b));
  for (const c of RIVALS) {
    let best: (Intent & { sc: number }) | undefined;
    const cand = (x: Intent, sc: number) => { const n = sc + rnd(h) * 3; if (!best || n > best.sc) best = { ...x, sc: n }; };
    if (!h.men.some((m) => m.c === c && up(m))) continue;
    for (const o of SPOT_KEYS) {
      const g = at(h, c, o).sort((a, b) => Number(a.boss) - Number(b.boss));
      for (let k = 1; k <= g.length; k++) {
        const go = g.slice(0, k), men = go.map((m) => m.id), cost = h.held[o] === c && g.length === k ? 4 : 0, v = worth(go);
        for (const p of SPOT_KEYS) {
          const d = h.held[p]; if (p === o || (d && same(d, c))) continue;
          if (!d) cand({ c, k: 'take', p, men }, 2.6 - cost - k * 0.4 - (ORDER.some((e) => e !== c && !ally(h, e, c) && at(h, e, p).length) ? 1 : 0));
          else if (v + strength(h, c, p) > strength(h, d, p)) cand({ c, k: 'take', p, men, vs: d }, (h.grudge[c][d] ?? 0) * 1.6 + 2 - cost - k * 0.3);
        }
        // the ones who have come out for him bring as many as it takes
        if (k <= (h.sought === c ? 3 : 2) && !go.some((m) => m.boss)) for (const t of h.men) {
          if (!up(t) || same(t.c, c) || (t.boss && t.c === 'me' && h.sought !== c && (h.round < 2 || (h.grudge[c].me ?? 0) < 3))) continue;
          if (side(h, t.c).flatMap((q) => at(h, q, t.at)).length - 1 < k) cand({ c, k: 'hit', t: t.id, men, vs: t.c }, (h.grudge[c][t.c] ?? 0) * 1.6 - cost - k * 0.3 + (t.boss ? (t.c === 'me' && h.sought === c ? 7 : 2.5) : 0));
        }
      }
    }
    if (best && best.sc > 1) { const { sc: _sc, ...it } = best; h.intents.push(it); }
  }
}

/** Whether he'd know about it: from the bench he sees the whole yard, and anywhere else only what is coming at him. */
export const seen = (h: Hour, it: Intent): boolean => h.held.bench === 'me' || h.round <= (h.heard ?? 0) || it.vs === 'me' || (it.k === 'take' && at(h, 'me', it.p!).length > 0);
const copy = (h: Hour): Hour => JSON.parse(JSON.stringify({ ...h, undo: [] })) as Hour;
export function preview(h: Hour): { after: Hour; ev: HourEvent[] } { const after = copy(h), ev = resolve(after); return { after, ev }; }
const save = (h: Hour) => { h.undo.push(JSON.stringify({ ...h, undo: [] })); };
export function undo(h: Hour): Hour { const s = h.undo.pop(); return s ? { ...(JSON.parse(s) as Hour), undo: h.undo } : h; }

export function send(h: Hour, id: number, p: Spot): boolean {
  const m = h.men.find((x) => x.id === id);
  if (h.over || h.orders < 1 || !m || m.c !== 'me' || !up(m) || m.at === p || !SPOTS[p]) return false;
  save(h); m.at = p; h.orders--; settle(h); return true;
}
export interface HourOpt { id: string; who?: CrewKey; label: string; hint: string; off: boolean }
/** What he can do where he's standing, besides send somebody somewhere. */
export function options(h: Hour): HourOpt[] {
  const o: HourOpt[] = [], y = bossOf(h, 'me'); if (h.over || !y || !up(y)) return o;
  const add = (id: string, label: string, hint: string, ok = true, who?: CrewKey) => o.push({ id, who, label, hint, off: !ok || h.orders < 1 });
  for (const p of SPOT_KEYS) {
    const d = h.held[p]; if (!d || ally(h, d, 'me') || !at(h, 'me', p).length) continue;
    const A = strength(h, 'me', p), B = strength(h, d, p);
    add(`push:${p}`, `Push them off ${SPOTS[p]}`, A > B ? `You're ${COUNT[A] ?? A} against ${COUNT[B] ?? B}. You'd win it.` : A === B ? `${COUNT[A] ?? A} against ${COUNT[B] ?? B}. Nobody would move.`.replace(/^./, (x) => x.toUpperCase()) : `You're ${COUNT[A] ?? A} against ${COUNT[B] ?? B}. You'd lose a man.`, A > B);
  }
  for (const c of RIVALS) {
    const b = bossOf(h, c); if (!b || !up(b) || b.at !== y.at || h.pact === c) continue;
    if (h.intents.some((i) => i.c === c)) add(`calm:${c}`, '“Leave it today. I\'ll owe you.”', h.owed[c] ? 'You owe him one already.' : 'His men stay where they are. He\'ll come and collect.', !h.owed[c], c);
    if (!h.told[c]) for (const d of RIVALS) { const other = bossOf(h, d); if (d === c || !other || !h.men.some((m) => m.c === d && up(m))) continue; const near = at(h, d, y.at).length > 0; add(`tell:${c}:${d}`, `“${other.n} says you water the hooch.”`, near ? `Some of ${other.n}'s men are standing right here, and they'd hear you.` : `He'd go for ${other.n}'s men next. He'll believe you once.`, true, c); }
    if (!h.pact) add(`pact:${c}`, '“Stand with me till the bell.”', (h.grudge[c].me ?? 0) >= 5 ? 'He dislikes you too much.' : 'His men count as yours. He wants one of your places for it afterwards.', (h.grudge[c].me ?? 0) < 5, c);
  }
  if (!h.blind) add('blind', 'Two cartons for the tower', h.cartons < 2 ? `You've got ${COUNT[h.cartons]}.` : 'Nothing that happens in the next ten minutes is seen.', h.cartons >= 2);
  return o;
}
export function act(h: Hour, id: string): HourEvent[] | undefined {
  const o = options(h).find((x) => x.id === id); if (!o || o.off) return undefined;
  const [a, b0, c0] = id.split(':'), b = b0 as CrewKey, c = c0 as CrewKey, ev: HourEvent[] = [], boss = o.who ? bossOf(h, o.who)!.n : '';
  save(h); h.orders--;
  if (a === 'push') { fight(h, 'me', b0 as Spot, ev, []); settle(h); if (h.over) h.undo = []; }
  if (a === 'calm') { h.intents = h.intents.filter((i) => i.c !== b); h.owed[b] = 1; ev.push({ t: `${boss} looks at you, and then at his men. “Today,” he says. “Today I'm in a good mood.”` }); }
  if (a === 'tell') {
    h.told[b] = 1; if (h.league?.includes(b)) h.league = undefined; sore(h, b, c, 5); sore(h, b, 'me', -2);
    const near = at(h, c, bossOf(h, 'me')!.at).length > 0; if (near) sore(h, c, 'me', 5);
    const it = h.intents.find((i) => i.c === b);
    if (it) { const t = SPOT_KEYS.filter((p) => h.held[p] === c).sort((p, q) => strength(h, c, p) - strength(h, c, q))[0]; if (t) { it.k = 'take'; it.p = t; it.vs = c; delete it.t; } else h.intents = h.intents.filter((i) => i !== it); }
    ev.push({ t: `“Did he,” says ${boss}. He says it twice. Then he calls his men over.${near ? ' Behind you, somebody has stopped talking.' : ''}` });
  }
  if (a === 'pact') { h.pact = b; h.intents = h.intents.filter((i) => i.c !== b); ev.push({ t: `${boss} spits in his hand and holds it out. You take it, and the whole yard sees you take it.` }); }
  if (a === 'blind') { h.cartons -= 2; h.blind = true; ev.push({ t: 'The man in the tower has taken an interest in a barge.' }); }
  h.log.push(...ev); return ev;
}
/** Let the ten minutes go by. */
export function pass(h: Hour): HourEvent[] {
  if (h.over) return [];
  h.undo = []; const ev = resolve(h);
  if (h.held.dice === 'me') h.cartons++;
  h.blind = false;
  if (!h.over) { if (h.round >= ROUNDS) h.over = { k: 'bell', n: 0, keys: false, text: [] }; else { h.round++; h.orders = ORDERS; plan(h); } }
  h.log = ev; finish(h); return ev;
}
/** How it stood at the bell. Three places, after whoever stood with him has had his, are the keys to the yard. */
export function finish(h: Hour) {
  const o = h.over; if (!o) return;
  if (h.pact && o.k !== 'down') { const give = SPOT_KEYS.filter((p) => h.held[p] === 'me').sort((p, q) => rank(p) - rank(q))[0]; if (give && holds(h) > 1) h.held[give] = h.pact; }
  o.n = holds(h); o.keys = o.k !== 'down' && !(o.k === 'shot' && o.by === 'me') && o.n >= 3;
}
const rank = (p: Spot) => ['court', 'steps', 'tap', 'weights', 'dice', 'bench'].indexOf(p);

// ---------------------------------------------------------------- when it is left to play itself

const score = (h: Hour, bold: number) => (h.over?.k === 'down' || (h.over?.k === 'shot' && h.over.by === 'me') ? -60 : 0) + h.men.filter((m) => m.c === 'me' && up(m)).length * 3.5 + holds(h) * (3 + bold) - (h.held.bench === 'me' ? 0 : 1);
/** His usual way, played by somebody sensible who never looks more than ten minutes ahead, and never starts it unless he is that kind of man. */
export function playOut(h0: Hour, bold: number, fights: boolean): Hour {
  let h = h0;
  for (let g = 0; g < 12 && !h.over; g++) {
    for (let i = 0; i < ORDERS && !h.over; i++) {
      const base = score(preview(h).after, bold); let best: { go: () => void; v: number } | undefined;
      const trial = (go: () => unknown, cost: number) => { const n = h.undo.length; if (!go()) return; const v = score(h.over ? h : preview(h).after, bold) - cost; if (!best || v > best.v + 0.01) best = { go: go as () => void, v }; while (h.undo.length > n) h = undo(h); };
      for (const m of h.men.filter((x) => x.c === 'me' && up(x))) for (const p of SPOT_KEYS) if (m.at !== p) trial(() => send(h, m.id, p), 0.2);
      for (const o of options(h)) if (!o.off && (fights || !o.id.startsWith('push')) && !o.id.startsWith('tell')) trial(() => act(h, o.id), o.id.startsWith('pact') ? 3.5 : o.id.startsWith('calm') ? 1.5 : 0.5);
      if (best && best.v > base - 0.05) best.go(); else break;
    }
    if (!h.over) pass(h); else finish(h);
  }
  return h;
}
