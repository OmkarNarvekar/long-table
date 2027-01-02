// The Corner page, read out of everything in this folder, and the one door that all its buttons come in by. People are shown on the
// same cards as the captains, the offices and the men inside (force/view.ts, DeskView).
import { fmtMonth } from '../calendar';
import { connAt, jobOf, pitOf, refusers, street as folkOf } from '../connected';
import { POST } from '../data/houses';
import type { Choice, DeskView } from '../force/view';
import { MANNERS, MANNER_KEYS, mannerOf, type Manner } from '../manner';
import { rivalsOf } from '../house';
import { addHeat, sentiment } from '../street';
import { first, He, he, him, His, his, nm } from '../text';
import type { Person, Venue, World } from '../types';
import { ensureIndex, hoursFor, isAlive, isInside, loyalty, noHours, P, remember, skill, spendHours, type Ctx } from '../world';
import { castRows, ref } from '../view';
import { RACKETS } from '../data/rackets';
import type { PersonRef } from '../viewtypes';
import { answersTo, courtAct, hoodsOf, playTable, story, waitingCount } from './court';
import { doorsOf, type Door } from './doors';
import { GIVE, type Give } from './envelope';
import { $, busy, cap, cornerOf, deed, era, lim, me, monthNo, odds, oldMan, pct, purse, rest, rested, say, SEATS, spend, spendQuiet, yr } from './kit';
import { canPay, holdAct, isEarner, lookOdds, holdOf, holdText, keeperOf, MAX_HOLDS, monthly, offerOf, paysAll, riskOf, sizeCost, SIZES, tapeOf, WAYS, worthAll, yearly } from './holdings';
import { dreamAct, dreamDef, dreamsFor, lookOf, moveTable, signs } from './life';
import { ANGLES, angleAct, angleOdds, angleOf, angleText, AS, hungry, openStash, partnerAct } from './money';
import { accuse, bleedAct, clockOf, clueLines, nightAct, nightBar, nightEvent, ownerAct, ownerOf, regAct, regDef, regTell, ROOMS, setRoom, strain, suspects, workAct, worksOf, yieldLine } from './places';
import { backOdds, buyStaff, doorWord, ears, manner as mannerOfPlace, ownPlaces, raidAct, raidOf, raidView, strike, strikeOdds, takeBack, targets, venueOf, type Force, type RaidView } from './raids';
import { fitsOf, TYPES } from './types2';
import type { Axis, Waiting } from './types';

type Card = Omit<DeskView, 'sideKey'>;
const AX: [Axis, string, string][] = [['love', 'Love', 'What the street feels for you. Answer people at your table, be generous, spend on them.'], ['fear', 'Fear', 'What people think you would do. It comes from what you have done.'], ['money', 'Money', 'Places, angles, and cash in your pocket.'], ['secrets', 'Secrets', 'What you know about people, and what they owe you for not saying it.'], ['family', 'Loyalty to the family', 'Standing, a full envelope, and doing as you are told.'], ['friends', 'Your own friends', 'Partners in other outfits, and people who would come if you rang.'], ['self', 'Looking after yourself', 'What you keep back, and who you would leave behind.'], ['reach', 'Reach', 'How many neighbourhoods you have a hand in, and how high you have climbed.'], ['show', 'Show', 'Clubs, clothes and big nights. People have seen you.'], ['clean', 'Clean hands', 'Honest businesses, and no blood.']];

export interface CornerView {
  none?: string; locked?: string; hood: number; table: number; tableAt: string;
  /** How many of his places want something from him now, in every part of town. */
  placeAsks: number;
  hoods: { id: number; name: string; calls: number; soon: boolean; table: boolean; places: number }[];
  name: { nick?: string; type?: string; line: string; tip: string; opens?: string; shuts?: string; end?: string; since?: string; axes: { k: string; n: number; tip: string }[]; next?: string; past: string[] };
  street: { year: number; look: number[]; month: number; heat: number; years: { y: number; s: number[] }[]; places: { id: number; name: string; kind: string; tier: number; yours: boolean; raid: boolean; shut: boolean }[]; doors: Record<number, Door>; people: { ref: PersonRef; why: string; feel: string }[]; signs: { t: string; on: boolean; why: string }[]; respect: number; fear: number; bar?: string };
  court: { seats: number; of: number; left: boolean; cards: Card[]; next?: string; near: { d: string; t: string }[]; last?: string; manner: { k: Manner; on: boolean; all: { k: Manner; label: string; hint: string }[] } };
  raids: RaidView[]; order: 'ask' | 'pit' | 'pay';
  lost: { id: number; name: string; who: string; until: string; choices: Choice[] }[];
  scout: { id: number; name: string; hood: string; owner: string; racket: string; door: string; choice: Choice }[];
  money: { old?: PersonRef; give: Give; gives: { k: Give; label: string; hint: string }[]; was?: { due: number; gave: number }; stash: number; sus: { n: number; word: string }; credit: { n: number; word: string }; expect: number };
  angles: Card[]; partners: Card[]; hungry: Card[]; moved: boolean;
  /** Clean money put away: what it is worth and pays, how the market stands, what he has, and what he has been offered. */
  quiet: { worth: number; pays: number; made: number; tape: { word: string; pct: number; tip: string }; holds: Card[]; offers: Card[] };
  dream: { now?: { label: string; line: string; saved: number; cost: number; step: number }; can: { k: string; label: string; line: string; cost: number }[]; done: string[] };
  story: { d: string; t: string }[];
  night?: { place: string; clock: string; pot: number; risk: number; text: string; said?: string; a?: string; b?: string; last: boolean };
  place?: PlaceExtra;
}
export interface PlaceExtra {
  id: number; name: string; works: Choice[]; night?: Choice; rooms: { now?: string; bar?: string; can: { k: string; label: string; hint: string }[]; cost: number };
  regs: Card[]; owner?: Card; bleed: { on: number; bar?: string }; theft?: { n: number; since: string; clues: string[]; who: Card[] };
  manner: { hidden: number; tough: number; loved: number }; ears: { n: number; who: string; missing: string }; round: Card[]; story: { d: string; t: string }[];
}

