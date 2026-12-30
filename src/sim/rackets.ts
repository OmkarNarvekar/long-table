// The rackets on the Corner page: every place the player answers for, whoever runs it and stands in it, what they are asking him for, and what he
// can do with each of them. The running of a place is in house.ts and who would work there is in connected.ts; this is the people.
//
// What somebody asks for is `Venue.ask`, one at a time to a place. The number beside the page's name, the list at the top and the
// flag on the card are all read from it. A row in ASKS is a thing that can be asked; `lapse` is what comes of saying nothing.
import { fmtMonth, YEAR } from './calendar';
import { cornerOf } from './corner/kit';
import { refusers, street } from './connected';
import { connAt, dropMan, PIT_PAY, pitBar, pitOf, pits, runner, setPit, stoodLong, takers, TOLD } from './connected';
import { POST, POSTS, type Post } from './data/houses';
import { RACKETS } from './data/rackets';
import type { Choice, DeskGroup, DeskView } from './force/view';
import { mayRun, setPlace } from './ground';
import { houseAct, inHand, payFrom, rivalsOf, stewardOf, teachBar } from './house';
import { infl } from './kit';
import { addHeat, moveSentiment, usualGross } from './street';
import { first, He, he, him, His, his, nm } from './text';
import type { Person, Venue, World } from './types';
import { ref } from './view';
import { venueView } from './view2';
import { cornerCalls } from './corner/view';
import type { CallCount, PersonRef, VenueView } from './viewtypes';
import { chron, hoursFor, isAlive, isInside, loyalty, noHours, P, remember, skill, spendHours, type Ctx } from './world';

const me = (w: World): Person => w.people[w.player.charId];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const $ = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
const era = (w: World, n: number) => Math.max(10, Math.round((n * infl(w)) / 10) * 10);
const pctOf = (n: number) => `${Math.round(n * 100)} in 100`;
const till = (v: Venue) => (v.book?.on ? v.book.till : 0);
/** The place pays first, and the player's pocket the rest. */
const pay = (c: Ctx, v: Venue, n: number, line: string) => { if (v.book?.on) payFrom(c, v, n, line); else { me(c.w).wealth -= n; (c.w.ledger ??= []).push({ day: c.w.day, line, amount: -n }); } };

type Doing = { key: string; label: string; hint: string; hours?: number; price?: number; odds?: number; block?: string; hard?: boolean; run: (c: Ctx, ok: boolean) => string };
interface AskDef {
  /** The one who runs it from day to day, or anybody on the staff. */
  by: 'runner' | 'staff'; days: number;
  when: (w: World, v: Venue, p: Person) => boolean;
  short: (w: World, v: Venue, p: Person) => string;
  does: (w: World, v: Venue, p: Person) => Doing[];
  lapse: (c: Ctx, v: Venue, p: Person) => void;
}
const sore = (c: Ctx, p: Person, n = 6) => { remember(c.w, p.id, me(c.w).id, { kind: 'slight', act: 'shrugged_off', w: n }); };
const glad = (c: Ctx, p: Person, n = 8) => { remember(c.w, p.id, me(c.w).id, { kind: 'bond', act: 'took_my_part', w: n }); };
const nerve = (w: World, base = 0.3) => Math.min(0.9, base + skill(me(w), 'nerve') * 0.035);
const emptyPost = (w: World, v: Venue): { k: Post; x: Person } | undefined => {
  if (!inHand(v) || v.book!.auto) return undefined;
  for (const k of POSTS) if (v.book!.posts[k] === undefined) { const x = takers(w, v, k).find((y) => !y.conn && !y.cutout); if (x) return { k, x }; }
  return undefined;
};
const postOf = (v: Venue, p: Person): Post | undefined => POSTS.find((k) => v.book?.on && v.book.posts[k] === p.id);

