// Every story and every night by the hour, read without playing it: a name that nothing answers to is a chapter that never comes, or a line
// that is never said, and playing doesn't always show it. It looks at chapters, beats, answers, parts, deeds, gauges, things, drawings and
// sounds, and at what one story says about another. A second for all of them.
//   npx tsx src/headless/v2names.ts            STORY=v2_ship or VIGIL=narrows   only that one
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { installV2 } from '../sim/v2';
import { ASKS } from '../sim/v2/annex/asks';
import { LONG_STORIES } from '../sim/v2/annex/long';
import { VISIT } from '../sim/v2/annex/data/visit';
import { fact } from '../sim/director/facts';
import type { Result } from '../sim/cards/results';
import { asksFor, linesOf, type Say } from '../sim/cards/say';
import type { When } from '../sim/cards/stage';
import type { Answer } from '../sim/cards/card';
import { STORIES, type Story } from '../sim/v2/scenes/kit';
import { SET_PIECES } from '../sim/v2/scenes/shelves';
import { VIGILS, type Vigil } from '../sim/v2/vigils/kit';

installV2(); void SET_PIECES;
let bad = 0; const said = new Set<string>(), no = (what: string) => { if (said.has(what)) return; said.add(what); bad++; console.log(`  NO  ${what}`); };
const walk = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = `${d}/${f}`; return statSync(p).isDirectory() ? walk(p) : /\.tsx?$/.test(f) ? [p] : []; });
const files = walk('src/sim/v2').map((path) => ({ path, text: readFileSync(path, 'utf8').replace(/^\s*(\/\/|\*|\/\*).*$/gm, '') }));
const art = readFileSync('src/ui/art.tsx', 'utf8'), ART = new Set([...art.slice(0, art.indexOf(';', art.indexOf('ArtKey'))).matchAll(/'([a-z]+)'/g)].map((m) => m[1]));
const room = readFileSync('src/ui/stage/room.ts', 'utf8'), SOUND = (name: string) => new RegExp(`(['"\` ,{(]|\\b)${name}(['"\`]|:| *\\()`).test(room);
/** The files that a story or a night is written in, with whatever they bring in from beside them. */
const written = (mark: string): string => {
  const own = files.filter((f) => f.text.includes(mark)), called = own.flatMap((f) => [...f.text.matchAll(/export const ([A-Z]\w+) = new (?:Story|Vigil)\('(\w+)'/g)].filter((m) => mark.includes(`'${m[2]}'`)).map((m) => m[1]));
  return files.filter((f) => own.includes(f) || called.some((n) => new RegExp(`\\b${n}\\b`).test(f.text))).map((f) => f.text).join('\n');
};
/** Is a name put together there, out of the beginning of it and something else? `mirrors_${who}` */
const made = (text: string, name: string) => [...text.matchAll(/`(\w{2,})\$\{/g)].some((m) => name.startsWith(m[1]));
const isFact = (k: string) => { try { fact(k); return true; } catch { return false; } };

/** The names in a condition, and what each has to be. */
const names = (when: When | undefined): string[] => (typeof when === 'string' ? [when.replace(/^!/, '')] : Array.isArray(when) ? (when as When[]).flatMap(names) : []);
interface Known { id: string; parts: Set<string>; marks: { has(k: string): boolean }; about: (r: Result, at: string) => void }
function condition(k: Known, at: string, when: When | undefined) {
  for (const n of names(when)) {
    const [key, is] = n.split(':'); if (k.parts.has(key)) continue;
    if (is === undefined) { if (!isFact(key)) no(`${at}: "${n}" is neither a part nor a fact${k.marks.has(key) ? `. It's a mark: say what it has to be ("${key}:yes"), or put it in \`later\`` : ''}`); }
    else if (!k.marks.has(key)) no(`${at}: nothing ever sets "${key}" (${n})`);
  }
}
function line(k: Known, at: string, say: Say | undefined, parts: Record<string, never>) {
  if (say === undefined) return;
  for (const l of linesOf(say)) {
    const text = typeof l === 'string' ? l : l[1]; if (typeof l !== 'string') condition(k, at, l[0]);
    const a = asksFor(text, parts); for (const w of a.whens) condition(k, at, w); for (const u of a.unknown) no(`${at}: "${u}" is neither a part nor a word`);
  }
}
const strings = (r: object): [string, string][] => Object.entries(r).filter((e): e is [string, string] => typeof e[1] === 'string');
function answers(k: Known, at: string, all: Record<string, Answer>, parts: Record<string, never>) {
  for (const [key, a] of Object.entries(all)) {
    const here = `${at}:${key}`; for (const t of [a.say, a.hint, a.ends] as (Say | undefined)[]) line(k, here, t, parts); condition(k, here, a.if);
    const cost = Array.isArray(a.cost) ? a.cost[0] : a.cost; if (typeof cost === 'string' && !k.parts.has(cost)) no(`${here}: it costs "${cost}", and there's no such sum`);
    for (const o of [a, ...(a.goes ?? [])] as Answer[]) { line(k, here, o.ends, parts); condition(k, here, (o as { when?: When }).when); for (const d of o.does ?? []) if (typeof d === 'object') { for (const [f, v] of strings(d)) if (['who', 'of', 'sum', 'about'].includes(f) && v !== 'you' && !['Name', 'Noise'].includes(d.constructor.name) && !k.parts.has(v) && !k.marks.has(v)) no(`${here}: ${d.constructor.name} is about "${v}", and nobody has that part`); k.about(d, here); } }
  }
}
/** What a story or a night writes down as it goes, by whatever means: its name is in the source somewhere that isn't a condition. */
class Marks { private readonly text: string; private readonly more = new Set<string>(); constructor(text: string) { this.text = text.replace(/\[!?\w+:[\w,]+ ?\?/g, '[').replace(/(['"`])!?\w+:[\w,]+\1/g, ''); } add(k: string) { this.more.add(k); } has(k: string) { return this.more.has(k) || made(this.text, k) || new RegExp(`['"\`]${k}['"\`]|\\b${k}\\s*:|\\bx\\.${k}\\b|\\bcast\\.${k}\\b|\\{ ${k}\\b|, ${k}[,\\s}]`).test(this.text); } }

const past = (at: string, story: string, what?: string, part?: string) => {
  const s = STORIES.get(story); if (!s) { no(`${at}: there's no story called "${story}"`); return; }
  if (part !== undefined && !(part in { ...s.def.cast, ...s.def.later }) && !written(`'${story}'`).includes(`'${part}'`)) no(`${at}: nobody in ${story} has the part of "${part}"`);
  if (what === undefined) return; const [ch, a] = what.split(':');
  if (a !== undefined) { if (!s.chapters[ch]) no(`${at}: ${story} has no chapter "${ch}" (${what})`); else if (!s.chapters[ch].own.answers[a]) no(`${at}: ${story} has no answer "${what}"`); }
  else if (!s.chapters[ch] && !Object.values(s.chapters).some((c) => c.own.answers[ch])) no(`${at}: ${story} has no chapter or ending "${ch}"`);
};
function others(at: string, text: string) {
  for (const m of text.matchAll(/\b(?:lived|pastOf|metIn|Again)\((?:[a-z.]*w, )?'(v2_\w+)'(?:, '([\w:]+)')?/g)) past(at, m[1], /lived/.test(m[0]) ? m[2] : undefined, /metIn|Again/.test(m[0]) ? m[2] : undefined);
}

function readStory(s: Story) {
  const text = written(`'${s.id}'`), marks = new Marks(text), chapters = new Set([...Object.keys(s.chapters), ...Object.keys(s.def.doors ?? {})]), told = new Set<string>([s.def.first]);
  const k: Known = { id: s.id, parts: new Set(Object.keys({ ...s.def.cast, ...s.def.later })), marks, about: (r, at) => {
    if ('chapter' in r) { const to = String(r.chapter); told.add(to); if (!chapters.has(to)) no(`${at}: there's no chapter called "${to}"`); }
    if ('deed' in r && !s.def.deeds?.[String(r.deed)]) no(`${at}: there's no deed called "${String(r.deed)}"`);
    if ('vigil' in r) { const v = r.vigil as Vigil; marks.add(v.key); for (const g of v.def.gives ?? []) marks.add(g); }
  } };
  for (const ch of Object.values(s.chapters)) for (const a of Object.values(ch.own.answers)) for (const o of [a, ...(a.goes ?? [])]) for (const d of o.does ?? []) if (typeof d === 'object' && 'vigil' in d) { const v = d.vigil as Vigil; marks.add(v.key); for (const g of v.def.gives ?? []) marks.add(g); }
  for (const taken of ['run', 'me', 'you', 'wait']) if (k.parts.has(taken) || new RegExp(`(?:Marks|Keeps)\\('${taken}'`).test(text)) no(`${s.id}: "${taken}" is a name that the engine uses itself`);
  if (!chapters.has(s.def.first)) no(`${s.id}: it begins with "${s.def.first}", and there's no such chapter`);
  for (const ch of Object.values(s.chapters)) {
    const parts = ch.parts as Record<string, never>, own = ch.own; line(k, ch.id, own.title as Say, parts); line(k, ch.id, own.words, parts); answers(k, ch.id, own.answers, parts);
    for (const p of [...own.with ?? [], ...own.meets ?? []]) if (!k.parts.has(p)) no(`${ch.id}: it asks for "${p}", and there's no such part`);
    if (own.broken) { told.add(own.broken); if (!s.chapters[own.broken]) no(`${ch.id}: without them it goes to "${own.broken}", and there's no such chapter`); }
    if (typeof own.art === 'string' && !ART.has(own.art)) no(`${ch.id}: there's no drawing called "${own.art}"`);
    for (const d of own.opens ?? []) if (typeof d === 'object') k.about(d, ch.id);
  }
  for (const key of Object.keys(s.chapters)) if (!told.has(key) && !made(text, key) && (text.match(new RegExp(`['"\`]${key}['"\`]`, 'g')) ?? []).length === 0) no(`${s.id}_${key}: nothing leads to it`);
  for (const m of text.matchAll(/\bsaid\('([\w:]+)'\)/g)) { const [ch, a] = m[1].split(':'), of = [...STORIES.values()].filter((x) => text.includes(`'${x.id}'`)); if (!of.some((x) => x.chapters[ch] && (a === undefined || x.chapters[ch].own.answers[a]))) no(`${s.id}: said('${m[1]}'), and there's no such answer`); }
  others(s.id, text);
}

function readVigil(v: Vigil) {
  const text = written(`new Vigil('${v.key}'`), d = v.def, parts = v.all as Record<string, never>, marks = new Marks([text, ...[...STORIES.values()].filter((s) => Object.values(s.chapters).some((ch) => Object.values(ch.own.answers).some((a) => [a, ...(a.goes ?? [])].some((o) => o.does?.some((r) => typeof r === 'object' && 'vigil' in r && r.vigil === v))))).map((s) => written(`'${s.id}'`))].join('\n')), at = (k: string) => `${v.key}/${k}`;
  // (what the story that puts it on brings is there as well)
  const k: Known = { id: v.key, parts: new Set([...Object.keys(v.all), 'one']), marks, about: (r, here) => {
    const is = (f: string, in_: Record<string, unknown> | undefined, what: string) => { const x = (r as unknown as Record<string, unknown>)[f]; if (typeof x === 'string' && !(x in (in_ ?? {})) && !new RegExp(`\\bv\\.g\\.${x} =`).test(text)) no(`${here}: there's no ${what} called "${x}"`); };
    is('beat', d.beats, 'beat'); is('end', d.ends, 'ending'); is('gauge', d.gauges, 'gauge'); is('thing', d.things, 'thing');
  } };
  if (!d.beats[d.first]) no(`${v.key}: it begins with "${d.first}", and there's no such beat`); if (typeof d.hub === 'string' && !d.beats[d.hub]) no(`${v.key}: it goes back to "${d.hub}", and there's no such beat`);
  for (const t of [d.title, d.where]) line(k, v.key, t, parts);
  for (const [key, b] of Object.entries(d.beats)) {
    line(k, at(key), b.title, parts); line(k, at(key), b.words, parts); line(k, at(key), b.says?.t, parts); condition(k, at(key), b.if);
    if (b.noise && !SOUND(b.noise)) no(`${at(key)}: there's no sound called "${b.noise}"`);
    if (typeof b.answers !== 'function') { answers(k, at(key), b.answers as Record<string, Answer>, parts); for (const [x, a] of Object.entries(b.answers)) { line(k, `${at(key)}:${x}`, a.why, parts); if (a.needs && !d.things?.[a.needs]) no(`${at(key)}:${x}: there's no thing called "${a.needs}"`); if (a.noise && !SOUND(a.noise)) no(`${at(key)}:${x}: there's no sound called "${a.noise}"`); } }
  }
  for (const [key, e] of Object.entries(d.ends)) { line(k, `${v.key} end ${key}`, e.words, parts); if (new Set([...text.matchAll(new RegExp(`['"\`]${key}['"\`]`, 'g'))]).size === 0) no(`${v.key}: nothing leads to the ending "${key}"`); for (const r of e.does ?? []) if (typeof r === 'object') k.about(r, `${v.key} end ${key}`); }
  if (d.tune && !SOUND(d.tune)) no(`${v.key}: there's no tune called "${d.tune}"`);
  const calls = (re: RegExp, in_: Record<string, unknown> | undefined, what: string) => { for (const m of text.matchAll(re)) if (!(m[1] in (in_ ?? {})) && !new RegExp(`\\bv\\.g\\.${m[1]} =`).test(text)) no(`${v.key}: there's no ${what} called "${m[1]}"`); };
  calls(/\bs\.to\('(\w+)'/g, d.beats, 'beat'); calls(/\bs\.end\('(\w+)'/g, d.ends, 'ending'); calls(/\b[sq]\.(?:add|g)\('(\w+)'/g, d.gauges, 'gauge'); calls(/\b[sq]\.(?:has|gets|uses)\('(\w+)'/g, d.things, 'thing');
  for (const m of text.matchAll(/\b[sq]\.(?:seen|times)\('([\w]+)(?::(\w+))?'/g)) { const b = d.beats[m[1]]; if (!b) no(`${v.key}: seen('${m[0].split("'")[1]}'), and there's no such beat`); else if (m[2] && typeof b.answers !== 'function' && !b.answers[m[2]]) no(`${v.key}: seen('${m[1]}:${m[2]}'), and there's no such answer`); }
  others(v.key, text);
}

const { STORY, VIGIL } = process.env, stories = [...new Set([...SET_PIECES, ...ASKS, ...LONG_STORIES, VISIT])];
if (!VIGIL) for (const s of stories) if (!STORY || s.id === STORY) readStory(s);
if (!STORY) for (const v of VIGILS.values()) if (!VIGIL || v.key === VIGIL) readVigil(v);
console.log(bad ? `${bad} to put right` : 'Every name in them answers to something.'); process.exit(bad ? 1 : 0);
