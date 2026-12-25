// What a crew calls itself. Men who have got close enough stop being "Sal's crew" and start being something: the street they stand
// on, the place they sit, the work they are known for. A whole crew does it once it is tight, and so does a soldier with the
// associates who are with him. The name stays with the men: a new capo inherits it. Kept for the player's outfit alone, because that
// is where closeness is kept (crews.ts). It is flavour, and it draws nothing from the seeded dice, so it moves nothing else.
// The seconds' few are the Button Men and the Bag Men already (PICKED_NAME) and never get another.
import { crewMen, crewState, knownFor, PICKED_NAME } from './crews';
import { yearOf } from './calendar';
import { HOODS } from './data/places';
import { guysOf } from './org';
import { members } from './outfits';
import { CREW_WORDS } from './data/titles';
import { Cap, he, nm } from './text';
import { chron, isAlive, loyalty, P, type Ctx } from './world';
import type { Outfit, Person, World } from './types';

/** Where "tight" begins (tightWord in crews.ts). */
const TIGHT = 65;
/** What a soldier's associates must think of him, on average, before they are something of their own. Fourteen is what a man thinks of anybody. */
const CLOSE = 26;
export const NAME_MAX = 28;
/** The cooldown on asking the player: a while after a letter, years after a no. */
const COOL = 'crew:name';

const mineOutfit = (w: World): Outfit | undefined => { const p = P(w, w.player.charId); return p && p.outfitId !== null ? w.outfits[p.outfitId] : undefined; };
const isLead = (o: Outfit, k: Person | undefined): k is Person => !!k && isAlive(k) && k.outfitId === o.id && (k.rank === 'capo' || k.rank === 'soldier');
/** The men a name would cover, the one who leads them not counted. */
const menOf = (w: World, k: Person): Person[] => (k.rank === 'capo' ? crewMen(w, k.id) : guysOf(w, k));

/** What this man's crew, or his own few inside it, call themselves. */
export function crewNameOf(w: World, lead: number | undefined): string | undefined {
  const o = mineOutfit(w), k = P(w, lead);
  return o && isLead(o, k) ? o.crewNames?.[k.id]?.name : undefined;
}
/** Close enough to have a name of their own. */
export function closeEnough(w: World, k: Person): boolean {
  const men = menOf(w, k);
  if (men.length < 2) return false;
  if (k.rank === 'capo') return (crewState(w, k.id)?.tight ?? 0) >= TIGHT;
  return men.reduce((n, x) => n + loyalty(w, x.id, k.id), 0) / men.length >= CLOSE;
}
/** The player leads them, and they are close enough or have a name already: he can say what it is. */
export function mayNameCrew(w: World): boolean {
  const o = mineOutfit(w), p = P(w, w.player.charId);
  return !!o && isLead(o, p) && (!!crewNameOf(w, p.id) || closeEnough(w, p));
}

// ---------------------------------------------------------------- the names