export const ASKS: Record<string, AskDef> = {
  heat: {
    by: 'runner', days: 60, when: (_w, v) => v.heat > 35,
    short: () => 'Something done about the police outside',
    does: (w, v, p) => [
      { key: 'beat', label: 'Square the men on the beat', hint: 'The heat on the place is cut by more than half.', price: era(w, 90 * v.tier), run: (c) => { pay(c, v, era(w, 90 * v.tier), `the beat outside ${v.name}`); v.heat *= 0.45; glad(c, p); return `The two of them came in by the back and had the veal. They've found that the other side of the street needs watching. ${first(p)} has stopped looking out of the window.`; } },
      { key: 'quiet', label: 'Tell him to run it quiet'.replace('him', him(p)), hint: 'Three quarters of the money and hardly any heat, until you change it back.', run: (c) => { v.pace = 'quiet'; v.heat *= 0.85; glad(c, p, 4); return `${first(p)} has turned the lamp down and the music off. Half the regulars think somebody died.`; } },
      { key: 'talk', label: 'Go and see the sergeant yourself', hint: 'He finds another door to stand at, or the place gets hotter.', hours: 1, odds: nerve(w), run: (c, ok) => { if (ok) { v.heat *= 0.5; glad(c, p); return 'You asked after his knees. He said they were bad, standing about like that. You both agreed he should stand somewhere else.'; } v.heat = Math.min(100, v.heat + 10); addHeat(w, v.hood, 3); return 'He wrote down your name, and asked how it was spelled, and he knows how it is spelled.'; } },
    ],
    lapse: (c, v, p) => { v.heat = Math.min(100, v.heat + 8); sore(c, p, 4); },
  },
  hands: {
    by: 'runner', days: 70, when: (w, v) => !!emptyPost(w, v),
    short: (w, v) => { const e = emptyPost(w, v); return e ? `Somebody ${POST[e.k].label.charAt(0).toLowerCase()}${POST[e.k].label.slice(1)}` : 'Another pair of hands'; },
    does: (w, v, p) => { const e = emptyPost(w, v); return e ? [{ key: 'hire', label: `Take on ${nm(e.x)}`, hint: `${POST[e.k].label}: ${POST[e.k].word} ${skill(e.x, POST[e.k].skill)}. ${He(e.x)} is paid 2% of the take.`, run: (c) => { const r = houseAct(c, v.id, 'post', e.k, e.x.id); if (r) return r; glad(c, p, 5); return `${nm(e.x)} starts on Monday. ${first(p)} has shown ${him(e.x)} where the coats go, and which of the stairs not to trust.`; } }] : []; },
    lapse: (c, _v, p) => sore(c, p, 3),
  },
  mend: {
    by: 'runner', days: 80, when: (_w, v) => !!v.book?.on && v.book.cond < 45,
    short: () => 'Money to mend the place',
    does: (w, v, p) => [{ key: 'mend', label: 'Send the builders', hint: 'Condition up 15.', price: era(w, 120 * v.tier), run: (c) => { pay(c, v, era(w, 120 * v.tier), `repairs at ${v.name}`); v.book!.cond = Math.min(100, v.book!.cond + 15); glad(c, p, 5); return `They were a week, and found a newspaper from the old king's time behind the stove. ${first(p)} has had it framed.`; } }],
    lapse: (c, v, p) => { if (v.book) v.book.cond = Math.max(0, v.book.cond - 4); sore(c, p, 3); },
  },
  rival: {
    by: 'runner', days: 80, when: (w, v) => !!v.book?.on && rivalsOf(w, v).some((q) => q.owner !== v.owner && !((v.book!.beat?.[q.id] ?? 0) > w.day)),
    short: (w, v) => { const q = rivalsOf(w, v).find((x) => x.owner !== v.owner && !((v.book!.beat?.[x.id] ?? 0) > w.day)); return `A word with ${q?.name ?? 'the competition'}, who are taking the trade`; },
    does: (w, v, p) => { const q = rivalsOf(w, v).find((x) => x.owner !== v.owner && !((v.book!.beat?.[x.id] ?? 0) > w.day)); return q ? [{ key: 'word', label: `Have a word at ${q.name}`, hint: 'They leave your trade alone for two years, or the place gets hotter.', hours: 1, odds: nerve(w, 0.2), run: (c, ok) => { if (ok) { (v.book!.beat ??= {})[q.id] = w.day + 2 * YEAR; glad(c, p); return `You had a coffee there and admired the fittings. They've changed their hours, and they aren't your hours. ${first(p)} counted eleven new faces on Friday.`; } v.heat = Math.min(100, v.heat + 10); moveSentiment(w, v.hood, v.owner, -2, 0); return 'They charged you for the coffee.'; } }] : []; },
    lapse: (c, v, p) => { if (v.book) v.book.reg = Math.max(0, v.book.reg - 4); sore(c, p, 3); },
  },
  raise: {
    by: 'staff', days: 75, when: (w, _v, p) => w.day - (p.conn?.since ?? w.day) > 1.5 * YEAR,
    short: () => 'A little more than the wage',
    does: (w, v, p) => [
      { key: 'more', label: 'Put something in the envelope', hint: `${He(p)} thinks better of you.`, price: era(w, 70), run: (c) => { pay(c, v, era(w, 70), `something extra for ${nm(p)}`); p.wealth += era(w, 70); glad(c, p, 12); return `${first(p)} said there was no need, and had it in ${his(p)} pocket before ${he(p)}'d finished saying it.`; } },
      { key: 'say', label: 'Tell him he is worth more than you can pay'.replace('him he', `${him(p)} ${he(p)}`), hint: 'He is flattered, or he can count.'.replace(/\b[Hh]e\b/g, (s) => (s === 'He' ? He(p) : he(p))), odds: Math.min(0.85, 0.2 + skill(me(w), 'presence') * 0.035), run: (c, ok) => { if (ok) { glad(c, p, 5); return `${first(p)} told ${his(p)} wife what you'd said. She asked how much it came to.`; } sore(c, p, 8); return `${first(p)} said that was a lovely thing to hear, and that the butcher would be moved by it.`; } },
    ],
    lapse: (c, _v, p) => sore(c, p, 7),
  },
  doctor: {
    by: 'staff', days: 45, when: (_w, _v, p) => p.wealth < 400,
    short: (_w, _v, p) => `Help with a doctor's bill for ${his(p)} mother`,
    does: (w, v, p) => [
      { key: 'bill', label: 'Pay the doctor', hint: `${He(p)} won't forget it.`, price: era(w, 110), run: (c) => { pay(c, v, era(w, 110), `a doctor for the family of ${nm(p)}`); remember(w, p.id, me(w).id, { kind: 'debt', act: 'took_my_part', w: 16 }); return `The doctor went twice and wouldn't take a third fee. ${first(p)}'s mother has sent you a jar of peppers. They're very hot, and she'll ask if you ate them.`; } },
      { key: 'half', label: 'Lend him half'.replace('him', him(p)), hint: 'Half the price, and half the thanks.', price: era(w, 50), run: (c) => { pay(c, v, era(w, 50), `half a doctor for the family of ${nm(p)}`); glad(c, p, 5); return `${first(p)} thanked you, and went to find the other half.`; } },
    ],
    lapse: (c, _v, p) => sore(c, p, 10),
  },
  off: {
    by: 'staff', days: 40, when: (w, _v, p) => w.day - (p.conn?.since ?? w.day) > YEAR / 2,
    short: () => 'Two weeks off, for a wedding',
    does: (w, v, p) => [
      { key: 'go', label: 'Let him go'.replace('him', him(p)), hint: 'The post stands empty for two weeks, and the place does without.', run: (c) => { p.away = { since: w.day, until: w.day + 15, why: 'a wedding', where: 'a cousin\'s, upstate' }; glad(c, p, 7); return `${first(p)} went up on the Friday train with a suit in a paper bag. ${He(p)} has promised to bring back cake for everybody at ${v.name}.`; } },
      { key: 'gift', label: 'Let him go, with something for the bride'.replace('him', him(p)), hint: 'The same, and the family hears whose man he is.'.replace('man he is', p.sex === 'f' ? 'girl she is' : 'man he is'), price: era(w, 50), run: (c) => { pay(c, v, era(w, 50), 'a wedding present'); p.away = { since: w.day, until: w.day + 15, why: 'a wedding', where: 'a cousin\'s, upstate' }; glad(c, p, 12); moveSentiment(w, v.hood, v.owner, 1, 0); return `It was a clock. ${first(p)} says it was the biggest present there, and that it struck during the vows.`; } },
    ],
    lapse: (c, _v, p) => sore(c, p, 6),
  },
  learn: {
    by: 'staff', days: 90, when: (w, v, p) => { const k = postOf(v, p); return !!k && !v.book!.auto && !teachBar(w, v, k); },
    short: () => 'To be taught the work properly',
    does: (w, v, p) => { const k = postOf(v, p); return k ? [{ key: 'teach', label: 'Have him taught'.replace('him', him(p)), hint: 'Four months of lessons, at four times the usual speed. The page of the place says who would do it and what it costs.', run: (c) => { const r = houseAct(c, v.id, 'teach', k); glad(c, p, 5); return r; } }] : []; },
    lapse: (c, _v, p) => sore(c, p, 3),
  },
};

