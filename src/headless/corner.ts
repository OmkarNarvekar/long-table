// The corner (src/sim/corner). Part A puts every person who could come to the table in the chair and reads all that can be said to
// them, now and years later. Part B plays some years, pressing whatever the page offers, and reads the page every month. Part C checks
// the promises: nobody leaves without a second word, three seats an evening, the envelope, the attacks, the way he usually is.
// Usage: npx tsx src/headless/corner.ts [seed=4242] [years=8]
import { SimHost } from '../sim/host';
import { cornerAct, cornerView, type CornerView } from '../sim/corner/view';
import { cornerMonthly } from '../sim/corner';
import { cornerOf, oldMan } from '../sim/corner/kit';
import { CASES, QUARRELS } from '../sim/corner/cases';
import { AGAIN, CATCHES, LATER, LEFT, LEFT_IT, LET_GO, NEEDS, NEITHER, REFUSED, RETURNS, ROOM, SEATED, type Room } from '../sim/corner/asks';
import { about, courtAct, options, story, tell, sexFor } from '../sim/corner/court';
import { formulaOf, FORMULAS } from '../sim/corner/formulas';
import { kinOf } from '../sim/corner/court';
import { castRows } from '../sim/view';
import { DREAMS } from '../sim/corner/life';
import { ANGLES, angleText, envelopeMonthly } from '../sim/corner/money';
import { REGS, regTell } from '../sim/corner/places';
import { HDEF, holdText, yearly, holdingsMonthly, marketMonthly, marketOf, offerOf, tideOf } from '../sim/corner/holdings';
import { HOLDS } from '../sim/data/holdings';
import { dayOf } from '../sim/calendar';
import { hardness, ownPlaces } from '../sim/corner/raids';
import { TYPES, TYPE_KEYS } from '../sim/corner/types2';
import { fitsOf } from '../sim/corner/types2';
import { SPECIAL } from '../sim/data/ladders';
import { ALL } from '../sim/data/rackets';
import { POSTS } from '../sim/data/houses';
import { takers } from '../sim/connected';
import { assignCrews } from '../sim/family';
import { houseAct } from '../sim/house';
import { members } from '../sim/outfits';
import { claimVenue } from '../sim/street';
import { raise, resolveDecision } from '../sim/events';
import { director } from '../sim/director';
import { Letter } from '../sim/directors/letter';
import { isAlive, type Ctx } from '../sim/world';
import type { Choice, DeskView } from '../sim/force/view';
import { lint, report, type Slips } from './slips';

const seed = Number(process.argv[2] ?? 4242), years = Number(process.argv[3] ?? 8);
let failures = 0;
const slips: Slips = new Map();
const say = (ok: boolean, what: string, detail = '') => { console.log(`${ok ? '  ok  ' : '  FAIL'} ${what}${detail ? ` (${detail})` : ''}`); if (!ok) failures++; };
const read = (where: string, s: string | undefined) => { if (s) { lint(slips, where, s); if (/[{}]|\|\|/.test(s)) lint(slips, where, `Something is undefined in ${s}`); } return s ?? ''; };

const host = new SimHost();
host.command({ c: 'new', opts: { seed } as never });
{ const w = host.w!; w.player.auto = true; const to = w.day + 2 * 365; while (w.day < to) { w.pending = []; w.player.room = undefined; w.player.talk = undefined; host.step(60); } }
const w = () => host.w!, c = (): Ctx => host.c!;
{
  const x = w(), pl = x.people[x.player.charId], o = Object.values(x.outfits).filter((q) => !q.dissolved && q.kind === 'family').sort((a, b) => members(x, b).length - members(x, a).length)[0];
  if (pl.outfitId !== null && x.outfits[pl.outfitId].boss === pl.id) { const old = x.outfits[pl.outfitId]; old.boss = members(x, old).find((p) => p.id !== pl.id)?.id; if (old.boss !== undefined) x.people[old.boss].rank = 'boss'; }
  pl.outfitId = o.id; pl.rank = 'soldier'; pl.standing = 50; pl.wealth = 60000; pl.cheat = { immortal: true }; pl.prisonUntil = undefined; pl.inside = undefined; if (!pl.traits.includes('made')) pl.traits.push('made');
  x.player.auto = false; x.pending = []; x.player.delegate = {}; host.command({ c: 'load', world: JSON.parse(JSON.stringify({ ...x, idx: undefined })) });
  assignCrews(c(), w().outfits[o.id]);
  const vs = w().venues.filter((v) => v.kind !== 'track' && v.kind !== 'pier').sort((a, b) => Number(b.hood === pl.hood) - Number(a.hood === pl.hood) || a.hood - b.hood || a.id - b.id).slice(0, 5);
  for (const v of vs) { claimVenue(c(), v, w().outfits[o.id], true); v.racket ??= 'numbers'; v.manager = pl.id; v.closedUntil = undefined; w().player.ap = 60; houseAct(c(), v.id, 'take'); for (const k of POSTS) { const t = takers(w(), v, k)[0]; if (t) { w().player.ap = 60; houseAct(c(), v.id, 'post', k, t.id); } } }
}
const pl = () => w().people[w().player.charId];

