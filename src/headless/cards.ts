// The letters that are cards (sim/cards): is each one whole, and is it true of whoever reads it? Run it after writing or changing a card.
//   as written: every {gap}, [when?] and form is one that there is; somebody who may not be there is only named where he is; every
//     answer can end, and says how; and every memory it leaves has its line in text.ts
//   as read: each is cast for many players over the years, everything that it could say to them is read (men and women, ranks and relatives,
//     names with nobody behind them, sloppy prose), and one answer is given, in turn
// Usage: npm run check:cards   (npx tsx src/headless/cards.ts [seed=4242] [tries=8] [the start of a name, or several] [quick|eras])
// `v2`: the second edition's as well (its letters are read in a city of its own, and all of it is one word more: npx tsx src/headless/cards.ts 4242 8 v2_ v2)
// `eras` goes through the whole century, for the letters that belong to one time in it
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SimHost } from '../sim/host';
import { installV2 } from '../sim/v2';
import { advanceDay } from '../sim/tick';
import { ears } from '../sim/ears';
import { raise, resolveDecision } from '../sim/events';
import { director, FACTS, type Cast } from '../sim/director';
import { Card, type Answer, type Outcome } from '../sim/cards/card';
import { Feels, Result } from '../sim/cards/results';
import { asksFor, pieces } from '../sim/cards/say';
import type { When } from '../sim/cards/stage';
import { Close } from '../sim/directors/close';
import { Later, personForms, PersonPart } from '../sim/directors/parts';
import { age, isAlive, isInside, isJailed, P, remember, siblings, type Ctx } from '../sim/world';
import type { Person } from '../sim/types';
import { MORE_LINES } from '../sim/text';
import { lint, report, type Slips } from './slips';
import { Live } from '../sim/cards/live';
import { V2_LETTERS } from '../sim/v2/letters';
import { OfALife } from '../sim/v2/lives/kit';
import { INSIDE_CARDS } from '../sim/cards/inside';
import { audit, FEM, MASC, MEN, WOMEN } from './truth';

const seed = Number(process.argv[2] ?? 4242), tries = Number(process.argv[3] ?? 8), only = (process.argv[4] ?? '').split(','), mode = process.argv[5] ?? '';
let bad = 0;
const said = new Set<string>(), fail = (s: string) => { if (said.has(s)) return; said.add(s); bad++; console.log(`FAIL ${s}`); };
/** The second edition's own letters are read in the second edition: `v2` asks for all of them, and `v2_` at the start of a name for some. */
const second = mode === 'v2' || only.some((o) => o.startsWith('v2_')); if (second) installV2();
const h = new SimHost(); h.newGame({ seed });
// the second edition's letters (v2/letters/) and live cards. Its honest shops and its set pieces have checks of their own
const own = new Set<unknown>(V2_LETTERS);
const cards = director.names().map((n) => director.scene(n)).filter((s): s is Card => s instanceof Card && only.some((o) => s.id.startsWith(o)) && (mode !== 'v2' || own.has(s) || s.id.startsWith('v2_o_') || s.id.startsWith('v2_hm_') || (s instanceof Live && s.id.startsWith('v2_') && !s.id.startsWith('v2_h_'))));