// ---------------------------------------------------------------- who is on the staff

export interface Hand { p: Person; as: string; k: Post | 'pit' | 'minds' }
/** Everybody who works at a place, the one who runs it first. The player is not on his own staff. */
export function staffOf(w: World, v: Venue): Hand[] {
  const out: Hand[] = [], pl = me(w), pit = P(w, v.pit), m = P(w, v.manager);
  if (pit && isAlive(pit)) out.push({ p: pit, as: 'Pit boss', k: 'pit' });
  if (m && isAlive(m) && m.id !== pl.id) out.push({ p: m, as: 'Minds the place', k: 'minds' });
  if (v.book?.on) for (const k of POSTS) { const p = P(w, v.book.posts[k]); if (p && isAlive(p)) out.push({ p, as: POST[k].label, k }); }
  return out;
}
/** The places the player answers for, the ones he has most to do with first. */
export const racketsOf = (w: World): Venue[] => { const pl = me(w); return !pl || pl.outfitId === null ? [] : w.venues.filter((v) => v.racket && mayRun(w, v)).sort((a, b) => Number(inHand(b)) - Number(inHand(a)) || Number(b.manager === pl.id) - Number(a.manager === pl.id) || (b.earned ?? 0) - (a.earned ?? 0) || a.id - b.id); };
/** The ask of a place, if the one who made it is still there and it still makes sense. */
function askOn(w: World, v: Venue): { p: Person; d: AskDef; due: number; k: string } | undefined {
  const a = v.ask, d = a && ASKS[a.k];
  if (!a || !d || a.due <= w.day) return undefined;
  const p = staffOf(w, v).find((x) => x.p.id === a.who)?.p;
  return p && !isInside(w, p) && d.when(w, v, p) ? { p, d, due: a.due, k: a.k } : undefined;
}