/** Streets that are real crews' streets, or that nobody could shout across a bar. */
const NOT_THESE = /^the |hundred|pleasant ave|arthur ave|bath st|tenth ave|eighteenth ave|rockaway|fulton|mott/i;
const PLACE: Record<string, [string, string]> = {
  bakery: ['the Bakery Crew', 'They come home with flour on their sleeves and nobody has ever seen them bake.'],
  garage: ['the Garage Crew', 'There are always four of them round one car, and the car never leaves.'],
  pier: ['the Pier Crew', 'Not one of them has ever carried a sack.'],
  candy_store: ['the Candy Store Boys', 'They are grown men and they sit there from noon, over egg creams.'],
  track: ['the Railbirds', 'They have not missed a Saturday at the track, and they have not had a winner either.'],
  union_hall: ['the Hall Crew', 'They hold union cards for trades they could not describe.'],
  yard: ['the Yard Crew', 'There is a dog at the gate that only lets the regulars by.'],
  laundromat: ['the Laundry Boys', 'Their shirts have never been cleaner, and that is all their wives will say about it.'],
  social_club: ['the Card Table Boys', 'The same game has been going since the spring, and somebody owes somebody eleven dollars.'],
  bar: ['the Back Bar Crew', 'They have the end by the telephone, and strangers are told it is taken.'],
  warehouse: ['the Warehouse Crew', 'They keep a stove in there, and a cot, and a calendar with the wrong year on it.'],
};
const WORK: Record<string, [string, string]> = {
  heist: ['the Night Shift', 'They sleep till two in the afternoon and tell the neighbours it is the printing trade.'],
  theft: ['the Tailgate Crew', 'If it was on a truck on Monday, they had it on Tuesday.'],
  hustle: ['the Shills', 'Somebody called them that to insult them, and they liked it.'],
  muscle: ['the Heavies', 'A shopkeeper called them that to a policeman, and it got back to them.'],
  smuggling: ['the Night Loaders', 'Everything they own came in after dark, and one of them has a bad back from it.'],
  paper: ['the Paper Hangers', 'It is what the police call a man who passes bad cheques. They had it from a policeman.'],
  politics: ['the Poll Watchers', 'They have watched some polls so closely that the dead got up and voted.'],
  fix: ['the Plumbers', 'Somebody has a leak, and they come round about it.'],
};
const STREET = [
  'It is where they stand about all day, so it may as well be theirs.',
  'Three of them were born on it, and the rest lie about it.',
  'You cannot park there any more without somebody coming out to look at the car.',
  'It is a short street, and it has not had a burglary since they took to sitting on it.',
  'The butcher there gives them a price, and nobody has asked him why.',
  'The one who came up with it lives somewhere else, with his mother.',
];
/** Names with no reason but habit. */
const HABIT: [string, string][] = [
  ['the Corner Boys', 'A cop told them to get off it eleven times in one summer.'],
  ['the Sunday Crew', 'They eat together on Sundays, and the wives have stopped asking.'],
  ['the Regulars', 'A waiter called them that, and he has had good tips ever since.'],
  ['the Early Crowd', 'They are in before the chairs are down, and the owner has given up saying he is closed.'],
  ['the Back Booth Boys', 'It seats four. They get seven in it.'],
  ['the Half Past Nines', 'That is when they turn up, whatever time they were told.'],
];

const mix = (a: number, b: number): number => { let h = Math.imul(a ^ 0x9e3779b9, 2654435761) ^ Math.imul(b + 77, 1597334677); h ^= h >>> 15; h = Math.imul(h, 2246822519); return (h ^ (h >>> 13)) >>> 0; };
/** The part of a name that would confuse people if two had it: "the Cask Street Boys" and "the Cask Street Crew". */
const TAILS = [...new Set(Object.values(CREW_WORDS).flat().map((x) => x.toLowerCase()))];
const core = (s: string): string => { const t = s.toLowerCase().replace(/^the /, '').trim(), i = t.lastIndexOf(' '); return i > 0 && TAILS.includes(t.slice(i + 1)) ? t.slice(0, i) : t; };
/** "the Pier Boys" as this outfit's own people would say it. Names that are not "<place> Boys, Crew or Mob" are left as they are. */
const local = (o: Outfit, name: string): string => {
  const m = /^(.* )(Boys|Crew|Mob)$/.exec(name);
  return m ? m[1] + (CREW_WORDS[o.heritage] ?? CREW_WORDS.italian)[['Boys', 'Crew', 'Mob'].indexOf(m[2])] : name;
};

