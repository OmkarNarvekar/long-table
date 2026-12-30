// What an office does to you when somebody else holds it, or when the man in it has had enough. The union shuts your places, the
// ward boss finds a drain, the pastor preaches, the paper prints. There is always a warning and a way out, one at a time, and then
// a breath. A friend in another office is the best way out there is.
import type { Outfit, Person, Seat, Venue } from '../types';
import { crackdownOn } from '../crackdown';
import { has, skill, type Ctx } from '../world';
import { nm, he, his, He } from '../text';
import { anew } from '../again';
import { moveSentiment } from '../street';
import { addOutfitHeat, addOutrage } from '../law';
import { under } from '../data/rackets';
import { liveOutfits } from '../family';
import { ownerOf, payFor } from '../seats';
import { cap, cost, lim, mine, money, oddsOf, short, SHUT, shutShare, spend, struck, type Mine } from '../force/kit';
import { atOdds, BREATH, called, fill, holderOf, log, offices, pays, rivalOwner, seeOff, sour, stands, stateOf, warm } from './kit';

type W = Ctx['w'];
export type BlowKind = 'strike' | 'inspect' | 'sermon' | 'series' | 'hearing';
const KIND: Partial<Record<Seat['kind'], BlowKind>> = { union: 'strike', ward: 'inspect', priest: 'sermon', bishop: 'sermon', editor: 'series', columnist: 'series', council: 'hearing', da: 'hearing', mayor: 'hearing' };
const open = (w: W, v: Venue) => !!v.racket && !((v.closedUntil ?? 0) > w.day);

/** What of an outfit's he could shut. */
export function reachOf(w: W, s: Seat, oid: number): Venue[] {
  const line = s.kind === 'union' ? under(s.key ?? '') : undefined;
  return w.venues.filter((v) => v.owner === oid && open(w, v) && (line ? line.includes(v.racket!) : !s.hoods.length || s.hoods.includes(v.hood))).sort((a, b) => b.tier - a.tier || a.id - b.id);
}
/** Could he hurt this outfit today, and how? */
export function blowOf(w: W, s: Seat, o: Outfit): { k: BlowKind; at: Venue[] } | undefined {
  const k = KIND[s.kind];
  if (!k) return undefined;
  if (k === 'strike' || k === 'inspect') { const at = reachOf(w, s, o.id).slice(0, k === 'strike' ? 3 : 2); return at.length ? { k, at } : undefined; }
  if (k === 'sermon' && s.hoods.length && !o.turf.some((h) => s.hoods.includes(h))) return undefined;
  return { k, at: [] };
}

/** One of these, known by its place in the list, because the names in it change. A line that isn't so today is left out. */
export const told = (c: Ctx, key: string, ...all: (string | false)[]) => all[Number(anew(c, `of:${key}`, all.flatMap((t, i) => (t ? [`${i}`] : []))))] as string;
/** What an office has done to the player, or was stopped from doing, in the last two years: a blow of this kind that landed, or a week that he was paid to be ill. */
const mark = (seat: number | string, k: string) => `of:${seat}:${k}`;
export const seen = (w: W, seat: number | string, k: BlowKind | 'ill') => w.day - (w.player.marks?.[mark(seat, k)] ?? -9999) < 730;
export const landed = (w: W, seat: number | string, k: BlowKind) => seen(w, seat, k);

