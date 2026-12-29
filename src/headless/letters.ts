// Does every letter pass through the Director, and is it true of the player who reads it? Run it after writing any letter, scene or
// Corner story. It fails when two letters share a name, when a letter or a scene goes round the gate, when one talks about a man as a
// woman (or the other way), when it names somebody who isn't there, and when it takes for granted something the player hasn't got: a
// capo, men of his own, a son. Half of the men in the life are made women first, so that a letter which never asks is caught.
//   npm run check:letters   (all four parts at once, about a minute; one of them: npx tsx src/headless/letters.ts [seed=4242] [part=all|gate|scenes|table|v2])
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { wire } from '../sim/wire';
import { SimHost } from '../sim/host';
import { advanceDay } from '../sim/tick';
import { clashes, letterKinds, resolveDecision } from '../sim/events';
import { allStories, castStory, tell } from '../sim/stories';
import { ears } from '../sim/ears';
import { FACTS } from '../sim/director';
import { wants } from '../sim/fits';
import { age, isAlive, isJailed } from '../sim/world';
import { cornerOf } from '../sim/corner/kit';
import { answersTo, courtMonthly, story } from '../sim/corner/court';
import type { Person, World } from '../sim/types';
import { installV2 } from '../sim/v2';
import { watch } from './truth';

const seed = Number(process.argv[2] ?? 4242), part = process.argv[3] ?? 'all', on = (p: string) => part === 'all' || part === p;
let bad = 0;
const fail = (s: string) => { bad++; console.log(`FAIL ${s}`); };

/** Sentences that the reader gets wrong, looked at by hand: the "he" in them is somebody else. */
const LOOKED_AT: RegExp[] = [
  // the news: a good turn is about the one it was done for, and a wing belongs to whoever has it
  / had (?:his|her) .+ (?:barred|out of the lockup|home)/, /under (?:his|her) wing/, / gave (?:his|her) .*work at/, / gave (?:him|her) work/, / married .+ at /,
  // scenes
  /asks? how (?:she|he) is/, /She is good, he says/, /very nice manners/, /put down the pot/, /which wobbles/, /in a fur collar/, /^(?:He|She) gets it\.|He gets it\./, /complains about her cooking/, /kissed .+ on both cheeks/, /told him twice/, /dusts the saints/, /run errands for the club, whistling/, /in one plain sentence/, /speaks a little English/, /in front of the whole family, so that/, /He will probably say yes/, /His people and yours have done business/,
  /to thank (?:him|her) in/, /looked at you for a long time when you told/, /^(?:He|She) is \d+\.$/,
  /hadn't come to ask you for that/, /come to ask if you'd mind/,
  // the table
  /never cooked/, /out for bread on Tuesday/, /come and sit by it/, /her roof was dangerous/, /she has mentioned it again/, /scratching, and he's nineteen/, /in the side chapel/, /in a pawn shop between/, /travelled in linoleum/, /boy has come home without his shoes/, /He's in the Pacific/, /He's sold the television/, /two wills and another family/, /called you something else/, /ask if you've seen her/, /he's being tested/, /the little one's books/, /worst plumber|He's a plumber|your place on Monday|kissed the floor/,
];

// ---------------------------------------------------------------- the gate: there is one way on to the desk, and one way to cast a scene
const root = join(dirname(fileURLToPath(import.meta.url)), '../sim');
if (on('gate')) {
  for (const f of readdirSync(root, { recursive: true }) as string[]) {
    if (!f.endsWith('.ts')) continue;
    const s = readFileSync(join(root, f), 'utf8');
    if (f !== join('directors', 'letter.ts') && /\bpending\.(?:push|unshift|splice\([^)]*,[^)]*,)/.test(s)) fail(`${f} puts a letter on the desk itself. Use raise(), so that the Director sees it.`);
    if (f !== join('stories', 'kit.ts') && !f.startsWith(`director${sep}`) && /\.cast\(c\b/.test(s)) fail(`${f} casts a scene itself. Use castStory(), so that the Director sees who is in it.`);
  }
  if (new Set(FACTS.map((n) => n.name)).size !== FACTS.length) fail('two facts about the player share a name');
}