/** Once a month: what was asked and not answered comes to something, and somebody thinks of something new. */
export function racketsMonthly(c: Ctx) {
  const { w, rng } = c, pl = me(w);
  if (!pl || !isAlive(pl)) return;
  for (const v of w.venues) if (v.ask) {
    const a = v.ask, p = P(w, a.who);
    if (w.player.auto || !mayRun(w, v)) { v.ask = undefined; continue; }
    if (a.due > w.day) { if (!askOn(w, v)) v.ask = undefined; continue; }
    if (isAlive(p) && staffOf(w, v).some((x) => x.p.id === p.id)) ASKS[a.k]?.lapse(c, v, p);
    v.ask = undefined;
  }
  for (const v of w.venues) if (v.pit !== undefined || v.book?.on) for (const { p } of connAt(w, v)) if (p.away?.why === 'a wedding' && p.away.until <= w.day) p.away = undefined;
  if (w.player.auto || isInside(w, pl)) return;
  const all = racketsOf(w), cool = (w.player.cool ??= {});
  let open = all.filter((v) => v.ask).length;
  for (const v of rng.shuffle(all.slice(0, 12))) {
    if (open >= 3) return;
    // a place he runs himself hears from its people more often than one that ticks over
    if (v.ask || (v.closedUntil ?? 0) > w.day || (cool[`ask:${v.id}`] ?? 0) > w.day || !rng.chance(inHand(v) || v.pit !== undefined ? 0.22 : 0.06)) continue;
    const run = runner(w, v), staff = staffOf(w, v).filter((x) => x.p.conn && x.p.id !== run?.id);
    const list = Object.entries(ASKS).flatMap(([k, d]) => (d.by === 'runner' ? (run && run.id !== pl.id ? [run] : []) : [...staff.map((x) => x.p), ...(run?.conn ? [run] : [])]).filter((p) => !isInside(w, p) && (cool[`${k}:${p.id}:${v.id}`] ?? 0) <= w.day && d.when(w, v, p)).map((p) => ({ k, d, p })));
    if (!list.length) continue;
    const x = rng.pick(list);
    v.ask = { who: x.p.id, k: x.k, since: w.day, due: w.day + x.d.days };
    cool[`ask:${v.id}`] = w.day + 120; cool[`${x.k}:${x.p.id}:${v.id}`] = w.day + 2 * YEAR;
    open++;
  }
}

// ---------------------------------------------------------------- what can be done with one of them

const REST = 60;
const resting = (w: World, k: string, p: Person): string | undefined => ((w.player.cool?.[`r:${k}:${p.id}`] ?? 0) > w.day ? 'Not again so soon.' : undefined);
const rest = (w: World, k: string, p: Person) => { (w.player.cool ??= {})[`r:${k}:${p.id}`] = w.day + REST; };