console.log('A. Everybody who could sit down');
{
  const x = w(), k = cornerOf(x), folk = Object.values(x.people).filter((p) => isAlive(p) && p.outfitId === null && x.day - p.born > 9000), men = folk.filter((p) => p.sex === 'm'), women = folk.filter((p) => p.sex === 'f');
  let n = 0;
  const all = [...CASES.map((q) => q.k), ...QUARRELS.map((_, i) => `q:${i}`), ...NEEDS.flatMap((q, i) => CATCHES.filter((_, j) => (i + j) % 5 === 0).map((r) => `n:${q[0]}:${r[0]}`))];
  // the relatives in it are real, so a story goes to people who have one; and to one who hasn't, if it can be about somebody passing through
  const untold: string[] = [], who = new Map<string, Set<string>>();
  const askers = (key: string, sex: 'm' | 'f') => {
    const f = formulaOf(key), l = sex === 'm' ? men : women, one = l[n % l.length]; if (!f) return [{ p: one, kin: undefined as typeof one | undefined }];
    const at = n % l.length, with1 = [...l.slice(at), ...l.slice(0, at)].map((p) => ({ p, kin: f.cast(x, p)[0] })).filter((y) => y.kin).slice(0, 2), none = f.needs ? undefined : l.find((p) => !f.cast(x, p).length);
    return [...with1, ...(none ? [{ p: none, kin: undefined }] : [])];
  };
  for (const key of all) { let told = 0; for (const { p, kin } of [...askers(key, 'm'), ...askers(key, 'f')]) for (const back of [undefined, 'well', 'ill']) {
    const d = CASES.find((q) => q.k === key), [one, two] = sexFor(key), b = (two === 'f' ? women : men)[(n + 3) % 40]; if (one && p.sex !== one) { n++; continue; } if (back && d && !d[back as 'well']) continue;
    const wt = { id: 9000 + n, k: key, who: p.id, about: b.id, v: n % 6, kin: kin?.id, since: x.day, until: x.day + 60, ...(back ? { back: { k: key, o: back, day: x.day - 2000 } } : {}) };
    const s = story(x, wt), K = kinOf(x, wt); read('case', s.title); read('case', s.text);
    for (const o of options(x, wt)) { read('answer', tell(o.label, p, b, '', K)); read('answer', tell(o.hint, p, b, '', K)); for (const t of o.out.split('||')) read('outcome', tell(t, p, b, '', K)); }
    read('about', `It's about ${about(x, wt) ?? 'something that nobody has said'}.`);
    if (d) read('gone', tell(d.gone, p, b, '', K)); n++; told++;
    if (kin) { const row = castRows(x, [p, b, kin]).find((r) => r.ref.id === kin.id); read('who', row?.line); const l = who.get(key) ?? new Set(); if (l.size < 3) l.add(`${p.first} ${p.last}, ${K.kin} (${row?.line})`); who.set(key, l); }
  } if (!told) untold.push(key); }
  if (process.argv.includes('who')) for (const [key, l] of who) console.log(`       ${key}: ${[...l].join(' | ')}`);
  say(untold.length <= 2, 'every story about a relative found somebody real for it', untold.length ? `nobody in this city for ${untold.join(', ')}` : `${who.size} of them`);
  // a relative who is typed into a story can't be looked up, so he is a gap for the formula to fill
  const KIN = "son|daughter|nephew|niece|brother|sister|cousin|uncle|aunt|wife|husband|mother|father|grandson|granddaughter|grandmother|grandfather|brother-in-law|sister-in-law|son-in-law";
  // the brother on the boat lives here once he has been let in; the rest belong to nobody who has a name
  const PASSING = ['{f} has a brother on a boat', 'think that it\'s his wife', 'his father\'s jacket', 'It\'s his brother-in-law', 'The other lady has gone back to her mother\'s'];
  const typed: string[] = [], look = (key: string, t: string) => { for (const m of t.matchAll(new RegExp(`(?:\\{(?:f|n|x)\\}'s|\\{(?:f|n|he)\\} (?:has|has got|'s got) (?:a|an|two)|\\{his\\}|\\b(?:his|her|my)) (?:(?:\\w+) )?(?:${KIN})s?\\b`, 'gi'))) if (!m[0].includes('{kin}') && !PASSING.some((q) => t.includes(q))) typed.push(`${key}: ${m[0]} (${t.slice(Math.max(0, m.index - 30), m.index + 60)})`); };
  for (const d of CASES) for (const t of [...d.tells, d.gone, d.well, d.ill, ...d.opts.flatMap((o) => [o[1], o[2], o[4]])]) if (t) look(d.k, t);
  for (const q of NEEDS) look(`n:${q[0]}`, q.filter((y) => typeof y === 'string').join(' ')); for (const q of CATCHES) look(`c:${q[0]}`, q.filter((y) => typeof y === 'string').join(' '));
  console.log(typed.join('\n'));
  say(!typed.length, 'no story at the table talks about a relative nobody can look up', `${typed.length} do`);
  void FORMULAS;
  say(n > 300, 'every trouble, quarrel and small thing can be told, and told again years later', `${n} read`);
  const p = men[1], f = women[1]; for (const d of ANGLES) for (const q of [p, f]) for (const t of [d.tell, d.won, d.lost, d.copy]) read('angle', angleText(x, { id: 1, k: d.k, who: q.id, place: 'the Copper Kettle', hood: 0, since: 0, until: 0 }, t));
  for (const d of REGS) for (const q of [p, f]) for (const t of [d.line, d.tip, d.ask, d.got]) read('regular', regTell(t, q));
  for (const l of [...ALL.flatMap((r) => r.ladder), ...Object.values(SPECIAL)]) { read('work', l.won); read('work', l.lost); read('work', l.desc); read('work', l.act); }
  for (const d of DREAMS) { read('dream', d.done); read('dream', d.line); }
  for (const t of TYPE_KEYS) { const d = TYPES[t]; for (const q of [d.line, d.end, d.tip, d.opens, d.shuts, ...d.becomes, d.fall.text, d.epitaph, d.heir, ...d.fall.opts.flatMap((o) => [o.label, o.hint, o.out]), d.answer.won('Joe Rizzo', 'the Copper Kettle'), d.answer.lost('Joe Rizzo', 'the Copper Kettle')]) read('type', q); }
  // what is dealt out to everybody, to a man and to a woman
  for (const q of [p, f]) for (const t of [...REFUSED, ...RETURNS, ...LEFT, ...LEFT_IT, ...NEITHER, ...Object.values(AGAIN).flat()]) read('dealt', tell(t, q, men[7], '', { q: 'the goat' }));
  for (const q of [p, f]) for (const [, t] of [...SEATED, ...LATER, ...LET_GO]) read('one of them', tell(t, q, men[7], '', { a: 'the goat', age: 'seventy-one', then: 'March 1921' }));
  k.waiting = [];
}