/** It lands. The words are only for the player: what happens to somebody else is told in the log. */
export function land(c: Ctx, s: Seat, o: Outfit, k: BlowKind, at: Venue[]): string {
  const { w, rng } = c, mineToo = mine(w)?.o.id === o.id, say = (...all: string[]) => (mineToo ? told(c, `land:${k}`, ...all) : all[0]);
  const h = holderOf(w, s), who = h ? called(s, h) : 'He', list = at.map((v) => v.name), names = list.length < 2 ? list[0] ?? '' : `${list.slice(0, -1).join(', ')} and ${list[list.length - 1]}`;
  if (k === 'strike' || k === 'inspect') {
    for (const v of at) v.closedUntil = Math.max(v.closedUntil ?? 0, w.day + (k === 'strike' ? rng.int(25, 45) : rng.int(18, 35)));
    const shut = at.length === 1 ? 'It is shut' : 'They are shut';
    return k === 'strike' ? say(
      `The men walked out at ${names} on Monday. Nothing goes in or comes out, and somebody has painted a rat on the door.`,
      `There are nineteen men going round in a circle outside ${names}, and a dog. They know one song. ${shut} until ${who} gets tired of hearing it.`,
      `They came out at ${names} on Monday, and were very polite about it, and one of them held the door for the rest. ${shut}. By Wednesday there was nothing left in the icebox that you'd want to look at.`,
      `At nine o'clock the men at ${names} put down whatever they were holding and went to stand on the other side of the street. They've got a fire going in a barrel, and somebody has brought chairs.`,
    ) : say(
      `Four men with clipboards looked at ${names} for a morning and found a drain. ${shut} until somebody answers a letter.`,
      `They were at ${names} by nine, and by ten there was a red notice on the door. One of them told you that he had always liked the place. ${shut} for as long as the notice is up.`,
      `They measured everything at ${names}, and then they measured it again, and wrote down what was different. There are eleven things on the list. ${shut} until it has been read by somebody at the Department who is away.`,
      `It was the stairs at ${names} in the end. There was nothing the matter with them that a man could see, and one of the inspectors went up and down them all morning, shaking his head. ${shut} until there's a certificate.`,
    );
  }
  if (k === 'sermon') {
    const hs = (s.hoods.length ? s.hoods : o.turf).filter((x) => w.hoodState[x]);
    for (const x of hs) { moveSentiment(w, x, o.id, s.kind === 'bishop' ? -8 : -13, 0); w.hoodState[x].heat = Math.min(150, w.hoodState[x].heat + 10); }
    return say(
      `${who} preached on thirty pieces of silver, and gave the address. Women have started crossing the street, and one of them crossed it twice, to be sure that you had seen.`,
      `It lasted fifty minutes, and you were in it from the start. ${who} didn't use your name. ${h ? He(h) : 'He'} only looked at the place where you'd be sitting if you came. The grocer has started putting your change down on the counter.`,
      `They could hear ${who} from the street. People went home early to their dinners and didn't say why. On Monday a woman three doors down sent back a dish that she'd had of yours since the spring, and she'd washed it twice.`,
      `There was a second collection afterwards for the victims of cards and drink, and ${who} read out the streets that they live on. It took some time. They were all yours.`,
    );
  }
  if (k === 'series') { addOutfitHeat(o, s.kind === 'editor' ? 9 : 5); addOutrage(w, 5, o.id); return say(
      `It ran for five days, with a map. On the fifth day there was a photograph of your front door, and the number was quite clear. People have been writing in to say that they always knew.`,
      `On Monday it was your childhood. By Thursday they'd got as far as last week, and had most of it right. There's a man in a parked car who has been writing down the number of every other car in your street.`,
      `You were on the front for five days, next to the weather, and the weather was better. Somebody has pinned up Wednesday at the precinct. Somebody else there has given you a moustache.`,
      `They ran all of it, and on the sixth day they ran a letter from a reader who thought that they'd been too kind. The police have had to say that they're looking into you. Now they'll have to look into you.`,
    ); }
  addOutfitHeat(o, 7);
  const n = Math.min(Math.max(0, o.clean), cost(w, 500)); o.clean -= n;
  return say(
    `There was a hearing, with a jug of water and a full gallery. Your bookkeeper was asked what he did for a living and took forty minutes to say that he didn't remember. The lawyers cost ${money(n)}.`,
    `It went on for three days. ${who} asked your bookkeeper the same thing eleven ways, and on the second afternoon he was sick into the jug, and it was taken down as an answer. The lawyers cost ${money(n)}.`,
    `Your bookkeeper said that he'd have to look it up. He said it a hundred and four times, and by the end there was somebody in the gallery counting out loud. The lawyers cost ${money(n)}, and they'd like it known that he did well.`,
    `They wheeled your books in on a trolley, and ${who} asked what “sundries” were. They never got past sundries. It'll be in the paper as sundries for a month. The lawyers cost ${money(n)}.`,
  );
}