/** What he has noticed: the most useful thing he could tell the player about the place today. */
function news(w: World, v: Venue, p: Person): string {
  const m = P(w, v.manager), others = staffOf(w, v).filter((x) => x.p.id !== p.id), cold = others.find((x) => loyalty(w, x.p.id, me(w).id) < 5), long = others.find((x) => stoodLong(w, x.p));
  if (v.skim && m && m.id !== p.id) return `${He(p)} looked at the door first. ${first(m)} keeps some back, ${he(p)} said: about ${$(v.skim)} last month, in ${his(m)} left shoe.`;
  if (v.heat > 40) return `${He(p)} says there's been the same grey Ford across the street since the weekend. One of them has a cold.`;
  if (long) return `${He(p)} says ${first(long.p)} has been asking what places go for. ${He(long.p)} won't stand there for ever.`;
  if (cold) return `${He(p)} says ${first(cold.p)} has nothing good to say about you, and says it on your time.`;
  if (v.book?.on && v.book.cond < 45) return `${He(p)} says the place is coming apart. ${He(p)} showed you a piece of it.`;
  return `${He(p)} says it's all fine. ${He(p)} told you about a customer and a goat, and it took the full hour.`;
}

function doings(w: World, v: Venue, h: Hand): { key: DeskGroup['key']; label: string; list: Doing[] }[] {
  const { p, k } = h, pl = me(w), a = askOn(w, v), conn = !!p.conn, post = k !== 'pit' && k !== 'minds' ? k : undefined;
  const bonus = era(w, 60), feel = loyalty(w, p.id, pl.id);
  const care: Doing[] = [
    { key: 'bonus', label: 'Something extra', hint: `${He(p)} thinks better of you.`, price: bonus, block: resting(w, 'bonus', p), run: (c) => { rest(w, 'bonus', p); pay(c, v, bonus, `something extra for ${nm(p)}`); p.wealth += bonus; remember(w, p.id, pl.id, { kind: 'debt', act: 'gift', w: 7 }); return `You put it in ${first(p)}'s top pocket and patted it. ${He(p)} patted it too, all evening.`; } },
    { key: 'drink', label: 'Sit down with him for an hour'.replace('him', him(p)), hint: `${He(p)} warms to you, and tells you what goes on there.`, hours: 1, block: resting(w, 'drink', p), run: (c) => { rest(w, 'drink', p); remember(c.w, p.id, pl.id, { kind: 'bond', act: 'night_out', w: 6 }); return `You had the corner table, and ${first(p)} talked. ${news(w, v, p)}`; } },
  ];
  if (post && !v.book!.auto) care.push({ key: 'teach', label: 'Have him taught'.replace('him', him(p)), hint: `Four months of lessons in ${POST[post].word}. The page of the place, below, says who teaches and what it costs.`, block: teachBar(w, v, post), run: (c) => houseAct(c, v.id, 'teach', post) });
  const lean: Doing[] = [
    { key: 'warn', label: 'Remind him whose place it is'.replace('him', him(p)), hint: `${He(p)} is afraid of you, or only insulted.`, hours: 1, odds: nerve(w), hard: true, block: resting(w, 'warn', p), run: (c, ok) => { rest(w, 'warn', p); if (ok) { remember(c.w, p.id, pl.id, { kind: 'dread', act: 'threatened', w: 10 }); for (const m of ['fingers']) (w.player.cool ??= {})[`${m}:${p.id}`] = w.day + 2 * YEAR; return `You asked ${first(p)} to count the till while you watched. It was right. ${He(p)} counted it again anyway, and a third time after you'd gone.`; } sore(c, p, 8); return `${first(p)} counted the till for you, out loud and slowly, and asked if you would like to sign for it.`; } },
  ];
  const change: Doing[] = [];
  if (conn && k !== 'pit') change.push({ key: 'more', label: p.conn!.more ? 'Put him back on the ordinary wage'.replace('him', him(p)) : 'Pay him half as much again'.replace('him', him(p)), hint: p.conn!.more ? `${He(p)} would mind.` : `3% of the take instead of 2%. Nobody could buy ${him(p)} to leave a door open.`, run: () => { p.conn!.more = !p.conn!.more; remember(w, p.id, pl.id, p.conn!.more ? { kind: 'debt', act: 'took_my_part', w: 7 } : { kind: 'slight', act: 'shrugged_off', w: 7 }); return p.conn!.more ? `${first(p)} did the sum on the back of ${his(p)} hand, and looked at it all evening.` : `${first(p)} said that ${he(p)} quite understood. ${He(p)} has stopped whistling.`; } });
  if (conn && feel >= 8) change.push({ key: 'vouch', label: 'Ask if he knows somebody'.replace('he', he(p)), hint: 'A friend or a cousin who could work for you. If one of them steals, it is on both.', block: vouchFor(w, v, p) ? resting(w, 'vouch', p) : 'Everybody that they know has said no, or yes.', run: (c) => { const x = vouchFor(w, v, p); rest(w, 'vouch', p); if (!x) return ''; const co = cornerOf(c.w); co.won[x.id] = w.day + 1000; co.used[`by:${x.id}`] = p.id; return `“There's ${nm(x)},” said ${first(p)}, “from ${w.hoods[x.hood].name}. I'd put my hand in the fire for ${him(x)}.” ${He(x)} would say yes now. ${cap(POST[bestPost(x)].label.toLowerCase())}, ${he(p)} thought.`; } });
  if (conn && k !== 'pit') change.push({ key: 'pit', label: 'Make him pit boss'.replace('him', him(p)), hint: `${He(p)} runs the place day to day on ${his(p)} own head for money (${skill(p, 'acumen')}), for ${Math.round(PIT_PAY * 100)}% of the take.`, block: pitBar(w, v, p), run: (c) => { setPit(c, v, p); return pitSaid(v, p); } });
  if (conn || post) change.push({ key: 'home', label: k === 'pit' ? 'Run it yourself again' : 'Send him home'.replace('him', him(p)), hint: k === 'pit' ? `${He(p)} goes home, and the minding is yours again.` : 'The post is empty until you fill it.', hard: true, run: (c) => { if (k === 'pit') setPit(c, v); else dropMan(w, v, p); if (conn) remember(w, p.id, pl.id, { kind: 'slight', act: 'cut_loose', w: 4 }); return `${first(p)} handed over ${k === 'pit' ? 'the keys' : his(p) + ' apron'} and asked if it was something ${he(p)}'d said.`; } });
  const out: { key: DeskGroup['key']; label: string; list: Doing[] }[] = [];
  if (a?.p.id === p.id) out.push({ key: 'give', label: 'What was asked', list: [...a.d.does(w, v, p).map((x) => ({ ...x, key: `ask.${x.key}`, run: (c: Ctx, ok: boolean) => { v.ask = undefined; return x.run(c, ok); } })), { key: 'ask.no', label: 'Say no', hint: feel < 10 ? `${He(p)} already thinks little enough of you.` : `${He(p)} will be sore about it for a while.`, run: (c) => { v.ask = undefined; sore(c, p, 6); return `${first(p)} said it was only a question.`; } }] });
  out.push({ key: 'care', label: 'Look after', list: care }, { key: 'ask', label: 'Lean on', list: lean });
  if (change.length) out.push({ key: 'terms', label: 'Change', list: change });
  return out;
}
const bestPost = (x: Person): Post => [...POSTS].sort((a, b) => skill(x, POST[b].skill) - skill(x, POST[a].skill))[0];
/** Somebody that he knows who has turned the player down so far. */
const vouchFor = (w: World, v: Venue, p: Person): Person | undefined => { const l = refusers(w, v, street(w, v), 12).map((x) => x.p).filter((x) => x.id !== p.id && !((w.player.corner?.won[x.id] ?? 0) > w.day)); return l.find((x) => x.houseId === p.houseId) ?? l.find((x) => x.hood === p.hood) ?? l[0]; };
const pitSaid = (v: Venue, p: Person) => `${nm(p)} has the keys to ${v.name}. It's still yours, and ${he(p)} still brings you the book on Sundays. ${He(p)} has bought a stool, and has told people that it's a chair.`;