/** What they might call themselves, likeliest first. Different every season, the same however often it is asked in one. */
export function nameIdeas(w: World, k: Person, n = 3): { name: string; why: string }[] {
  const o = w.outfits[k.outfitId!], men = menOf(w, k), all = [k, ...men];
  const used = new Set([...Object.values(w.outfits).map((x) => core(x.name)), ...Object.values(o.crewNames ?? {}).map((x) => core(x.name))]);
  const women = all.some((x) => x.sex === 'f'), y = yearOf(w.day), salt = mix(k.id, Math.floor(w.day / 90));
  const out: { name: string; why: string; at: number }[] = [];
  const add = (name: string, why: string, at: number) => { if (!(women && / (Boys|Men)$/.test(name))) out.push({ name: local(o, name), why, at: at + (mix(salt, out.length) % 100) / 100 * 3 }); };
  const ids = new Set(all.map((x) => x.id));
  const places = w.venues.filter((v) => v.owner === o.id && v.manager !== undefined && ids.has(v.manager));
  const streets = [...new Set(places.map((v) => v.street).concat(HOODS.find((h) => h.name === w.hoods[k.hood]?.name)?.streets ?? []))].filter((s) => s && !NOT_THESE.test(s));
  const tail = y < 1946 ? ['Boys', 'Mob', 'Crew'] : ['Boys', 'Crew', 'Crew'];
  for (const s of streets.slice(0, 5)) add(`the ${s} ${women ? 'Crew' : tail[mix(salt, s.length) % 3]}`, STREET[mix(salt, s.charCodeAt(0) + s.length) % STREET.length], 1);
  const kinds = new Set(places.map((v) => v.kind as string));
  for (const q of kinds) if (PLACE[q]) add(...PLACE[q], 2);
  const known = k.rank === 'capo' ? knownFor(w, k.id) : undefined;
  if (known && WORK[known]) add(...WORK[known], 4);
  if (men.filter((x) => x.houseId === k.houseId).length >= Math.max(2, men.length * 0.6)) add('the Cousins', men.every((x) => x.houseId === k.houseId) ? 'Their mothers have been calling them that for years.' : 'Most of them are, and the rest have stopped correcting people.', 5);
  for (const [a, b] of HABIT) add(a, b, 0);
  const seen = new Set<string>();
  return out.sort((a, b) => b.at - a.at).filter((x) => { const q = core(x.name); if (used.has(q) || seen.has(q)) return false; seen.add(q); return true; }).slice(0, n).map(({ name, why }) => ({ name, why }));
}