export interface Threat { s: Seat; h: Person; by?: Outfit; k: BlowKind; at: Venue[] }
/** Somebody turns an office on the player, if the last time is long enough ago. */
export function threatNow(c: Ctx): Threat | undefined {
  const { w, rng } = c, m = mine(w);
  if (!m || w.day < (stateOf(w).blow ?? -999) + BREATH || crackdownOn(w, m.o.id) || w.day < (w.force?.breath ?? -999) + 45) return undefined;
  const out: { t: Threat; p: number }[] = [], full = shutShare(w, m.o) >= SHUT;
  for (const s of offices(w)) {
    const h = holderOf(w, s);
    if (!h || pays(w, m, s) || h.houseId === w.player.houseId) continue;
    const b = blowOf(w, s, m.o);
    if (!b || (full && b.at.length)) continue;
    const r = rivalOwner(w, m, s), sr = r ? sour(w, m, r) : 0, own = s.crusade?.against === m.o.id || seeOff(w, s).trust <= -22;
    if (r && sr >= 18) out.push({ t: { s, h, by: r, ...b }, p: Math.min(0.2, 0.05 + sr / 500) });
    else if (own) out.push({ t: { s, h, ...b }, p: 0.12 });
  }
  // the one that he hasn't had from them lately first
  const last = (t: Threat) => w.player.marks?.[mark(t.s.id, t.k)] ?? -9999;
  for (const x of rng.shuffle(out).sort((a, b) => last(a.t) - last(b.t))) if (rng.chance(x.p)) return x.t;
  return undefined;
}

export interface WayOut { key: string; label: string; hint: string; block?: string }
/** The friend in another office who could stop it. */
export function friendFor(w: W, m: Mine, s: Seat): { s: Seat; h: Person } | undefined {
  const over: Partial<Record<Seat['kind'], Seat['kind'][]>> = { priest: ['bishop'], ward: ['mayor', 'council', 'priest'], union: ['union', 'ward', 'mayor', 'priest'], editor: ['editor', 'mayor', 'bishop'], columnist: ['editor'], council: ['mayor', 'editor'], da: ['judge', 'mayor', 'governor'], bishop: ['mayor'], mayor: ['governor', 'bishop', 'editor'] };
  return offices(w).filter((x) => x.id !== s.id && over[s.kind]?.includes(x.kind)).map((x) => ({ s: x, h: holderOf(w, x)! })).filter((x) => x.h && pays(w, m, x.s) && stands(w, m, x.s, x.h) >= 30).sort((a, b) => stands(w, m, b.s, b.h) - stands(w, m, a.s, a.h))[0];
}
const offP = (w: W, s: Seat) => Math.max(cost(w, 120), Math.round(payFor(w, s) * 1.6 / 10) * 10);
const leanP = (m: Mine, h: Person) => lim(0.36 + skill(m.p, 'nerve') * 0.024 + (m.p.seat ? (m.p.seat.word - 40) / 300 : 0) - (has(h, 'honest') ? 0.25 : 0), 0.15, 0.85);