/** Something on the page has been pressed. `key` is what, and the place after a colon; `seat` is the person. */
export function racketAct(c: Ctx, key: string, seat?: number, arg?: string): string {
  const { w } = c, pl = me(w), [what, id] = key.split(':'), v = w.venues.find((x) => x.id === Number(id));
  if (!v || !pl || !isAlive(pl) || !v.racket || !mayRun(w, v)) return 'That is not yours to settle.';
  if (isInside(w, pl)) return 'You are locked up. It will wait.';
  const say = (msg: string, p?: Person) => { if (msg) chron(w, { kind: 'action', text: msg, people: p ? [pl.id, p.id] : [pl.id], houses: [pl.houseId], weight: 1, public: false }); return msg; };
  if (what === 'pitboss') {
    if (!arg) { if (v.pit === undefined) return ''; setPit(c, v); return say(`You mind ${v.name} yourself again.`); }
    const x = P(w, Number(arg)), no = x ? pitBar(w, v, x) : 'Not possible.';
    if (no || !x) return no ?? 'Not possible.';
    setPit(c, v, x);
    return say(pitSaid(v, x), x);
  }
  if (what === 'mine') return setPlace(c, v.id, 'mind', pl.id);
  const h = staffOf(w, v).find((x) => x.p.id === seat), d = h && doings(w, v, h).flatMap((g) => g.list).find((x) => x.key === what);
  if (!h || !d) return 'It sorted itself out before you got there.';
  if (d.block) return d.block;
  if (d.price && till(v) + pl.wealth < d.price) return 'Neither the till nor your pocket has it.';
  const hours = d.hours ? hoursFor('racket_word') : 0;
  if ((w.player.ap ?? 0) < hours) return noHours(hours);
  if (hours) spendHours(w, hours);
  return say(d.run(c, d.odds === undefined || c.rng.chance(d.odds)), h.p);
}