console.log('A2. The evening, on every kind of night');
{
  const x = w(), k = cornerOf(x), letter = director.scene('cn_waiting') as Letter, day = x.day, stand = k.stand, own = ownPlaces(x).find((v) => v.hood === k.hood), kind = own?.kind, folk = Object.values(x.people).filter((p) => isAlive(p) && p.outfitId === null && x.day - p.born > 9000);
  const KINDS = ['bar', 'restaurant', 'nightclub', 'social_club', 'candy_store', 'bakery', 'pier', 'warehouse', 'garage', 'laundromat', 'union_hall', 'yard', 'storefront', 'track'] as const;
  // every line about the room is so on some night, and on any night there are enough of them for two years of letters
  const ever = new Set<string>(); let least = 999;
  for (let y = 1920; y < 2020; y += 3) for (let m = 0; m < 12; m++) for (const d of [2, 7, 16, 22, 27]) for (const place of ['stool', ...KINDS]) for (const n of [1, 2, 4, 6]) { const r: Room = { m, d, y, n, at: place, mass: d !== 16 }, l = ROOM.filter(([so]) => !so || so(r)); l.forEach(([, t]) => ever.add(t)); if (n === 4) least = Math.min(least, l.length); }
  const never = ROOM.filter(([, t]) => !ever.has(t)); never.forEach(([, t]) => console.log(`       never so: ${t}`));
  say(!never.length && least >= 20, 'every way for an evening to begin is so on some night', `${ROOM.length} of them, and never fewer than ${least}`);
  // and the letter, read on many of them. Whoever is waiting is new, or was here last month, or can't come again, or is back after years
  const starts = new Map<string, number>(); let n = 0;
  for (let i = 0; i < 260; i++) {
    x.day = day + i * 11; k.stand = x.day + 12; if (own) own.kind = KINDS[i % KINDS.length];
    const keys = ['trombone', 'rent', 'husband', 'councilman', 'q:3', 'q:6', 'n:plot:none', 'n:shop_sign:none', 'n:fine:proud'];
    k.waiting = Array.from({ length: 1 + (i % 6) }, (_, j) => { const q = folk[(i * 7 + j * 3) % folk.length], key = keys[(i + j) % keys.length], old = (i + j) % 3 !== 0; return { id: 7000 + j, k: key, who: q.id, about: folk[(i * 7 + j * 3 + 1) % folk.length].id, v: j, since: x.day - (old ? 48 : 18), until: x.day + 20 + j * 9, ...(old && j % 2 ? { warned: true } : {}), ...(j === 2 && i % 4 === 0 ? { was: x.day - 900 } : {}), ...(j === 3 && i % 5 === 0 ? { back: { k: 'trombone', o: 'well', day: x.day - 1500 } } : {}) }; });
    read('the evening', letter.title(c(), {})); const t = read('the evening', letter.text(c(), {})), first = t.split(/(?<=[.!?])\s/)[0]; starts.set(first, (starts.get(first) ?? 0) + 1); n++;
    if (t.split(' ').length > 85) say(false, 'an evening is short', t);
    read('the evening', String(letter.resolve(c(), {}, 'later') ?? '')); if (k.waiting.some((q) => q.warned)) { const u = director.scene('cn_urgent') as Letter; read('the evening', u.title(c(), {})); read('the evening', u.text(c(), {})); read('the evening', String(u.resolve(c(), {}, 'let') ?? '')); }
  }
  const most = Math.max(...starts.values()); say(starts.size > n * 0.6, 'and it seldom begins as it did before', `${starts.size} beginnings in ${n} letters, ${most} times the same at the most`);
  x.day = day; k.stand = stand; if (own && kind) own.kind = kind; k.waiting = []; x.player.said = {};
}