export function waysOut(w: W, s: Seat, by: Outfit | undefined): WayOut[] {
  const m = mine(w), h = holderOf(w, s);
  if (!m || !h) return [{ key: 'let', label: 'Good', hint: '' }];
  const out: WayOut[] = [], f = friendFor(w, m, s), n = offP(w, s), honest = has(h, 'honest');
  if (f) out.push({ key: 'friend', label: `Ask ${called(f.s, f.h)} to stop it`, hint: `It costs you some of ${his(f.h)} goodwill, and nothing else.` });
  if (!honest) out.push({ key: 'pay', label: `Pay ${h.sex === 'f' ? 'her' : 'him'} to be ill that week (${money(n)})`, hint: 'It doesn\'t happen, this time.', block: short(w, n) });
  out.push({ key: 'lean', label: `(Nerve) Go and see ${h.sex === 'f' ? 'her' : 'him'}`, hint: `${cap(oddsOf(leanP(m, h)))}. If it goes wrong it is worse, and ${he(h)} has a story to tell.` });
  if (by && m.top) out.push({ key: 'back', label: `Do the same to ${by.name}`, hint: `It still lands on you. Theirs lands as well, from whoever you hold.`, block: answer(w, m, by) ? undefined : 'You hold nobody who could reach them.' });
  out.push({ key: 'let', label: '“Let it come”', hint: 'You take it, and then they leave you alone for a season.' });
  return out;
}
/** An office of the player's that can reach an outfit. */
function answer(w: W, m: Mine, o: Outfit): Threat | undefined {
  for (const s of offices(w)) { const h = holderOf(w, s); if (!h || !pays(w, m, s)) continue; const b = blowOf(w, s, o); if (b) return { s, h, ...b }; }
  return undefined;
}