// ---------------------------------------------------------------- the page

export interface RacketCaller { venue: number; who: number; name: string; place: string; text: string; due: string; soon: boolean }
export interface RacketsView {
  /** Why there is nothing here yet, or nothing he can do today. */
  none?: string; locked?: string;
  rows: { id: number; name: string; hood: string; racket: string; take: number; state: string; calls: number }[];
  wants: RacketCaller[];
  id?: number; venue?: VenueView;
  /** Who runs it from day to day, and who could. */
  pit?: { who?: PersonRef; line: string; bar?: string; can: { ref: PersonRef; n: number; as: string }[]; wage: number; mine: boolean };
  staff: Omit<DeskView, 'sideKey'>[];
}
export function racketsCalling(w: World): RacketCaller[] {
  return racketsOf(w).flatMap((v) => { const a = askOn(w, v); return a ? [{ venue: v.id, who: a.p.id, name: nm(a.p), place: v.name, text: a.d.short(w, v, a.p), due: fmtMonth(a.due), soon: a.due - w.day < 30 }] : []; }).sort((a, b) => Number(b.soon) - Number(a.soon));
}
export function racketsCount(w: World): CallCount | undefined {
  const pl = P(w, w.player.charId);
  if (!pl || !isAlive(pl) || isInside(w, pl) || (pl.away && pl.away.until > w.day) || (pl.rank === 'boss' && w.player.delegate?.street)) return undefined;
  const l = [...cornerCalls(w), ...racketsCalling(w).map((x) => ({ who: `${x.name}, ${x.place}`, text: `${x.text}, by ${x.due}`, soon: x.soon }))];
  return l.length ? { n: l.length, soon: l.some((x) => x.soon), lines: l.slice(0, 6).map(({ who, text }) => ({ who, text })) } : undefined;
}
const FEEL: [number, string][] = [[45, 'would go to prison for you'], [28, 'loyal'], [15, 'well disposed'], [5, 'there for the wage'], [-10, 'cool'], [-999, 'would be glad to see the back of you']];
const toChoice = (w: World, v: Venue, x: Doing): Choice => ({ key: `${x.key}:${v.id}`, label: x.label, hint: x.hint, hours: x.hours ? hoursFor('racket_word') : 0, price: x.price, odds: x.odds === undefined ? undefined : pctOf(x.odds), hard: x.hard, block: x.block ?? (x.price && till(v) + me(w).wealth < x.price ? 'Neither the till nor your pocket has it.' : undefined) });