const card = (w: World, p: Person, o: Partial<Card> & { house: string; side: string }): Card => ({ id: p.id, who: ref(w, p), called: nm(p), quirk: '', home: false, rows: [], groups: [], ...o, side: cap(o.side), notes: (o.notes ?? []).map(cap) });
const word = (n: number, l: [number, string][]) => l.find(([a]) => n >= a)?.[1] ?? l[l.length - 1][1];
const FEEL: [number, string][] = [[40, 'would do anything for you'], [18, 'owes you'], [6, 'thinks well of you'], [-4, 'polite'], [-18, 'has not forgotten'], [-999, 'can\'t stand the sight of you']];
const feelBar = (w: World, p: Person) => { const n = loyalty(w, p.id, me(w).id); return { n: Math.max(0, Math.min(100, n + 40)), word: cap(word(n, FEEL)), tip: 'What they feel about you, from what you have done for them and to them.' }; };
const choice = (key: string, label: string, hint: string, o: Partial<Choice> = {}): Choice => ({ key, label, hint, hours: 0, ...o });
const H = () => hoursFor('racket_word');

/** Everybody a story at the table names: the one who is asking, whoever it is about, and the relative in it. */
const inIt = (w: World, x: Waiting, text: string) => [P(w, x.who), ...[P(w, x.kin), P(w, x.about)].filter((p) => p && text.includes(first(p)))];
function waitingCard(w: World, x: Waiting): Card {
  const p = P(w, x.who)!, s = story(w, x), k = cornerOf(w);
  return card(w, p, { house: s.title, side: `${cap(jobOf(p))}, ${w.hoods[p.hood].name}`, quirk: s.text, cast: castRows(w, inIt(w, x, s.text)), flag: { text: k.seats > 0 ? 'A word with you' : 'You have run out of evening', due: fmtMonth(x.until), soon: x.until - w.day <= 32 }, trust: feelBar(w, p),
    groups: [{ key: 'give', label: 'Answer', choices: answersTo(w, x).map((a) => choice(`court.${a.key}:${x.id}`, a.label, a.hint, { price: a.price, odds: a.odds, block: a.block })) }] });
}
function angleCard(w: World, id: number): Card | undefined {
  const q = angleOf(w, id), old = oldMan(w); if (!q) return undefined;
  const { a, d } = q, p = P(w, a.who)!, cost = era(w, d.cost), moved = cornerOf(w).moved === monthNo(w), block = moved ? 'You have done your one big thing this month.' : purse(w) < cost ? 'You haven\'t got it.' : undefined;
  if (!a.open) return card(w, p, { id: a.id, house: d.name, side: `${cap(jobOf(p))}, ${w.hoods[a.hood].name}`, quirk: angleText(w, a, d.tell), rows: [{ k: 'Would bring', v: `about ${$(era(w, d.pay))} a month`, tip: 'What it would make until somebody copies it. That takes one to three years.' }, { k: 'Goes by', v: `your ${d.skill} (${skill(me(w), d.skill)})`, tip: 'The skill of yours that decides whether it comes off.' }], flag: { text: 'It is there until somebody else sees it', due: fmtMonth(a.until), soon: a.until - w.day < 32 },
    groups: [{ key: 'give', label: 'Follow it', choices: [choice(`angle.go:${a.id}`, d.do, old ? `And say nothing to ${nm(old)}. All of it goes into your tin, and ${he(old)} might hear.`.replace('he might', `${he(old)} might`) : 'All of it goes into your tin.', { price: cost, odds: pct(angleOdds(w, d)), hours: H(), block }), ...(old ? [choice(`angle.tellgo:${a.id}`, `${d.do}, and tell ${nm(old)} first`, `${He(old)} takes a third. ${He(old)} thinks better of you, and it lasts longer before anybody dares to copy it.`, { price: cost, odds: pct(angleOdds(w, d)), hours: H(), block })] : [])] }] });
  return card(w, p, { id: a.id, house: d.name, side: a.copied ? 'They have caught on' : 'Yours, and nobody else\'s', quirk: angleText(w, a, a.copied ? d.copy : d.won), rows: [{ k: 'Brings', v: `about ${$(a.pay! * (a.copied ? 0.45 : 1))} a month` }, { k: 'So far', v: $(a.made ?? 0) }, { k: 'The old man', v: !old ? 'there isn\'t one' : a.told ? 'knows, and takes a third' : 'doesn\'t know', tip: 'If he knows, he takes a third and trusts you more. If he doesn\'t, it goes in your tin, and every month there is a little more for him to hear about.' }],
    groups: [{ key: 'terms', label: 'Change', choices: [...(old && !a.told ? [choice(`angle.told:${a.id}`, `Tell ${nm(old)} about it`, `${He(old)} takes a third from now on, and doubts you less.`)] : []), choice(`angle.sell:${a.id}`, 'Sell it', `About ${$(a.pay! * (a.copied ? 4 : 11))}, once.`, { hard: true })] }] });
}
const TAPE = 'Where the market stands against a year ago. Shares and the gambles move with it. Paper, buildings, shops and land mostly do not, and nor do the rights.';
const LOOKED: Record<string, [string, string]> = {
  '0': ['Sound', 'Nothing wrong with it turned up.'], '1': ['Thinner than it sounds', 'It is what it says, but it is not much of what it says.'], '2': ['Rotten', 'It is not what it says, and whoever put it in front of you knows it.'], '-1': ['You could not make it out', 'Nobody would say anything that you could use.'],
};
function offerCard(w: World, id: number): Card | undefined {
  const x = offerOf(w, id); if (!x) return undefined;
  const { o, d } = x, p = P(w, o.who)!, usual = sizeCost(w, d, 1), risk = riskOf(d), way = WAYS[d.way], y = yearly(w, d), look = o.look, full = (cornerOf(w).holds ?? []).length >= MAX_HOLDS;
  const lk = look ? LOOKED[look.q] : undefined;
  return card(w, p, { id: o.id, house: d.name, side: `${cap(jobOf(p))}, ${w.hoods[o.hood].name}`, quirk: holdText(w, o, p, d.tell),
    rows: [
      { k: 'What it is', v: way.label, tip: way.tip },
      { k: 'Usual sum', v: $(usual), tip: 'What the middle choice below costs. A little is two in five of it, and a great deal is three times.' },
      { k: 'Pays', v: y > 0 ? `about ${$((usual * y) / 12)} a month on the usual sum${d.beta || (d.grow ?? 0) > 0.01 ? ', and whatever it gains' : ''}` : 'nothing while you wait, it gains or it does not', tip: `Out of your own pocket, and into it. It is clean: nobody above you takes a share of it, and it does not go through the envelope. What it pays is a fraction of what it is worth, so it rises and falls with that.${isEarner(w) ? ' Money sticks to you: it pays a quarter more than it does for most.' : ''}` },
      { k: 'How it goes', v: risk.word, tip: risk.tip },
      { k: 'Getting out', v: d.out ? `costs ${Math.round(d.out * 100)} in 100` : 'costs nothing', tip: d.term ? 'It is paid back whole, after a few years, on the day. Selling it early costs that much.' : 'Whoever buys it off you takes that much. Selling is always possible, and never free.' },
      ...(lk ? [{ k: 'What you found', v: look!.sure ? lk[0] : look!.q === -1 ? lk[0] : `${lk[0]}, as far as you could tell`, tip: look!.sure ? `${lk[1]} You asked well.` : `${lk[1]} You may have missed something. A rotten one can look sound to somebody who has not got the time.` }] : []),
    ],
    flag: { text: 'It is there until somebody else says yes', due: fmtMonth(o.until), soon: o.until - w.day < 32 },
    groups: [
      ...(look ? [] : [{ key: 'ask' as const, label: 'Find out', choices: [choice(`hold.look:${o.id}`, 'Ask round about it first', 'A week of asking. It might tell you that it is sound, or thin, or rotten. It might not.', { odds: pct(lookOdds(w)), hours: H() })] }]),
      { key: 'give' as const, label: 'Put money in', choices: SIZES.map((s, i) => { const cost = sizeCost(w, d, i), pay = canPay(w, cost); return choice(`hold.buy${i}:${o.id}`, s.label, pay.tin > 0 ? `${$(pay.tin)} of it out of the tin, and it costs ${$(pay.fee)} to make it look as if it came from somewhere. He might hear.` : 'Out of your pocket.', { price: cost, hours: H(), block: full ? 'You have enough of it out there to keep an eye on.' : pay.ok ? undefined : 'You haven\'t got it.' }); }) },
    ] });
}
function holdCard(w: World, id: number): Card | undefined {
  const x = holdOf(w, id); if (!x) return undefined;
  const { h, d } = x, p = keeperOf(w, h), risk = riskOf(d), way = WAYS[d.way], net = Math.round(h.worth * (1 - d.out)), up = Math.round((h.worth / h.put - 1) * 100);
  return card(w, p, { id: h.id, house: d.name, side: `Since ${fmtMonth(h.since)}, ${w.hoods[h.hood].name}`, quirk: h.last ? h.last.t : holdText(w, h, p, d.took),
    rows: [
      { k: 'Put in', v: $(h.put) },
      { k: 'Worth now', v: `${$(h.worth)}${d.way === 'paper' ? '' : ` (${up >= 0 ? 'up' : 'down'} ${Math.abs(up)} in 100)`}`, tip: d.way === 'paper' ? 'Paper is paid back at what it cost, whatever the market does. Prices nibble at it.' : 'What it would fetch before the man who buys it takes his slice. It is only on paper until you sell.' },
      { k: 'Pays', v: h.gone ? 'nothing: it has gone' : h.dry ? `nothing, for ${h.dry} more month${h.dry === 1 ? '' : 's'}` : yearly(w, d, h.q) > 0 ? `about ${$(monthly(w, d, h))} a month` : 'nothing, and is not meant to', tip: 'Into your own pocket, clean. Nobody above you takes a share of it.' },
      { k: 'Paid so far', v: $(h.made), tip: 'All that it has paid you, not counting what it is worth.' },
      { k: 'Sold today', v: $(net), tip: d.out ? `What you would get after the ${Math.round(d.out * 100)} in 100 that it costs to get out.` : 'What you would get.' },
      ...(h.left !== undefined ? [{ k: 'Comes due', v: `in about ${Math.max(1, Math.round(h.left / 12))} year${h.left > 17 ? 's' : ''}`, tip: 'It is paid back whole on the day, with nothing to do.' }] : []),
      { k: 'What it is', v: `${way.label}, ${risk.word.toLowerCase()}`, tip: `${way.tip} ${risk.tip}` },
    ],
    groups: [{ key: 'terms', label: 'Change', choices: [choice(`hold.sell:${h.id}`, h.gone ? 'Write it off' : 'Sell it', h.gone ? `What is left is ${$(net)}.` : `${$(net)}, in your pocket, and clean.`, { hard: true })] }] });
}
const SUS: [number, string][] = [[70, 'He has started to count it twice'], [45, 'He weighs it in his hand'], [22, 'He has asked how business is'], [8, 'Now and then he looks at your shoes'], [0, 'He suspects nothing']];
const CRED: [number, string][] = [[70, 'He tells people that you are like a son to him'], [40, 'He would put in a word for you'], [15, 'He thinks that you are all right'], [0, 'He has no opinion of you']];