console.log('B. Some years of it, pressing what is there');
const pressed = new Map<string, number>(), letters = new Map<string, number>(), stories = new Map<string, number>(); let left = 0, warnedAll = true, wealth0 = pl().wealth;
const readCard = (d: Omit<DeskView, 'sideKey'>) => { read('card', d.house); read('card', d.side); read('card', d.quirk); read('card', d.flag?.text); d.notes.forEach((t) => read('card', t)); d.rows.forEach((r) => { read('card', `${r.k}: ${r.v}`); read('card', r.tip); }); d.groups.flatMap((g) => g.choices).forEach((q) => { read('choice', q.label); read('choice', q.hint); read('choice', q.block); }); };
function readAll(v: CornerView): Choice[] {
  const cards = [...v.court.cards, ...v.angles, ...v.quiet.holds, ...v.quiet.offers, ...v.partners, ...v.hungry, ...(v.place ? [...v.place.regs, ...(v.place.owner ? [v.place.owner] : []), ...(v.place.theft?.who ?? []), ...v.place.round] : [])];
  cards.forEach(readCard); [v.name.line, v.name.end, v.court.last, v.night?.text, v.night?.said, v.locked, v.none, ...v.court.near.map((q) => q.t), ...v.story.map((q) => q.t), ...(v.place?.story.map((q) => q.t) ?? []), ...(v.place?.theft?.clues ?? []), ...v.street.people.map((q) => `${q.ref.name} ${q.why}, ${q.feel}.`)].forEach((t) => read('page', t));
  v.raids.forEach((r) => { read('raid', r.why); r.lines.forEach((l) => read('raid', l.t)); });
  const loose = [...v.raids.flatMap((r) => r.answers), ...v.lost.flatMap((q) => q.choices), ...v.scout.map((q) => q.choice), ...(v.place ? [...v.place.works, ...(v.place.night ? [v.place.night] : [])] : [])]; loose.forEach((q) => { read('choice', q.label); read('choice', q.hint); read('choice', q.block); });
  return [...cards.flatMap((d) => d.groups.flatMap((g) => g.choices)), ...loose];
}
{
  const rng = c().rng, to = w().day + years * 365; let month = 0, stuck = 0;
  while (w().day < to && stuck < 30) {
    const d0 = w().day; host.step(31); month++;
    for (const d of [...w().pending]) { letters.set(d.kind, (letters.get(d.kind) ?? 0) + 1); if (d.kind.startsWith('cn_')) { read('letter', d.title); read('letter', d.text); d.options.forEach((o) => { read('letter', o.label); read('letter', o.hint); }); } const os = d.options.filter((o) => !o.off); const pick = os[rng.int(0, os.length - 1)]; if (pick) { const r = resolveDecision(c(), d.id, pick.key) as unknown; if (typeof r === 'string') read('after', r); } }
    w().pending = []; w().player.room = undefined; w().player.talk = undefined; pl().prisonUntil = undefined; pl().inside = undefined; pl().health = 90; w().player.ap = 60; if (pl().wealth < 4000) pl().wealth = 20000;
    const own = ownPlaces(w()), v = cornerView(w(), undefined, own[month % Math.max(1, own.length)]?.id), k = cornerOf(w());
    if (month % 5 === 0) { const b = own[month % own.length]; if (b?.book) { b.book.fit = [...new Set([...b.book.fit, `up_${b.racket}1`, `up_${b.racket}2`, `up_${b.racket}3`, `rm_${b.kind}`])] as never; } }
    const near0 = k.near.length, was = k.waiting.map((q) => ({ id: q.id, warned: q.warned })); void near0; void was;
    if (month % 9 === 0) { cornerAct(c(), `dream.pick`, v.dream.can[month % v.dream.can.length]?.k); } if (v.dream.now) cornerAct(c(), 'dream.save');
    if (month % 7 === 0) cornerAct(c(), `give.${['all', 'less', 'half', 'extra'][month % 4]}`);
    const list = readAll(v).filter((q) => !q.block && !/^(own\.buy|par\.drop|theft\.hurt|reg\.call|angle\.sell)/.test(q.key));
    for (const q of rng.shuffle(list).slice(0, 7)) { w().player.ap = 60; const arg = q.subs?.length ? rng.pick(q.subs).key : undefined, r = read('done', cornerAct(c(), q.key, arg)); pressed.set(q.key.split(/[.:]/)[0], (pressed.get(q.key.split(/[.:]/)[0]) ?? 0) + 1); if (q.key.startsWith('court.') && !/^(It got late|There was nobody)/.test(r)) stories.set(r, (stories.get(r) ?? 0) + 1);
      if (k.night) for (let i = 0; i < 9 && k.night; i++) { const nv = cornerView(w()).night; read('night', nv?.text); if (nv?.a) read('night', cornerAct(c(), `night.${rng.chance(0.5) ? 'a' : 'b'}`)); read('night', cornerAct(c(), rng.chance(0.25) ? 'night.close' : 'night.more')); } if (k.night) read('night', cornerAct(c(), 'night.close')); }
    for (const r of cornerOf(w()).raids.filter((q) => q.known >= 2 && !q.tried?.includes('strike'))) if (rng.chance(0.3)) { w().player.ap = 60; read('strike', cornerAct(c(), `strike.${['warn', 'beat', 'kill'][month % 3]}:${r.op}`, `|1|0`)); pressed.set('strike', (pressed.get('strike') ?? 0) + 1); }
    if (month % 11 === 0 && own.length) read('room', cornerAct(c(), `room.${['hide', 'store', 'sit', 'listen'][month % 4]}:${own[0].id}`));
    stuck = w().day === d0 ? stuck + 1 : 0;
    if (own.length < 3) { const q = w().venues.find((x) => x.owner !== pl().outfitId && x.racket && x.kind !== 'track'); if (q && pl().outfitId !== null) { claimVenue(c(), q, w().outfits[pl().outfitId!], true); q.manager = pl().id; } }
    left = Math.max(left, stuck);
  }
  const cn = [...letters].filter(([q]) => q.startsWith('cn_')), n = [...letters.values()].reduce((a, b) => a + b, 0);
  say(left < 30, `${years} years go by`, `${n} letters, ${cn.reduce((a, [, q]) => a + q, 0)} of them from the corner: ${cn.map(([q, m]) => `${q.slice(3)} ${m}`).join(', ')}`);
  say(pressed.size >= 8, 'most of the page was used', [...pressed].map(([q, m]) => `${q} ${m}`).join(', '));
  const total = [...stories.values()].reduce((a, b) => a + b, 0); say(total === 0 || stories.size / total > 0.9, 'hardly anything at the table was said twice', `${stories.size} of ${total}`);
  const k = cornerOf(w()); console.log(`       he became: ${(k.names ?? []).map((q) => `${TYPES[q.t].name} (${q.n})`).join(', ') || 'nothing yet'}; best fits ${fitsOf(k.axis).slice(0, 3).map((q) => `${q.k} ${Math.round(q.n)}`).join(', ')}; ${k.story.length} lines in the story; wealth ${Math.round(wealth0)} to ${Math.round(pl().wealth)}`);
  void warnedAll;
}