/** What the player typed, made fit to print. Empty when there is nothing left of it. */
export function tidyName(s: string): string {
  const t = String(s ?? '').replace(/[^\p{L}\p{N} '’&.\-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX).trim();
  return /[\p{L}\p{N}]/u.test(t) ? t.replace(/^the /i, 'the ') : '';
}

export function nameCrew(w: World, k: Person, name: string) {
  const o = w.outfits[k.outfitId!];
  (o.crewNames ??= {})[k.id] = { name, since: w.day, men: menOf(w, k).map((x) => x.id) };
}

/** The player says what they are called, or that they are called nothing. */
export function cmdCrewName(c: Ctx, raw: string): string {
  const { w } = c, p = P(w, w.player.charId), o = mineOutfit(w);
  if (!p || !o || !mayNameCrew(w)) return 'They are not close enough to be called anything yet.';
  const name = tidyName(raw), had = crewNameOf(w, p.id);
  if (!name) {
    if (String(raw ?? '').trim()) return 'Nobody could say that out loud.';
    delete o.crewNames?.[p.id]; noNameFor(w);
    return had ? `Nobody is to say ${had} any more. They will, for a month or two.` : 'They go on without one.';
  }
  if (name === had) return `They are ${name} already.`;
  if (Object.entries(o.crewNames ?? {}).some(([id, x]) => Number(id) !== p.id && core(x.name) === core(name)) || Object.values(PICKED_NAME).some((x) => core(x.all) === core(name))) return 'Somebody else in the outfit has that one.';
  nameCrew(w, p, name);
  return had ? `They were ${had}, and now they are ${name}. Somebody will get it wrong by Friday.` : `They are ${name}. By the weekend the barber was saying it.`;
}
/** He has said no: they do not bring it up again for years. */
export function noNameFor(w: World) { (w.player.cool ??= {})[COOL] = w.day + 1100; }

// ---------------------------------------------------------------- the month

export function crewNamesMonthly(c: Ctx, raise: (c: Ctx, kind: string, ctx: Record<string, string | number>) => void) {
  const { w } = c, o = mineOutfit(w), pl = P(w, w.player.charId);
  if (!o || !pl || !isAlive(pl) || o.dissolved) return;
  const names = o.crewNames ?? {};
  const heads = members(w, o).filter((k) => k.rank === 'capo' || k.rank === 'soldier');
  const say = (text: string, who: Person) => chron(w, { kind: 'notice', text, people: [who.id], houses: [], weight: 1, public: false, outfit: o.id });
  for (const key of Object.keys(names)) {
    const id = Number(key), had = names[id], k = P(w, id), men = isLead(o, k) ? menOf(w, k) : [];
    if (men.length) { had.men = men.map((x) => x.id); continue; }
    // the one who led them has gone: whoever has most of them now has the name as well
    delete names[id];
    const left = had.men.filter((m) => { const x = P(w, m); return isAlive(x) && x.outfitId === o.id; });
    if (left.length < 2) continue;
    const next = heads.find((h) => !names[h.id] && menOf(w, h).concat(h).filter((x) => left.includes(x.id)).length * 2 > left.length);
    if (!next) continue;
    nameCrew(w, next, had.name); names[next.id].since = had.since;
    say(next.id === pl.id ? `They're your men now, and they are still ${had.name}. Nobody asked you.` : `${nm(next)} has them now. They are still ${had.name}, and ${he(next)} was told so on the first day.`, next);
  }
  if (!w.player.auto && isLead(o, pl) && !names[pl.id] && (w.player.cool?.[COOL] ?? 0) <= w.day && closeEnough(w, pl)) {
    const q = nameIdeas(w, pl);
    if (q.length) { (w.player.cool ??= {})[COOL] = w.day + 180; raise(c, 'crew_name', Object.fromEntries(q.map((x, i) => [`n${i}`, x.name]))); }
  }
  // one at a time, and not the first month they are close
  const k = heads.find((h) => (h.id !== pl.id || w.player.auto) && !names[h.id] && mix(h.id, Math.floor(w.day / 30)) % 4 === 0 && closeEnough(w, h));
  const idea = k && nameIdeas(w, k, 1)[0];
  if (!k || !idea) return;
  nameCrew(w, k, idea.name);
  const whose = k.rank === 'capo' ? `${nm(k)}'s crew` : `${nm(k)} and the men with ${k.sex === 'f' ? 'her' : 'him'}`;
  const ways = [`${Cap(whose)} are calling themselves ${idea.name}. ${idea.why}`, `Nobody took a vote, but ${whose} are ${idea.name} now. ${idea.why}`, `${Cap(whose)} have got themselves a name: ${idea.name}. ${idea.why}`];
  say(ways[mix(k.id, w.day) % 3], k);
}

/** The line on a man's page: which of the named crews he is one of. Only the player's own outfit is named. */
export function crewLine(w: World, p: Person): string | undefined {
  if (p.outfitId === null || p.outfitId !== mineOutfit(w)?.id) return undefined;
  const you = p.id === w.player.charId, own = crewNameOf(w, p.id);
  const of = p.rank === 'associate' ? [p.sponsor, p.capo] : p.rank === 'soldier' ? [p.capo] : [];
  const in_ = [...new Set(of.map((id) => crewNameOf(w, id)).filter((x): x is string => !!x))];
  const a = own ? `${you ? 'Your men' : `${p.first}'s men`} call themselves ${own}.` : '';
  const b = in_.length ? `${you ? 'You are' : `${p.first} is`} one of ${in_.join(', and of ')}.` : '';
  return [a, b].filter(Boolean).join(' ') || undefined;
}