function placeExtra(w: World, v: Venue): PlaceExtra {
  const k = cornerOf(w), nb = nightBar(w, v), own = ownerOf(w, v), t = k.theft?.venue === v.id ? k.theft : undefined, left = ownPlaces(w).length;
  const round = v.book?.on ? refusers(w, v, folkOf(w, v), 4) : [];
  return {
    id: v.id, name: v.name,
    works: worksOf(w, v).map((x) => choice(`work.${x.key}:${v.id}`, x.x.act, `${x.x.label}. ${yieldLine(x.x)}`, { odds: pct(x.odds), hours: H(), block: x.block })),
    night: choice(`night.open:${v.id}`, 'Work the room yourself for a night', 'You stay as long as you dare. The money grows every hour, and so does the chance that somebody comes through the door.', { hours: H(), block: nb }),
    rooms: { now: k.rooms[v.id], bar: !rested(w, `room:${v.id}`) ? `They have only just moved the furniture. Not before ${fmtMonth(k.used[`room:${v.id}`])}.` : undefined, can: Object.entries(ROOMS).map(([key, r]) => ({ k: key, ...r })), cost: era(w, 45) },
    regs: k.regs.filter((r) => r.venue === v.id).flatMap((r) => { const p = P(w, r.id), d = regDef(r.k); return p && d ? [card(w, p, { house: 'A regular', side: cap(jobOf(p)), quirk: regTell(d.line, p), rows: [{ k: 'Owes you', v: `${r.owes} of 100`, tip: 'It grows every month that they come in, and faster if you are kind. Asking for something uses up 40 of it.' }, { k: 'Since', v: fmtMonth(r.since) }], notes: [regTell(d.tip, p)], trust: feelBar(w, p),
      groups: [{ key: 'care', label: 'Look after', choices: [choice(`reg.house:${p.id}`, 'Something on the house', `${He(p)} owes you a little more.`, { price: era(w, 25), block: (r.used ?? 0) > w.day ? 'Not again so soon.' : undefined })] }, { key: 'ask', label: 'Ask', choices: [choice(`reg.ask:${p.id}`, regTell(d.ask, p), d.hint, { block: r.owes < 40 ? `${He(p)} doesn't owe you enough yet.` : undefined }), choice(`reg.call:${p.id}`, 'Call in the tab', `About ${$(Math.round(era(w, 2.2) * Math.max(20, r.owes)))}. ${He(p)} wouldn't come back.`, { hard: true })] }] })] : []; }),
    owner: own ? card(w, own, { house: 'The name over the door', side: cap(jobOf(own)), quirk: `It says ${own.last} on the window, and the licence, and the bill.`, rows: [{ k: 'How much more', v: word(strain(w, v), [[70, `${he(own)} can't take any`], [45, 'not much'], [22, `${he(own)} grumbles`], [0, `${he(own)} is all right`]]), tone: strain(w, v) >= 60 ? 'blood' : undefined, tip: 'How much more of you the owner can stand. Squeezing the place, bleeding it or taking from the till wears them down. At the end of it they go to the police.' }], trust: feelBar(w, own),
      groups: [{ key: 'care', label: 'Look after', choices: [choice(`own.kind:${v.id}`, 'Do something kind', `${He(own)} breathes easier.`, { price: era(w, 45), block: rested(w, `own:${v.id}`) ? undefined : 'Not again so soon.' }), choice(`own.buy:${v.id}`, `Buy ${him(own)} out, with a lawyer`, 'It would be yours on paper. It could wash money, and there would be nobody left to break.', { price: era(w, 520 * v.tier), block: rested(w, `own:${v.id}`) ? undefined : 'Not again so soon.' })] }, { key: 'move', label: 'Lean on', choices: [choice(`own.lean:${v.id}`, `Take something out of ${his(own)} end`, `Money now. ${He(own)} minds, and so does the street.`, { hard: true, block: rested(w, `own:${v.id}`) ? undefined : 'Not again so soon.' })] }] }) : undefined,
    bleed: { on: k.bleed[v.id] ?? 0, bar: left < 2 && !k.bleed[v.id] ? 'It is the only one that you have.' : undefined },
    theft: t ? { n: t.n, since: fmtMonth(t.since), clues: clueLines(w), who: suspects(w, v).filter((p) => !t.said?.includes(String(p.id))).map((p) => card(w, p, { house: 'Works there', side: `${cap(his(p))} home is in ${w.hoods[p.hood].name}`, rows: [{ k: 'Nerve', v: String(skill(p, 'nerve')) }], notes: [`${p.sex === 'f' ? 'A woman' : 'A man'} of ${Math.floor((w.day - p.born) / 365.25)}.`, stands(w, v, p), ...(p.traits.length ? [`Known to be ${p.traits.slice(0, 5).map((q) => q.replace('standup', 'stand-up')).join(', ')}.`] : [])],
      groups: [{ key: 'move', label: `Say that it's ${him(p)}`, choices: [choice(`theft.keep:${p.id}`, `And let ${him(p)} stay`, `If you're right, you have most of the money back, and somebody who will never do it again.`), choice(`theft.home:${p.id}`, `And send ${him(p)} home`, 'If you\'re right, you have some of the money back.'), choice(`theft.hurt:${p.id}`, `And have ${him(p)} taken down to the cellar`, 'The others would be frightened. If you\'re wrong, they\'d never forgive it.', { hard: true })] }] })) } : undefined,
    manner: mannerOfPlace(w, v), ears: ears(w, v),
    round: round.map(({ p, why }) => card(w, p, { house: 'Won\'t work for you', side: `${cap(jobOf(p))}, ${w.hoods[p.hood].name}`, notes: [why], trust: feelBar(w, p), rows: [{ k: 'Would be good for', v: best(w, p) }],
      groups: [{ key: 'care', label: 'Win round', choices: [choice(`win.gift:${p.id}`, 'See to something that is worrying the family', 'It nearly always helps.', { price: era(w, 70), block: rested(w, `win:${p.id}`) ? undefined : 'Not again so soon.' }), choice(`win.talk:${p.id}`, 'Walk them home, and talk'.replace('them', him(p)), 'It costs nothing, and it may do nothing.', { hours: H(), odds: pct(odds(w, 'presence', 0.15)), block: rested(w, `win:${p.id}`) ? undefined : 'Not again so soon.' })] }] })),
    story: (k.tale[v.id] ?? []).slice().reverse().map((x) => ({ d: fmtMonth(x.d), t: x.t })),
  };
}
const fmtMonthNo = (w: World) => Math.floor(((w.day % 365.25) / 365.25) * 12);
const best = (w: World, p: Person): string => { void w; const l = (Object.keys(POST) as (keyof typeof POST)[]).sort((a, b) => skill(p, POST[b].skill) - skill(p, POST[a].skill))[0]; return `${POST[l].label.toLowerCase()} (${POST[l].word} ${skill(p, POST[l].skill)})`; };
const stands = (w: World, v: Venue, p: Person): string => { const at = connAt(w, v).find((x) => x.p.id === p.id)?.k ?? (Object.keys(POST) as (keyof typeof POST)[]).find((q) => v.book?.posts[q] === p.id); return at === 'pit' ? 'Runs the place day to day.' : at ? `${POST[at].label}.` : 'About the place.'; };