export function takeWay(c: Ctx, s: Seat, by: Outfit | undefined, k: BlowKind, ids: number[], key: string): string {
  const { w, rng } = c, m = mine(w), h = holderOf(w, s);
  if (!m || !h) return 'It came to nothing. There is a different man in the office.';
  const at = ids.map((i) => w.venues.find((v) => v.id === i)).filter((v): v is Venue => !!v && v.owner === m.o.id && open(w, v));
  const hit = (more = 0) => { if ((k === 'strike' || k === 'inspect') && !at.length) return 'They came for places that weren\'t open, and went away again.'; if (at.length) struck(w); const t = land(c, s, m.o, k, at); (w.player.marks ??= {})[mark(s.id, k)] = w.day; if (more) for (const v of at) v.closedUntil = v.closedUntil! + more; log(w, `${called(s, h)} came at you${by ? `, for ${by.name}` : ''}.`, s.id); return t; };
  if (key === 'friend') { const f = friendFor(w, m, s); if (!f) return hit(); warm(w, f.s, -10); log(w, `${called(f.s, f.h)} stopped ${called(s, h)} for you.`, f.s.id); return told(c, 'friend',
    `${called(f.s, f.h)} had a word. It was four words, and ${he(f.h)} told you what they were. Nothing is going to happen${by ? `, and ${by.name} have paid for it` : ''}.`,
    `${called(f.s, f.h)} took ${called(s, h)} to lunch, and let ${h.sex === 'f' ? 'her' : 'him'} order, and then talked about you. It has been called off.${by ? ` ${cap(by.name)} haven't had their money back.` : ''}`,
    `${called(f.s, f.h)} made one telephone call with you in the room. ${He(f.h)} said your name, and then ${he(f.h)} said “I know,” and then ${he(f.h)} listened for a time. It's off.${by ? ` ${cap(by.name)} will hear about it from somebody.` : ''}`,
  ); }
  if (key === 'pay') { const n = offP(w, s); if (short(w, n)) return hit(); spend(w, n, `${nm(h)}, to be ill for a week`); warm(w, s, 5); (w.player.marks ??= {})[mark(s.id, 'ill')] = w.day; return told(c, 'pay',
    `${called(s, h)} has a chill, and has gone to bed with ${money(n)} and a hot brick.${by ? ` ${cap(by.name)} have sent grapes.` : ''}`,
    `It's ${his(h)} back, says ${called(s, h)}. ${He(h)} can't sit and ${he(h)} can't stand, and nothing can be done about anything until ${he(h)} can. ${money(n)} turns out to be very good for a back.${by ? ` ${cap(by.name)} have offered to send a man round to look at it.` : ''}`,
    `${called(s, h)} took the ${money(n)} and went to the country for a week, to stay with a cousin. The cousin was surprised.${by ? ` ${cap(by.name)} have been asking which cousin.` : ''}`,
    `“I can feel it coming on,” said ${called(s, h)}, and put the ${money(n)} away. By Monday ${he(h)} had lost ${his(h)} voice altogether.${by ? ` ${cap(by.name)} had paid for the voice.` : ''}`,
  ); }
  if (key === 'lean') {
    if (rng.chance(leanP(m, h))) { warm(w, s, -4); return fill(h, told(c, 'lean',
      `You found {him} at breakfast. You asked after the family, by name, and helped yourself to toast. {He} thinks now that it was all a misunderstanding.`,
      `You waited for {him} at the bottom of {his} stairs and walked up with {him}, and didn't say a thing until the third floor. {He} had thought of all of it by then. It's been called off.`,
      `You admired the photograph on {his} desk, and asked which school it was. {He} turned it face down. There has been some mistake about the date, {he} says, and it won't be this year.`,
      `{He} talked for ten minutes about the public, and you let {him}. Then you asked {him} to come to the window. There were two men leaning on {his} car, and they waved. {He} says that it can wait.`,
    )); }
    warm(w, s, -10); addOutfitHeat(m.o, 3);
    return `${fill(h, told(c, 'unmoved',
      `{He} didn't frighten. {He} asked you to repeat it for the stenographer.`,
      `{He} laughed, and called somebody in from the next room, and asked you to say it again just as you'd said it.`,
      `{He} heard you to the end, and wrote it all down, and had you look it over for the spelling.`,
    ))} ${hit(12)}`;
  }
  if (key === 'back' && by) { const t = answer(w, m, by); const mineOut = hit(); if (t) { land(c, t.s, by, t.k, t.at); warm(w, t.s, -6); (by.grudges ??= {})[m.o.id] = (by.grudges[m.o.id] ?? 0) + 8; return `${mineOut} ${told(c, 'back',
    `And ${called(t.s, t.h)} did the same for them, the next morning. ${cap(by.name)} thought that you wouldn't.`,
    `${cap(by.name)} had theirs on the Thursday, from ${called(t.s, t.h)}. They'd been having a party.`,
  )}`; } return mineOut; }
  return hit();
}

/** The other families do it to each other, where the player can read about it. */
export function othersMonthly(c: Ctx) {
  const { w, rng } = c, you = mine(w)?.o.id ?? w.people[w.player.charId]?.outfitId;
  if (!rng.chance(0.3)) return;
  for (const s of rng.shuffle(offices(w))) {
    const own = ownerOf(w, s), o = own !== undefined ? w.outfits[own] : undefined, h = holderOf(w, s);
    if (!o || !h || o.id === you) continue;
    const foe = liveOutfits(w).find((r) => r.id !== o.id && r.id !== you && (atOdds(w, o.id, r.id) || (o.grudges?.[r.id] ?? 0) >= 30)), b = foe && blowOf(w, s, foe);
    if (!foe || !b || b.k === 'hearing' || shutShare(w, foe) >= SHUT) continue;
    if (b.k === 'series') { addOutfitHeat(foe, 6); log(w, `The paper has been at ${foe.name} all week. ${cap(o.name)} have ${called(s, h)}.`, s.id); }
    else if (b.k === 'sermon') { land(c, s, foe, b.k, b.at); log(w, `${called(s, h)} preached against ${foe.name}. ${cap(o.name)} paid for the flowers that week.`, s.id); }
    else { land(c, s, foe, b.k, b.at); log(w, `${b.k === 'strike' ? 'There is a strike on' : 'The inspectors are in'} at ${b.at[0].name}, which is ${foe.name}'s. ${cap(o.name)} have ${called(s, h)}.`, s.id); }
    return;
  }
}