console.log('C. The promises');
{
  const x = w(), k = cornerOf(x), month = () => { x.day += 31; x.pending = []; x.player.room = undefined; pl().prisonUntil = undefined; pl().inside = undefined; pl().away = undefined; cornerMonthly(c()); };
  k.waiting = []; k.stand = 0; k.seeds = []; x.player.manner = undefined; k.type = undefined;
  let urgent = 0, came = 0, wait = 999, early = false; const seen = new Map<number, number>();
  for (let i = 0; i < 40; i++) { month(); if (x.pending.some((d) => d.kind === 'cn_urgent' || (d.kind === 'cn_waiting' && Number(d.ctx?.late) > 0))) urgent++; const now = new Set(k.waiting.map((q) => q.id)); for (const q of k.waiting) { if (!seen.has(q.id)) { seen.set(q.id, x.day); came++; wait = Math.min(wait, q.until - x.day); } if (q.warned === undefined && q.until - x.day <= 0) early = true; } for (const [id, d] of seen) if (d > 0 && !now.has(id)) { if (x.day - d < 31) early = true; seen.set(id, -1); } }
  say(came > 20 && urgent > 8, 'people come, and are spoken of twice if nobody sees them', `${came} in 40 months, ${urgent} second letters`); k.seats = 0; month(); say(k.seats === 3, 'the pot is fresh every month'); say(!early && wait >= 32, 'nobody leaves within the month', `${wait} days at least`);
  k.waiting = []; k.stand = 0; for (let i = 0; i < 12 && k.waiting.length < 4; i++) { k.stand = 0; month(); }
  const n = k.waiting.length; k.seats = 3; let ok = 0; for (const q of [...k.waiting]) { const b = k.waiting.length, o = options(x, q).find((y) => !y.free)!; pl().wealth = 90000; courtAct(c(), q.id, o.key); if (k.waiting.length < b) ok++; } say(ok === Math.min(3, n), 'there is time for three', `${ok} of ${n}`);
  k.waiting = []; k.seats = 3; k.stand = 0; x.player.manner = { k: 'hard', on: true }; month(); if (!k.waiting.length && k.seats === 3) { k.stand = 0; month(); } say(k.seats < 3 || x.pending.some((d) => d.kind === 'cn_played'), 'left alone, he sees them the way that he usually does'); x.player.manner = undefined;
  const e = k.env; e.sus = 0; for (let i = 0; i < 12; i++) { e.due = 400; e.gave = 200; envelopeMonthly(c()); } const half = e.sus; e.sus = 0; for (let i = 0; i < 12; i++) { e.expect = 0; e.due = 400; e.gave = 400; envelopeMonthly(c()); } if (!oldMan(x)) console.log('  --   nobody above him to send an envelope to'); else say(half > 25 && e.sus === 0, 'half an envelope is noticed within the year, and a whole one never', `suspicion ${Math.round(half)}`);
  const v = ownPlaces(x)[0]; if (v?.book) { v.book.fit = v.book.fit.filter((q) => q !== 'steel' && q !== 'gun'); const a = hardness(x, v); v.book.fit.push('steel', 'gun'); say(hardness(x, v) > a, 'a steel door and a gun put them off'); }
  for (const kind of ['cn_ride', 'cn_dinner', 'cn_rules', 'cn_name', 'cn_fall', 'cn_heir', 'cn_short', 'cn_sold', 'cn_table_found', 'cn_owner', 'cn_theft', 'cn_held', 'cn_lost']) {
    const other = members(x, x.outfits[pl().outfitId!]).find((p) => p.id !== pl().id)!, snap = JSON.stringify({ ...x, idx: undefined });
    for (const pick of [0, 1, 2, 3, 4]) { host.command({ c: 'load', world: JSON.parse(snap) }); const y = w(); y.pending = []; const vv = ownPlaces(y)[0]; raise(c(), kind, { t: 'king', n: 'the Mayor', was: 'terror', who: other.id, old: other.id, boss: y.outfits[pl().outfitId!].boss ?? other.id, venue: vv?.id ?? 0, what: 'They came at two.', dead: -1, stood: other.id, inside: -1 }, true); const d = y.pending.find((q) => q.kind === kind); if (!d) { if (pick === 0) say(false, `${kind} is raised`); break; } if (!d.options[pick]) break; read(kind, d.title); read(kind, d.text); d.options.forEach((o) => { read(kind, o.label); read(kind, o.hint); }); const r = resolveDecision(c(), d.id, d.options[pick].key) as unknown; read(kind, typeof r === 'string' ? r : undefined); const last = y.chronicle?.[y.chronicle.length - 1]; read(kind, last?.text); }
    host.command({ c: 'load', world: JSON.parse(snap) });
  }
  say(true, 'the big letters can all be answered every way');
  // the picture of the street leaves nobody out, and only tells him about his own money
  const own = new Set(ownPlaces(x).map((q) => q.id)), pages = [...new Set(ownPlaces(x).map((q) => q.hood))].map((h) => cornerView(w(), h));
  say(pages.length > 0 && pages.every((p) => w().venues.filter((q) => q.hood === p.hood).every((q) => p.street.places.some((y) => y.id === q.id) && !!p.street.doors[q.id])), 'every place in the neighbourhood is on the street', pages.map((p) => p.street.places.length).join(', '));
  say(pages.every((p) => Object.entries(p.street.doors).every(([id, d]) => (d.took !== undefined) === own.has(Number(id)))), 'and it says what his own took, and nobody else\'s');
  say(pages.every((p) => Object.values(p.street.doors).every((d) => d.pays.every((e) => own.has(e.to)))), 'and every envelope goes to a place of his');
  for (const p of pages) for (const d of Object.values(p.street.doors)) for (const t of [d.kind, d.owner, d.racket, d.front, ...d.pays.map((e) => `${e.who} ${e.toName}`)]) read('a door', t && t.charAt(0).toUpperCase() + t.slice(1));
}