// ---------------------------------------------------------------- as written
const lines = new Set([...readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../sim/text.ts'), 'utf8').matchAll(/^\s{4}([a-z_]+): /gm)].map((m) => m[1]));
// the second edition keeps its lines in a table of its own (v2/data/memories.ts)
for (const k of Object.keys(MORE_LINES)) lines.add(k);
const facts = new Set(FACTS.map((f) => f.name)), forms = new Set(personForms());
const names = (w: When | undefined): string[] => (w === undefined || typeof w === 'function' ? [] : typeof w === 'string' ? [w] : w.flatMap(names));
/** Lines looked at by hand: the "he" in them is somebody passing through, who is always a man. */
const LOOKED_AT: RegExp[] = [/^The professor came at midnight/];
for (const card of cards) {
  const { parts, def, id } = card;
  const known = (k: string) => { const [a, is] = k.replace(/^!/, '').split(':'); return a in parts || (is === undefined && facts.has(a)); };
  const there = (key: string, under: string[]) => !parts[key]?.optional || under.some((k) => k === key || (k.includes(':') && k[0] !== '!'));
  /** Is there always a man in it, or a woman? */
  const sure = (sex: 'm' | 'f') => Object.values(parts).some((p) => p instanceof PersonPart && p.want.sex === sex);
  const read = (at: string, line: string, under: string[]) => {
    // he and she come from the cast ({kid.he}). Written out, they need somebody who can only be the one or the other, or a word for one in the line
    const bare = line.replace(/\{[Gg]ran\}/g, 'the old woman').replace(/\{[^}]*\}/g, 'X').replace(/\[[^\][?]+\?/g, '['), fine = LOOKED_AT.some((r) => r.test(line));
    if (!fine && MASC.test(bare) && !sure('m') && !MEN.test(bare)) fail(`${id}, ${at}: it says "he" outright, and nobody in it has to be a man: ${line.slice(0, 160)}`);
    if (!fine && FEM.test(bare) && !sure('f') && !WOMEN.test(bare)) fail(`${id}, ${at}: it says "she" outright, and nobody in it has to be a woman: ${line.slice(0, 160)}`);
    const a = asksFor(line, parts);
    for (const u of a.unknown) fail(`${id}, ${at}: "${u}" is neither a part nor a word`);
    for (const k of [...a.whens, ...under]) if (!known(k)) fail(`${id}, ${at}: it asks whether "${k}", and there is no such part or fact`);
    for (const u of a.uses) {
      if (parts[u.key] instanceof PersonPart && !forms.has(u.form)) fail(`${id}, ${at}: a person can't be said as "${u.form}"`);
      if (!(parts[u.key] instanceof Later) && !there(u.key, [...under, ...u.under])) fail(`${id}, ${at}: it names {${u.key}}, who may not be there, without asking`);
    }
  };
  if (def.every !== undefined && (def.mood === undefined || def.size === undefined)) fail(`${id}: it doesn't say how it feels ("mood") and how loud it is ("size"), so the Director can't weigh it`);
  /** What the words take for granted about the player has to be asked for: by the card (`needs`), or where it is said. A step that is a function has asked for itself. */
  const granted = (at: string, line: string, under: string[], asked: boolean) => {
    if (asked) return;
    for (const p of pieces(line)) for (const x of FACTS) if (x.words?.test(p.text) && ![...(def.needs ?? []), ...under, ...p.under].includes(x.name)) fail(`${id}, ${at}: it takes "${x.name}" for granted, and nothing in the card asks: ${p.text.trim().slice(0, 140)}`);
  };
  const byCode = (w: When | undefined): boolean => typeof w === 'function' || (Array.isArray(w) && w.some(byCode));
  const say = (at: string, s: string | readonly (string | readonly [When, string])[] | undefined, under: string[] = [], asked = false) => {
    for (const l of s === undefined ? [] : typeof s === 'string' ? [s] : s) { const [line, u, code] = typeof l === 'string' ? [l, under, asked] : [l[1], [...under, ...names(l[0])], asked || byCode(l[0])]; read(at, line, u); granted(at, line, u, code); }
  };
  // the formula: every answer is one of the ways that a story of this kind can go, and it can go all of the ways that it has to
  const f = def.formula;
  if (f && Object.keys(f.ways).length) {
    const is = (a: Answer) => [a.is, ...(a.goes ?? []).map((o) => o.is)].filter((k): k is string => !!k), all = new Set(Object.values(def.answers).flatMap(is));
    for (const [key, a] of Object.entries(def.answers)) { if (!is(a).length) fail(`${id}, ${key}: it is ${f.name}, and this answer doesn't say which way it is (${Object.keys(f.ways).join(', ')})`); for (const k of is(a)) if (!(k in f.ways)) fail(`${id}, ${key}: "${k}" isn't a way that ${f.name} can go`); }
    for (const m of f.must) if (![m].flat().some((k) => all.has(k))) fail(`${id}: it isn't ${f.name} if nobody can ${[m].flat().join(' or ')}`);
    for (const d of Object.values(f.ways).flat()) if (d instanceof Feels) { if (!lines.has(d.act)) fail(`${id}: "${d.act}" is remembered, and has no line in text.ts`); if (typeof d.who === 'string' && !(d.who in parts)) fail(`${id}: ${f.name} has a "${d.who}", and nobody has the part`); }
  }
  say('title', def.title); say('words', def.words);
  for (const [key, a] of Object.entries(def.answers) as [string, Answer][]) {
    const under = names(a.if), ways: readonly Outcome[] = a.goes ?? [a], last = ways[ways.length - 1];
    say(`${key} answer`, a.say, under, byCode(a.if)); say(`${key} hint`, a.hint, under, byCode(a.if));
    if (a.booked !== undefined) { say(`${key} ledger`, a.booked, under, byCode(a.if)); if (a.cost === undefined) fail(`${id}, ${key}: the ledger has a line for a sum that it doesn't cost`); }
    if (a.cost !== undefined && !((typeof a.cost === 'string' ? a.cost : a.cost[0]) in parts)) fail(`${id}, ${key}: it costs a sum that there isn't`);
    if (a.goes && (last.when !== undefined && !(Array.isArray(last.when) && !last.when.length) || last.odds !== undefined)) fail(`${id}, ${key}: the last way that it can go isn't certain`);
    for (const [i, o] of ways.entries()) {
      say(`${key} ending ${i + 1}`, o.ends, [...under, ...names(a.goes ? o.when : undefined)], byCode(a.if) || byCode(a.goes ? o.when : undefined));
      if (o.ends === undefined && !o.tells && Object.keys(def.answers).length > 1) fail(`${id}, ${key}: way ${i + 1} has no ending`);
    }
    for (const d of [...(a.does ?? []), ...(a.goes ?? []).flatMap((o) => o.does ?? [])]) {
      if (d instanceof Feels && !lines.has(d.act)) fail(`${id}, ${key}: "${d.act}" is remembered, and has no line in text.ts`);
      if (d instanceof Result) for (const who of Object.values(d)) if (typeof who === 'string' && (d as unknown as { who?: unknown }).who === who && who !== 'you' && !(who in parts)) fail(`${id}, ${key}: it does something to "${who}", and there is no such part`);
    }
  }
}

// ---------------------------------------------------------------- as read
/** The ones that are brought when something has happened: what whoever brings them says. */
const kin = (c: Ctx, p: Person) => p.children.map((k) => c.w.people[k]).filter(isAlive);
const other = (c: Ctx, ok: (q: Person) => boolean) => { const all = Object.values(c.w.people).filter((q) => isAlive(q) && q.id !== c.w.player.charId && age(c.w, q) >= 18 && !isInside(c.w, q) && ok(q)); return all.length ? c.rng.pick(all) : undefined; };
const BROUGHT: Record<string, (c: Ctx, p: Person, n: number) => Cast | undefined> = {
  upbringing: (c, p) => { const k = kin(c, p).find((q) => age(c.w, q) >= 6 && age(c.w, q) < 14); return k && { child: k.id }; },
  christening: (c, p) => { const k = kin(c, p).find((q) => age(c.w, q) < 4); return k && { kid: k.id }; },
  came_of_age: () => ({}),
  house_ended: (c, p) => { const d = [p.father, p.mother].map((x) => P(c.w, x)).find((q) => q && !isAlive(q)); return d && { dead: d.id }; },
  telling: (c, p) => { const e = Object.values(c.w.people).find((q) => isAlive(q) && q.houseId === p.houseId && age(c.w, q) >= 45); return e && { occasion: 'Easter, 1950', text: 'Easter, 1950. The plates were cleared.', elder: e.id }; },
  marriage_offer: (c, p) => { const g = [p, ...kin(c, p)].find((q) => q.sex === 'm' && age(c.w, q) >= 19 && age(c.w, q) <= 40 && !isAlive(P(c.w, q.spouse))), b = g && other(c, (q) => q.sex === 'f' && !isAlive(P(c.w, q.spouse)) && q.houseId !== g.houseId && age(c.w, q) < 31); return b && { groom: g.id, bride: b.id }; },
  betrayed_spouse: (c, p) => { const s = P(c.w, p.spouse), l = isAlive(s) ? other(c, (q) => q.sex === p.sex) : undefined; return l && { spouse: s!.id, lover: l.id }; },
  affair_found: (c, p) => { const s = P(c.w, p.spouse); return isAlive(s) ? { spouse: s.id } : undefined; },
  romance_found: (c, p, n) => { const l = p.sex === 'm' || !isAlive(P(c.w, p.spouse)) ? other(c, (q) => q.sex !== p.sex && age(c.w, q) < 45) : undefined, f = l && P(c.w, l.father); return l && { lover: l.id, kin: isAlive(f) && f.id !== p.id && !isInside(c.w, f) ? f.id : '', pub: n % 2 }; },
  st_suitor_answer: (c, _p, n) => { const x = director.office.fill(c, director.scene('st_suitor')!, {}); return x && { daughter: x.daughter, man: x.man, kind: x.kind, good: n % 2 }; },
};
// whoever looks after a subject says here what its letters are brought with: brought/<subject>.ts, `export const BROUGHT = { name: (c, p, n) => cast }`
const here = join(dirname(fileURLToPath(import.meta.url)), 'brought');
if (existsSync(here)) for (const file of readdirSync(here).filter((n) => n.endsWith('.ts'))) Object.assign(BROUGHT, ((await import(join(here, file))) as { BROUGHT: typeof BROUGHT }).BROUGHT);
/** Who got the parts for somebody close, for a person to read through: is anybody in the list nonsense? */
const ties: Record<string, Record<string, number>> = {};
const slips: Slips = new Map(), told = new Map<string, number>(), heard = new Map<string, Set<string>>(), given = new Map<string, Set<string>>(), off: Record<string, number> = {};
const dropped = new Map<string, string>();
ears.refused = (_w, k, n) => { for (const x of n) off[`${k}: ${x}`] = (off[`${k}: ${x}`] ?? 0) + 1; };
const YEARS: Record<string, number[]> = { quick: [1927], v2: [1923], eras: [1927, 1931, 1933, 1937, 1943, 1949, 1953, 1965, 1970, 1977, 1983, 1988, 1997, 2008, 2014] };
for (const year of YEARS[mode] ?? [1926, 1948, 1975]) {
  const w = h.w!, c = h.c!, until = Math.round((year - 1920) * 365.25);
  w.player.auto = true; while (w.day < until) advanceDay(c); w.player.auto = false; w.pending = [];
  const all = Object.values(w.people).filter((p) => isAlive(p) && p.tier === 'full' && age(w, p) >= 16);
  for (const card of cards) {
    if (card instanceof OfALife) continue;   // the honest trades are lived through in a check of their own, letters and all (check:lives)
    // through the whole century, a card that has been told as often as it needs to be makes room for the ones that belong to one year
    if (mode === 'eras' && (told.get(card.id) ?? 0) >= tries) continue;
    let n = 0; const dead = c.rng.shuffle([...all]);
    // the cards of prison are told to a player who is in it, for as long as the test of him lasts
    const jailed = INSIDE_CARDS.some((k) => k.id === card.id);
    let held: Person | undefined;
    const free = () => { if (held) held.prisonUntil = undefined; held = undefined; };
    for (const [i, p] of dead.entries()) {
      if (n >= tries) break;
      w.day = until + [0, 95, 310, 340][i % 4]; // the feasts of the year, so that the letters about them are read
      free();
      if (!isAlive(p) || isJailed(w, p)) continue;
      if (jailed) { held = p; p.prisonUntil = w.day + 1000; }
      w.player.charId = p.id; w.player.houseId = p.houseId; w.player.marks = {}; w.player.delegate = undefined; w.pending = []; w.director = undefined; p.away = undefined;
      const brought = BROUGHT[card.id] as (typeof BROUGHT)[string] | undefined;
      // a quarrel in the family, every other time, for the ones that are about one
      const sibs = siblings(w, p).filter(isAlive); if (n % 2 && sibs.length) remember(w, p.id, sibs[0].id, { kind: 'wound', act: 'shamed', w: 30 });
      if (!brought && card.weight(c) <= 0) continue;
      let x: Cast | undefined;
      try { x = brought ? brought(c, p, told.get(card.id) ?? 0) : director.office.fill(c, card, {}); if (x) x = card.ready(c, x); if (x?.good !== undefined) x.good = n % 2; } catch (e) { fail(`${card.id} could not be cast: ${(e as Error).stack?.split('\n').slice(0, 3).join(' | ')}`); break; }
      if (!x) continue;
      for (const [k, part] of Object.entries(card.parts)) if (part instanceof Close) { const at = ties[`${card.id}.${k}`] ??= {}, tie = x[k] === undefined ? 'nobody' : part.say(c, x[k], 'kin', x); at[tie] = (at[tie] ?? 0) + 1; }
      // a sample may bring somebody who doesn't fit (a boss who has no capos today), and the game would drop it. That only matters if none ever fits
      const why = card.still(c, x) ? '' : [...card.needs.filter((f) => !f.holds(w)).map((f) => f.name), ...Object.entries(card.parts).filter(([k, q]) => x![k] !== undefined && x![k] !== '' && !q.holds(c, x![k], x!)).map(([k]) => k)].join(', ') || 'by its formula';
      if (why && brought) { dropped.set(card.id, why); continue; }
      n++; told.set(card.id, (told.get(card.id) ?? 0) + 1);
      try {
        if (why) fail(`${card.id}: it isn't so any more as soon as it has been cast, and would be dropped if it waited (${why})`);
        const full = { ...x }, ids = () => Object.entries(full).filter(([k]) => card.parts[k] instanceof PersonPart || card.parts[k]?.of === 'person').map(([, v]) => Number(v));
        for (const [k, part] of Object.entries(card.parts)) if (part instanceof Later && full[k] === undefined) full[k] = other(c, (q) => q.sex === (part.want.sex ?? x!.sex ?? q.sex))!.id;
        for (const { at, line, text } of card.everything(c, full)) {
          (heard.get(card.id) ?? heard.set(card.id, new Set()).get(card.id)!).add(line);
          if (!at.endsWith(' ledger')) lint(slips, `${card.id} ${at}`, text);   // a line in the ledger is half a sentence
          for (const f of audit(w, text, ids())) if (f.what !== 'gender') fail(`${card.id}, ${at}, told to ${p.outfitId === null ? 'nobody' : p.rank}: ${f.what}, ${f.why}: ${text.slice(0, 300)}`);
        }
        raise(c, card.id, x, true);
        const d = w.pending.find((q) => q.kind === card.id); if (!d) { fail(`${card.id} was cast, and then turned away at the desk`); continue; }
        const open = d.options.filter((o) => !o.off), used = given.get(card.id) ?? given.set(card.id, new Set()).get(card.id)!, o = open.find((q) => !used.has(q.key) && !used.has(q.key.replace(/\d+$/, ''))) ?? open[n % open.length];
        if (!o) { fail(`${card.id}: every answer is closed (${JSON.stringify(d.options)})`); continue; }
        used.add(o.key.replace(/\d+$/, '')); used.add(o.key);
        const out = resolveDecision(c, d.id, o.key);
        if (typeof out === 'string') lint(slips, `${card.id}/${o.key} result`, out);
      } catch (e) { fail(`${card.id} threw: ${(e as Error).stack?.split('\n').slice(0, 4).join(' | ')}`); }
    }
    free();
  }
}
for (const card of cards) {
  if (card instanceof OfALife) continue;
  if (!told.has(card.id) && dropped.has(card.id)) { fail(`${card.id}: it isn't so any more as soon as it has been brought, whoever it's about, and would be dropped every time (${dropped.get(card.id)})`); continue; }
  if (!told.has(card.id)) { if (mode === 'eras' || (only[0] && !mode)) fail(`${card.id} never found anybody to happen to${mode ? '' : ' (if it belongs to one time, add `eras` after the name)'}`); else console.log(`  not told in these years: ${card.id}`); continue; }
  const not = card.written().filter((l) => !heard.get(card.id)?.has(l.line)), un = Object.keys(card.def.answers).filter((k) => !given.get(card.id)?.has(k));
  if (not.length) console.log(`  not read this time: ${card.id}, ${not.map((l) => l.at).join('; ')}`);
  if (un.length) console.log(`  not answered this time: ${card.id}, ${un.join(', ')}`);
}
for (const [k, n] of Object.entries(off)) fail(`turned away at the desk ${n}x: ${k}`);
for (const [k, n] of Object.entries(ties)) console.log(`  somebody close, ${k}: ${Object.entries(n).sort((a, b) => b[1] - a[1]).map(([t, m]) => `${t} ${m}`).join(', ')}`);
bad += report(slips);
const none = cards.filter((k) => !k.def.formula).map((k) => k.id); if (none.length) console.log(`  no formula: ${none.join(', ')}`);
console.log(`${cards.length} cards, told ${[...told.values()].reduce((a, b) => a + b, 0)} times`);
console.log(bad ? `cards: ${bad} to put right` : 'cards: every one is whole, and true of whoever read it');
process.exit(bad ? 1 : 0);