/** Everybody on the street that he would know by name, the ones who matter to him first. */
function folk(w: World, hood: number): CornerView['street']['people'] {
  const k = cornerOf(w), pl = me(w), out = new Map<number, string>(), add = (p: Person | undefined, why: string) => { if (isAlive(p) && p.id !== pl.id && p.hood === hood && !out.has(p.id) && !isInside(w, p)) out.set(p.id, why); };
  for (const x of k.waiting) add(P(w, x.who), 'is waiting to see you');
  for (const v of ownPlaces(w).filter((q) => q.hood === hood)) { add(ownerOf(w, v), `has the name over the door at ${v.name}`); for (const x of connAt(w, v)) add(x.p, `works for you at ${v.name}`); }
  for (const r of k.regs) add(P(w, r.id), `drinks at ${venueOf(w, r.venue)?.name ?? 'your place'}`);
  for (const s of k.seeds) add(P(w, s.who), s.o === 'ill' ? 'you turned away once' : s.o === 'held' ? 'stood in the door for you' : 'you did something for once');
  for (const v of w.venues.filter((q) => q.hood === hood)) add(P(w, v.proprietor), `keeps ${v.name}`);
  for (const id of ensureIndex(w).alive) { if (out.size >= 40) break; const p = w.people[id]; if (p.hood === hood && ['priest', 'teacher', 'baker', 'shopkeeper', 'patrolman', 'sergeant'].includes(p.role)) add(p, `is the ${jobOf(p)}`.replace('is the', ['priest'].includes(p.role) ? 'is the' : `is a`)); }
  return [...out].slice(0, 12).map(([id, why]) => { const p = P(w, id)!; return { ref: ref(w, p), why, feel: word(loyalty(w, id, pl.id), FEEL) }; });
}