console.log('D. Clean money put away');
{
  const x = w(), k = cornerOf(x), who = Object.values(x.people).filter((q) => isAlive(q) && q.id !== pl().id).slice(0, 2), day0 = x.day, home = k.holds, off0 = k.offers;
  for (const d of HOLDS) for (const q of who) for (const t of [d.tell, d.took, d.bust, d.name, d.do, ...d.haps.map((h) => h.say)]) read('holding', holdText(x, { place: 'the Copper Kettle', hood: 0 }, q, t));
  say(true, 'every holding can be told, in the words of a man or a woman', `${HOLDS.length} kinds, ${HOLDS.reduce((n, d) => n + d.haps.length, 0)} things that can happen`);
  // the market has the years that it had
  const tide = (from: number, to: number) => { k.mkt = undefined; x.day = dayOf(from); marketOf(x); const a = marketOf(x).i; while (x.day < dayOf(to)) { x.day += 31; marketMonthly(c()); } return marketOf(x).i / a - 1; };
  const crash = tide(1929, 1933), war = tide(1982, 1987);
  say(crash < -0.35, 'the market was killed in the thirties', `${Math.round(crash * 100)} in 100`);
  say(war > 0, 'and was up through the early eighties', `${Math.round(war * 100)} in 100`);
  // each kind, at every kind of soundness, for thirty years
  const bad: string[] = []; let paid = 0, gone = 0, back = 0;
  for (const d of HOLDS) for (const q of [0, 1, 2] as const) {
    if (d.term && q === 2) continue;
    const y0 = Math.max(d.from ?? 1920, 1930); x.day = dayOf(y0); k.mkt = undefined; marketOf(x); pl().wealth = 90000; k.env.stash = 0;
    k.holds = [{ id: 9000, k: d.k, who: who[0].id, place: 'the Copper Kettle', hood: pl().hood, since: x.day, q, put: 1000, worth: 1000, made: 0, size: 1, left: d.term, turn: q === 2 ? 8 : undefined }]; k.offers = [];
    const w0 = pl().wealth;
    for (let i = 0; i < 360 && k.holds?.length; i++) { x.day += 31; x.pending = []; holdingsMonthly(c(), true); }
    const h = k.holds?.[0], made = pl().wealth - w0;
    if (d.term) { if (h) bad.push(`${d.k} was never paid back`); else back++; }
    else if (!h || !Number.isFinite(h.worth) || h.worth < 0 || !Number.isFinite(h.made)) bad.push(`${d.k}/${q} has a bad number`);
    if (q === 2 && h && !h.gone && d.way !== 'paper') bad.push(`${d.k} rotten, and never went`); if (h?.gone) gone++;
    if (q === 0 && d.yld && made <= 0) bad.push(`${d.k} paid nothing`); if (made > 0) paid++;
  }
  say(bad.length === 0, 'each one pays, goes bad or comes due as it says it will', bad.slice(0, 4).join('; ') || `${paid} of them paid, ${gone} went bad, ${back} came due`);
  // offers come, in every year, of many kinds, and a man with nothing is not offered anything
  k.holds = []; k.offers = []; x.player.auto = false; const seen = new Set<string>(), years = new Set<number>(); let asked = 0;
  x.day = dayOf(1921); pl().wealth = 150000; k.mkt = undefined;
  for (let i = 0; i < 12 * 95; i++) { x.day += 31; x.pending = []; pl().prisonUntil = undefined; pl().inside = undefined; holdingsMonthly(c(), false); for (const o of [...(k.offers ?? [])]) { if (!seen.has(o.k + o.id)) { asked++; seen.add(o.k); years.add(Math.floor((x.day / 365.25 + 1970) / 10)); } const q = offerOf(x, o.id); if (q && HDEF.get(o.k) && asked % 3 === 0) { x.player.ap = 60; read('bought', cornerAct(c(), `hold.look:${o.id}`)); read('bought', cornerAct(c(), `hold.buy0:${o.id}`)); } } if ((k.holds ?? []).length > 5) k.holds = k.holds!.slice(2); if ((k.offers ?? []).length > 2) k.offers = []; }
  say(seen.size >= 16 && years.size >= 9, 'offers come in every decade, of many kinds', `${seen.size} of ${HOLDS.length} kinds, in ${years.size} decades, ${asked} in all`);
  k.holds = []; k.offers = []; pl().wealth = 0; k.env.stash = 0; let poor = 0; for (let i = 0; i < 60; i++) { x.day += 31; holdingsMonthly(c(), false); poor += k.offers?.length ?? 0; }
  say(poor === 0, 'and nobody brings anything to a man with nothing');
  { const d = HOLDS.find((q) => q.yld)!, was = k.type; k.type = undefined; const a = yearly(x, d); k.type = 'earner'; const b = yearly(x, d); k.type = was; say(Math.abs(b / a - 1.25) < 1e-9, 'and an earner is paid a quarter more than anybody', `${a.toFixed(3)} against ${b.toFixed(3)}`); }
  void tideOf; k.holds = home; k.offers = off0; x.day = day0; pl().wealth = 60000;
}
const bad = report(slips); if (bad) failures += bad;
console.log(failures ? `\n${failures} FAILED` : '\nall ok'); process.exit(failures ? 1 : 0);