function card(w: World, v: Venue, h: Hand): Omit<DeskView, 'sideKey'> {
  const { p, k } = h, pl = me(w), a = askOn(w, v), feel = loyalty(w, p.id, pl.id), post = k !== 'pit' && k !== 'minds' ? k : undefined;
  const rows: { k: string; v: string; tone?: 'blood' | 'law'; tip?: string }[] = post ? [{ k: cap(POST[post].word), v: `${skill(p, POST[post].skill)} of 20`, tip: `The skill this post uses. ${POST[post].hint} It grows with months at the post, and faster with a teacher.` }] : [{ k: 'Head for money', v: `${skill(p, 'acumen')} of 20`, tip: 'Whoever runs a place runs it on this. The better the head, the more it takes.' }, { k: 'Running a house', v: ['green', 'able', 'good', 'a master'][stewardOf(p)], tip: 'Each step above green adds 3% to a place in hand. It comes with months of running one.' }];
  rows.push({ k: 'Paid', v: k === 'pit' ? `${Math.round(PIT_PAY * 100)}% of the take` : k === 'minds' ? 'his share of the take'.replace('his', his(p)) : `${p.conn ? 2 : 3}% of the take`, tip: 'Paid every month, before anybody divides what is left.' });
  const since = p.conn?.since ?? (post ? v.book?.at?.[post] : undefined);
  if (since !== undefined) rows.push({ k: 'Since', v: fmtMonth(since) });
  if (isInside(w, p)) rows.push({ k: 'Now', v: 'locked up', tone: 'blood' }); else if (p.away && p.away.until > w.day) rows.push({ k: 'Now', v: `away until ${fmtMonth(p.away.until)}` });
  const notes: string[] = [];
  if (post && stoodLong(w, p)) notes.push(`${He(p)} wants a place of ${his(p)} own.`);
  if (post && p.conn && (post === 'book' || post === 'deal')) notes.push(`Worth ${Math.round(TOLD * 100)}% of what a man of the crew would be there. Nobody tells ${him(p)} everything.`);
  if (p.conn && (p.cutout?.jobs ?? 0) > 0) notes.push(`${He(p)} used to do quieter work for you, and remembers it.`);
  if (v.book?.teach && post && (v.book.teach[post] ?? 0) > w.day) notes.push('Being taught.');
  return {
    id: p.id, house: h.as, who: ref(w, p), called: nm(p), side: p.conn ? (p.sex === 'f' ? 'Connected' : 'Connected guy') : 'One of the outfit', quirk: '', home: false,
    flag: a?.p.id === p.id ? { text: a.d.short(w, v, p), due: fmtMonth(a.due), soon: a.due - w.day < 30 } : undefined,
    rows, trust: { n: Math.max(0, Math.min(100, feel + 30)), word: `${cap(FEEL.find(([n]) => feel >= n)![1])}`, tip: 'How they feel about you, from what you have done for them and to them. People who think well of you stay when it goes wrong, and say less if they are arrested.' }, notes,
    groups: doings(w, v, h).map((g) => ({ key: g.key, label: g.label, choices: g.list.map((x) => toChoice(w, v, x)) })),
  };
}

export function racketsView(w: World, id?: number, hood?: number): RacketsView {
  const pl = P(w, w.player.charId), all = (pl && isAlive(pl) ? racketsOf(w) : []).filter((v) => hood === undefined || v.hood === hood);
  if (!pl || !all.length) return { none: `You have no racket to run yet. ${pl?.rank !== 'boss' ? 'Ask your capo for one, or take one,' : 'Take one,'} and it will be here.`, rows: [], wants: [], staff: [] };
  const wants = racketsCalling(w).filter((x) => all.some((v) => v.id === x.venue)), v = all.find((x) => x.id === id) ?? all.find((x) => x.id === wants[0]?.venue) ?? all[0], pit = pitOf(w, v) ?? P(w, v.pit), m = P(w, v.manager), mine = v.manager === pl.id;
  const locked = isInside(w, pl) ? 'You are locked up. The rackets run the way you left them.' : pl.rank === 'boss' && w.player.delegate?.street ? 'Your underboss sees to the street.' : undefined;
  const near = (n: number) => (n >= 200 ? Math.round(n / 50) * 50 : Math.round(n / 10) * 10);
  return {
    locked, wants, id: v.id, venue: venueView(w, v),
    rows: all.map((x) => { const r = runner(w, x); return { id: x.id, name: x.name, hood: w.hoods[x.hood].name, racket: RACKETS[x.racket!].label, take: near(usualGross(w, x)), state: `${x.pit !== undefined && r ? `${first(r)} runs it for you` : x.manager === pl.id ? 'you mind it' : r ? `${first(r)} minds it` : 'nobody minds it'}${inHand(x) ? (x.book!.auto ? '' : ', in hand') : ''}`, calls: wants.filter((q) => q.venue === x.id).length }; }),
    pit: {
      who: pit ? ref(w, pit) : undefined, mine, wage: near(usualGross(w, v) * PIT_PAY), bar: locked ?? pitBar(w, v),
      line: pit ? (pitOf(w, v) ? `${first(pit)} runs it from day to day, on a head for money of ${skill(pit, 'acumen')}. It's yours, and it doesn't miss you when you're out.` : `${first(pit)} isn't there to run it, so it falls to you.`) : mine ? `You mind it yourself, on a head for money of ${skill(pl, 'acumen')}. When you're out on a job it takes 30% less.` : m ? `${nm(m)} minds it, and keeps ${his(m)} share. ${His(m)} crew's money, not a wage.` : 'Nobody minds it.',
      can: locked ? [] : pits(w, v).filter((x) => x.id !== v.pit).map((x) => ({ ref: ref(w, x), n: skill(x, 'acumen'), as: x.conn ? 'works there' : 'from the neighbourhood' })),
    },
    staff: staffOf(w, v).map((h) => card(w, v, h)),
  };
}