export function cornerView(w: World, hood?: number, venue?: number): CornerView {
  const k = cornerOf(w), pl = me(w), hs = hoodsOf(w), old = oldMan(w), own = ownPlaces(w), v = venue === undefined ? undefined : own.find((x) => x.id === venue), h = hood !== undefined && hs.includes(hood) ? hood : v?.hood ?? k.hood;
  const o = pl.outfitId, s = o === null ? { respect: 0, fear: 0 } : sentiment(w, h, o), t = k.type ? TYPES[k.type] : undefined, at = own.find((x) => x.hood === k.hood), n = k.night, e = n && nightEvent(n), fit = fitsOf(k.axis);
  const callsIn = (id: number) => k.waiting.filter((x) => k.seats > 0 && P(w, x.who)?.hood === id).length + k.raids.filter((r) => r.known && venueOf(w, r.venue)?.hood === id).length + own.filter((x) => x.hood === id && x.ask && x.ask.due > w.day).length;
  const d = dreamDef(k.dream?.k);
  return {
    locked: busy(w), none: own.length || pl.outfitId !== null ? undefined : 'You\'re nobody\'s man, and you have no room of your own. The street is there all the same. Get in with somebody, or get hold of a place, and people will start to come.',
    placeAsks: own.filter((x) => x.ask && x.ask.due > w.day).length,
    hood: h, table: k.hood, tableAt: at ? at.name : 'a stool in somebody else\'s bar',
    hoods: hs.map((id) => ({ id, name: w.hoods[id].name, calls: callsIn(id), soon: k.waiting.some((x) => k.seats > 0 && P(w, x.who)?.hood === id && x.until - w.day <= 32) || k.raids.some((r) => r.known >= 3 && venueOf(w, r.venue)?.hood === id), table: id === k.hood, places: own.filter((x) => x.hood === id).length })),
    name: { nick: k.nick, type: t?.name, line: t?.line ?? 'Nobody has a name for you yet. It takes a year or so, and they will make it out of what you do.', tip: t?.tip ?? '', opens: t?.opens, shuts: t?.shuts, end: t?.end, since: k.typeSince !== undefined && t ? fmtMonth(k.typeSince) : undefined, axes: AX.map(([a, l, tip]) => ({ k: l, n: Math.round(k.axis[a] ?? 0), tip })), next: fit[0] && fit[0].k !== k.type && fit[0].n > 15 ? TYPES[fit[0].k].name.toLowerCase() : undefined, past: (k.names ?? []).slice(0, -1).map((x) => `“${x.n}”, ${fmtMonth(x.d)}`) },
    street: { year: yr(w), month: Number(fmtMonthNo(w)), heat: Math.round(w.hoodState?.[h]?.heat ?? 0), look: lookOf(w, h), years: k.look.filter((x) => x.h === h).map((x) => ({ y: x.y, s: x.s })), places: w.venues.filter((x) => x.hood === h).map((x) => ({ id: x.id, name: x.name, kind: x.kind, tier: x.tier, yours: own.includes(x), raid: k.raids.some((r) => r.known && r.venue === x.id), shut: (x.closedUntil ?? 0) > w.day })).sort((a, b) => Number(b.yours) - Number(a.yours) || b.tier - a.tier), doors: doorsOf(w, h), people: folk(w, h), signs: signs(w, h), respect: Math.round(s.respect), fear: Math.round(s.fear), bar: h === k.hood ? 'here' : (k.used.moved ?? 0) > w.day ? `Not before ${fmtMonth(k.used.moved)}.` : undefined },
    court: { seats: k.seats, of: SEATS, left: k.waiting.length > 0, cards: k.waiting.filter((x) => isAlive(P(w, x.who))).sort((a, b) => a.until - b.until).map((x) => waitingCard(w, x)), next: k.stand && !k.waiting.length ? fmtMonth(k.stand) : undefined, near: k.near.slice(-5).reverse().map((x) => ({ d: fmtMonth(x.d), t: x.t })), last: k.last && w.day - k.last.d < 70 ? k.last.t : undefined, manner: { k: mannerOf(w), on: !!w.player.manner?.on, all: MANNER_KEYS.map((q) => ({ k: q, label: MANNERS[q].label, hint: MANNERS[q].hint })) } },
    raids: k.raids.map((r) => raidView(w, r)).filter((x): x is RaidView => !!x), order: k.order ?? 'ask',
    lost: k.lost.flatMap((x) => { const q = venueOf(w, x.venue), by = P(w, x.by); return q ? [{ id: q.id, name: q.name, who: by ? nm(by) : 'them', until: fmtMonth(x.until), choices: [choice(`back.now:${q.id}`, 'Take it back', x.inside !== undefined ? `${nm(P(w, x.inside)!)} is still inside, and would open the side door.` : 'They are still settling in.', { odds: pct(backOdds(w, q.id)), hours: H() }), choice(`back.table:${q.id}`, 'Sit down with them about it', 'You get one try.', { price: era(w, 260 * q.tier), odds: pct(odds(w, 'presence', 0.2)), hours: H() })] }] : []; }),
    scout: targets(w).slice(0, 6).map((q) => ({ id: q.id, name: q.name, hood: w.hoods[q.hood].name, owner: w.outfits[q.owner!].name, racket: q.racket ? RACKETS[q.racket].label : '', door: doorWord(w, q), choice: choice(`scout.buy:${q.id}`, 'Buy somebody inside', 'They leave a door open for about five months. A takeover in that time is easier.', { price: era(w, 110 * q.tier), odds: pct(odds(w, 'cunning', 0.3)), hours: H(), block: q.weak && q.weak.by === pl.outfitId && q.weak.until > w.day ? 'Somebody there is yours already.' : !rested(w, `buy:${q.id}`) ? 'They are being careful.' : undefined }) })),
    money: { old: old ? ref(w, old) : undefined, give: k.env.give, gives: (Object.keys(GIVE) as Give[]).map((g) => ({ k: g, label: GIVE[g].label, hint: GIVE[g].hint })), was: k.env.was, stash: Math.round(k.env.stash), sus: { n: Math.round(k.env.sus), word: word(k.env.sus, SUS) }, credit: { n: Math.round(k.env.credit), word: word(k.env.credit, CRED) }, expect: Math.round(k.env.expect) },
    angles: k.angles.map((a) => angleCard(w, a.id)).filter((x): x is Card => !!x),
    partners: k.partners.flatMap((x) => { const p = P(w, x.id); return p ? [card(w, p, { house: AS[x.as].label, side: `${p.outfitId !== null ? w.outfits[p.outfitId].name : 'nobody'}, and yours`, rows: [{ k: 'Good at', v: `${AS[x.as].skill} ${skill(p, AS[x.as].skill as 'nerve')}`, tip: AS[x.as].tip }, { k: 'Since', v: fmtMonth(x.since) }], trust: { n: Math.round(x.trust), word: word(x.trust, [[75, 'Would lie for you'], [45, 'A friend'], [22, 'Has started to wonder'], [0, 'Could sell you']]), tip: 'It wears away a little every month. See him, or help him, or he may start to think about what you are worth to somebody.' }, groups: [{ key: 'care', label: 'Look after', choices: [choice(`par.dine:${p.id}`, 'Have supper, somewhere quiet', 'He trusts you more. There is a small chance of being seen.', { hours: H(), block: rested(w, `par:${p.id}`) ? undefined : 'You saw each other last month.' }), choice(`par.lend:${p.id}`, 'Lend him what he hasn\'t asked for', 'He trusts you a good deal more.', { price: era(w, 130), block: rested(w, `par:${p.id}`) ? undefined : 'You saw each other last month.' })] }, { key: 'move', label: 'End it', choices: [choice(`par.drop:${p.id}`, 'Stop seeing him', 'He would mind, and nobody could catch you at it.', { hard: true })] }] })] : []; }),
    hungry: hungry(w).map(({ p, as, odds: q }) => card(w, p, { house: `Could be ${AS[as].label.toLowerCase()}`, side: w.outfits[p.outfitId!].name, rows: [{ k: 'Good at', v: `${AS[as].skill} ${skill(p, AS[as].skill as 'nerve')}`, tip: AS[as].tip }], groups: [{ key: 'ask', label: 'Meet him', choices: [choice(`par.ask:${p.id}`, 'Ask him to supper', 'If he says no, somebody may hear that you asked.', { hours: H(), odds: pct(q), block: rested(w, `sup:${p.id}`) ? undefined : 'You have asked him. Let him think.' })] }] })),
    moved: k.moved === monthNo(w),
    quiet: { worth: worthAll(w), pays: paysAll(w), made: Math.round((k.holds ?? []).reduce((n, h) => n + h.made, 0)), tape: { ...tapeOf(w), tip: TAPE }, holds: (k.holds ?? []).map((q) => holdCard(w, q.id)).filter((q): q is Card => !!q), offers: (k.offers ?? []).map((o) => offerCard(w, o.id)).filter((q): q is Card => !!q) },
    dream: { now: d && k.dream ? { label: d.label, line: d.line, saved: k.dream.saved, cost: era(w, d.cost), step: Math.min(era(w, d.cost) - k.dream.saved, Math.max(10, Math.round((era(w, d.cost) * 0.1) / 10) * 10)) } : undefined, can: dreamsFor(w).map((x) => ({ k: x.k, label: x.label, line: x.line, cost: era(w, x.cost) })), done: (k.dreams ?? []).map((x) => dreamDef(x)?.label ?? '').filter(Boolean) },
    story: k.story.slice().reverse().slice(0, 40).map((x) => ({ d: fmtMonth(x.d), t: x.t })),
    night: n && e ? { place: venueOf(w, n.venue)?.name ?? '', clock: clockOf(n), pot: n.pot, risk: Math.round(n.risk * 100), text: e[0], said: n.v ? n.log[n.log.length - 1] : undefined, a: n.v ? undefined : e[3]?.[0], b: n.v ? undefined : e[4]?.[0], last: n.hour >= 8 } : undefined,
    place: v ? placeExtra(w, v) : undefined,
  };
}