const seen = watch({ mixed: true }), turned: Record<string, number> = {};
ears.refused = (_w, k, n) => { for (const x of n) { const q = `${k}: ${x}`; turned[q] = (turned[q] ?? 0) + 1; } };
const grown = (w: World) => Object.values(w.people).filter((p) => isAlive(p) && p.tier === 'full' && age(w, p) >= 16);
const RANKS = ['none', 'associate', 'soldier', 'capo', 'underboss', 'boss'];
const rankOf = (p: Person) => (p.outfitId === null ? 'none' : p.rank ?? 'none');

/** Deals the Corner's table again and again to one player, and reads all that is on it. */
function table(h: SimHost, p: Person, times: number): number {
  const w = h.w!, c = h.c!; let n = 0;
  w.player.charId = p.id; w.player.houseId = p.houseId; w.player.corner = undefined; w.player.manner = undefined;
  for (let i = 0; i < times; i++) {
    w.pending = []; const k = cornerOf(w); k.waiting = []; courtMonthly(c);
    for (const x of k.waiting) {
      n++; const s = story(w, x), all = [`${s.title}. ${s.text}`, ...answersTo(w, x).map((a) => `${a.label}. ${a.hint}`)];
      for (const t of all) ears.answer?.(w, { id: 0, kind: `table ${x.k}`, day: w.day, title: '', text: '', options: [], ctx: { a: x.who, b: x.about ?? -1 } } as never, t);
    }
  }
  w.pending = [];
  return n;
}

// ---------------------------------------------------------------- the scenes, told to a player of every rank, and the table
if (on('scenes') || on('table')) {
  const h = new SimHost(); h.newGame({ seed });
  const told = new Map<string, number>(); let dealt = 0;
  for (const year of [1924, 1943, 1974]) {
    const w = h.w!, c = h.c!, until = Math.round((year - 1920) * 365.25);
    const ear = { ...ears }; ears.letter = ears.answer = ears.line = undefined;
    w.player.auto = true; while (w.day < until) advanceDay(c); w.player.auto = false; w.pending = [];
    Object.assign(ears, ear);
    const all = grown(w), by = RANKS.map((r) => c.rng.shuffle(all.filter((p) => rankOf(p) === r)));
    const women = c.rng.shuffle(all.filter((p) => p.sex === 'f'));
    if (on('scenes')) for (const s of allStories()) for (const pool of [...by, women]) {
      let n = 0;
      for (const p of pool.slice(0, 40)) {
        if (n >= 1) break;
        if (!isAlive(p) || isJailed(w, p) !== (s.where === 'inside')) continue;
        w.player.charId = p.id; w.player.houseId = p.houseId; w.pending = []; p.away = undefined;
        if ((typeof s.weight === 'function' ? s.weight(c, p) : s.weight ?? 1) <= 0 && s.weight !== 0) continue;
        const x = castStory(c, s, p); if (!x) continue;
        n++; told.set(s.key, (told.get(s.key) ?? 0) + 1); tell(c, s, x, true);
        const d = w.pending.find((q) => q.kind === `st_${s.key}`); if (!d) { fail(`${s.key} was cast, and then turned away at the desk`); continue; }
        const o = d.options.filter((q) => !q.off)[told.get(s.key)! % Math.max(1, d.options.filter((q) => !q.off).length)]; if (o) resolveDecision(c, d.id, o.key);
      }
    }
    if (on('table')) for (const pool of by.slice(1)) for (const p of pool.filter((q) => isAlive(q) && !isJailed(w, q)).slice(0, 2)) dealt += table(h, p, 14);
  }
  console.log(`scenes: ${told.size} of ${allStories().length} told, ${[...told.values()].reduce((a, b) => a + b, 0)} times. The table: ${dealt} people came`);
}