/** Everything pressed on the page: `what.which:id`. */
export function cornerAct(c: Ctx, key: string, arg?: string): string {
  const { w } = c, k = cornerOf(w), m = /^(\w+)(?:\.(\w+))?(?::(-?\d+))?$/.exec(key), id = Number(m?.[3] ?? -1), sub = m?.[2] ?? '';
  if (!m) return '';
  switch (m[1]) {
    case 'court': return courtAct(c, id, sub);
    case 'play': return busy(w) ?? playTable(c);
    case 'raid': { const r = raidOf(w, id); return r ? raidAct(c, r, sub, arg) : 'It was over before you got there.'; }
    case 'strike': { const r = raidOf(w, id), [ids, self, ask] = (arg ?? '||').split('|'); return r ? strike(c, r, sub as Force, ids.split(',').filter(Boolean).map(Number), self === '1', ask === '1') : 'It was over before you got there.'; }
    case 'order': if (sub === 'ask' || sub === 'pit' || sub === 'pay') k.order = sub; return '';
    case 'back': return takeBack(c, id, sub as 'now' | 'table');
    case 'scout': return buyStaff(c, id);
    case 'give': if (sub in GIVE) k.env.give = sub as Give; return '';
    case 'stash': return busy(w) ?? openStash(c);
    case 'angle': return angleAct(c, id, sub);
    case 'hold': return holdAct(c, id, sub);
    case 'par': return partnerAct(c, sub, id);
    case 'work': { const v = venueOf(w, id); return v ? workAct(c, id, sub) : ''; }
    case 'night': return nightAct(c, sub, id);
    case 'room': return setRoom(c, id, sub === 'none' ? undefined : sub);
    case 'reg': { const r = k.regs.find((x) => x.id === id); return r ? regAct(c, r, sub) : 'They haven\'t been in.'; }
    case 'own': return ownerAct(c, id, sub);
    case 'bleed': return bleedAct(c, id);
    case 'theft': return accuse(c, id, sub as 'home');
    case 'dream': return dreamAct(c, sub, arg);
    case 'table': return moveTable(c, id);
    case 'win': return winRound(c, id, sub);
    case 'manner': { const now = w.player.manner ?? { k: 'warm' as Manner, on: false }; if (sub === 'on') now.on = !now.on; else if (sub in MANNERS) now.k = sub as Manner; w.player.manner = now; return ''; }
    default: return '';
  }
}
/** Somebody who said no is asked again, by way of being kind. */
function winRound(c: Ctx, id: number, how: string): string {
  const { w } = c, k = cornerOf(w), p = P(w, id), no = busy(w);
  if (no) return no;
  if (!isAlive(p) || !rested(w, `win:${id}`)) return 'Give it a while.';
  const n = era(w, 70);
  if (how === 'gift') { if (purse(w) < n) return `It would take ${$(n)}.`; spend(w, n, `for the family of ${nm(p)}`); } else { const h = H(); if ((w.player.ap ?? 0) < h) return noHours(h); spendHours(w, h); }
  rest(w, `win:${id}`, 120);
  if (c.rng.chance(how === 'gift' ? 0.85 : odds(w, 'presence', 0.15))) { k.won[id] = w.day + 1100; remember(w, id, me(w).id, { kind: 'debt', act: 'table_helped', w: 9 }); deed(w, { love: 2 }); return say(w, how === 'gift' ? `There'd been a letter from the bank on the shelf at ${nm(p)}'s, behind the clock. There isn't now. ${He(p)} hasn't said yes to anything. ${He(p)} said good morning, and that's new.` : `You carried ${his(p)} shopping. By the second flight of stairs ${he(p)} was telling you what ${he(p)}'d do with a place like yours, if anybody asked. ${He(p)} might say yes, if you asked now.`, p); }
  return say(w, `${nm(p)} thanked you very much. ${He(p)} thanked you all the way to the door, and then ${he(p)} shut it.`, p);
}
/** What the number beside the page's name is made of, besides what the staff of the places want. */
export function cornerCalls(w: World): { who: string; text: string; soon: boolean }[] {
  const k = w.player.corner, q = waitingCount(w); if (!k || busy(w)) return [];
  return [...(q.n ? k.waiting.map((x) => ({ who: nm(P(w, x.who)!), text: `waiting to see you, until ${fmtMonth(x.until)}`, soon: x.until - w.day <= 32 })) : []), ...k.raids.filter((r) => r.known && r.told !== 9).map((r) => ({ who: venueOf(w, r.venue)?.name ?? '', text: r.known >= 3 ? 'they are coming for it soon' : 'somebody has been looking at it', soon: r.known >= 3 }))];
}
export { strikeOdds, addHeat, ANGLES, rivalsOf, pitOf, first, His, spendQuiet };