// ---------------------------------------------------------------- the second edition: a gang on a corner has no capo, and nobody may say that it has
installV2(); wire();
if (clashes.length) fail(`two letters are called ${[...new Set(clashes)].join(' and ')}: the second has replaced the first`);
// every letter is known by now, in both editions
if (on('gate')) {
  // the Director knows nobody: its own files say no letter, rank or kind of business, and import nothing that does
  const names = new Set(letterKinds()), ranks = ['associate', 'soldier', 'capo', 'consigliere', 'underboss', 'boss'];
  if (names.size < 300) fail('the letters are not wired, so the Director\'s files could not be read against them');
  for (const f of readdirSync(join(root, 'director'))) {
    const code = readFileSync(join(root, 'director', f), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '');
    for (const [, from] of code.matchAll(/from '([^']+)'/g)) if (!/^\.\/\w+$|^\.\.\/(?:types|world)$/.test(from)) fail(`director/${f} imports ${from}. The Director doesn't know who works for it.`);
    for (const [, said] of code.matchAll(/['"`]([^'"`\n]+)['"`]/g)) if (names.has(said) || ranks.includes(said)) fail(`director/${f} says "${said}". That belongs to whoever looks after it.`);
    if (/\.rank\b|\.kind\.startsWith/.test(code)) fail(`director/${f} looks at a rank or at how a name begins.`);
  }
  // and the ones who work for it don't know each other
  const files = (readdirSync(root, { recursive: true }) as string[]).filter((f) => f.endsWith('.ts') && !f.startsWith(`director${sep}`)).map((f) => ({ f, s: readFileSync(join(root, f), 'utf8') }));
  const subs = files.filter((x) => /extends SubDirector\b/.test(x.s)).map((x) => x.f.replace(/(?:[\\/]index)?\.ts$/, ''));
  for (const { f, s } of files) if (subs.includes(f.replace(/(?:[\\/]index)?\.ts$/, ''))) for (const [, from] of s.matchAll(/from '(\.[^']+)'/g)) { const at = join(dirname(f), from); if (subs.includes(at)) fail(`${f} imports another sub-director, ${at}. Use director.callOut, or leave something in the city.`); }
}
if (on('v2')) for (const path of ['street', 'boat']) {
  const h = new SimHost(); h.command({ c: 'new', opts: { seed, path, heritage: 'italian' } as never });
  const w = h.w!, end = w.day + 400; let first = 0;
  if (path === 'street') { const p = w.people[w.player.charId], keep = w.player.corner; if (p.rank !== 'boss' || !wants(w, 'The man plays cards with your own capo.').length) fail('the gate would let a gang leader be told about "your own capo"'); first = table(h, p, 60); w.player.corner = keep; }
  while (w.day < end && !w.ended) {
    w.player.talk = undefined; w.player.room = undefined; h.step(5);
    for (let i = 0; i < 12 && w.pending.length; i++) { const d = w.pending[0], os = d.options.filter((o) => !o.off); if (os.length) resolveDecision(h.c!, d.id, os[(w.day + i) % os.length].key); else w.pending.shift(); }
  }
  const p = w.people[w.player.charId]; if (!w.ended && isAlive(p)) console.log(`${path}: ${p.rank} of ${w.outfits[p.outfitId ?? -1]?.name ?? 'nobody'}, ${first + table(h, p, 60)} came to the table`);
}

for (const f of [...seen.values()].sort((a, b) => a.what.localeCompare(b.what) || a.where.localeCompare(b.where))) if (!LOOKED_AT.some((r) => r.test(f.text))) fail(`${f.what} [${f.where}, told to ${f.rank || 'nobody'}] ${f.why}: ${f.text.slice(0, 260)}`);
for (const [k, n] of Object.entries(turned)) console.log(`  turned away at the gate ${n}x ${k}`);
console.log(bad ? `letters: ${bad} to put right` : 'letters: every one passes the Director');
process.exit(bad ? 1 : 0);
