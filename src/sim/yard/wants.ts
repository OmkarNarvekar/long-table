// What the men inside want from the man outside. A prisoner has a great deal of time and one or two things on his mind: a lawyer
// who knows his name, the rent at home, a pair of boots, somebody to stand next to in the yard. Each want here is made from what
// is really so (his trial, his wife, the car that has marked him), and seeing to it changes that thing. The memory of it is what
// matters most: a man who is looked after does his time, and a man who isn't starts to listen to the District Attorney.
import type { Defendant, Investigation, Person, PrisonState, Seat, World, YardMan, YardState } from '../types';
import { anew } from '../again';
import { fmtMonth, YEAR, yearOf } from '../calendar';
import { addHeat, bestLawyer, casesAgainst, defendantOf } from '../law';
import { age, has, isAlive, isJailed, P, remember, skill, type Ctx } from '../world';
import { He, he, him, nm, numberWord } from '../text';
import { tidy } from '../prose';
import { members } from '../outfits';
import { inmates, prisonShort, releaseFromPrison } from '../prison';
import { settleFavour } from '../favours';
import { buyable, staffAt } from '../prison/state';
import { cap, cost, lim, mine, oddsOf, short, spend, youOwe, type Mine } from '../force/kit';
import { called, fill, holderOf, offices, pays } from '../office/kit';

type W = World;

// ---------------------------------------------------------------- whose man he is

/** What a man inside is to the player, if he is anybody the player would be expected to look after. */
export function tieTo(w: W, m: Mine, p: Person): string | undefined {
  if (p.id === m.p.id || !isAlive(p)) return undefined;
  if ((w.carries ?? []).some((k) => k.who === p.id && k.by === m.p.id)) return 'doing your years';
  if (youOwe(w, p)) return fill(p, 'you owe {him}');
  if (p.houseId === m.p.houseId) return 'family';
  if (m.p.friends?.includes(p.id)) return 'friend';
  if (p.cutout?.by === m.p.id && !p.cutout.done) return 'yours';
  if (p.outfitId !== m.o.id) return undefined;
  if (m.top || p.capo === m.p.id || p.sponsor === m.p.id || p.pledge?.to === m.p.id || (w.player.guys ?? []).includes(p.id)) return 'yours';
  return m.p.capo !== undefined && p.capo === m.p.capo ? 'your crew' : undefined;
}
/** Everybody locked up whom the player knows of as his own: his outfit, his house, and the ones who work for him off the books. */
export function insideOf(w: W, p: Person | undefined): Person[] {
  if (!p) return [];
  const o = p.outfitId !== null ? w.outfits[p.outfitId] : undefined, out = new Map<number, Person>();
  for (const x of inmates(w)) if ((o && x.outfitId === o.id) || x.houseId === p.houseId || (x.cutout?.by === p.id && !x.cutout.done) || p.friends?.includes(x.id)) out.set(x.id, x);
  if (o) for (const x of members(w, o)) if (isJailed(w, x)) out.set(x.id, x);
  out.delete(p.id);
  return [...out.values()].filter(isAlive);
}
export const hisMen = (w: W, m: Mine): Person[] => insideOf(w, m.p).filter((x) => tieTo(w, m, x));

export const yardOf = (w: W): YardState => (w.yard ??= { d: {}, log: [] });
const stint = (w: W, p: Person): number => p.inside?.since ?? (p.prisonUntil ?? w.day);
export const seeMan = (w: W, p: Person): YardMan | undefined => { const x = w.yard?.d[p.id]; return x && x.stint === stint(w, p) ? x : undefined; };
/** The page kept on one man, opened afresh when he goes in again, or when a trial turns into a sentence. */
function manOf(w: W, p: Person): YardMan {
  const st = yardOf(w), x = st.d[p.id];
  return x && x.stint === stint(w, p) ? x : (st.d[p.id] = { stint: stint(w, p), need: 30 + (p.id * 7) % 25, gone: x?.gone });
}
export function log(w: W, text: string) { const l = yardOf(w).log; l.push({ day: w.day, text: tidy(text) }); if (l.length > 30) l.splice(0, l.length - 30); }

// ---------------------------------------------------------------- what is so

/** `v` is which of the ways he has put it, of what he wants now. */
interface X { w: W; m: Mine; p: Person; ps?: PrisonState; inv?: Investigation; d?: Defendant; v?: number }
function about(w: W, m: Mine, p: Person): X {
  const inv = (w.cases ?? []).find((v) => v.phase !== 'closed' && v.defendants?.some((d) => d.id === p.id && !d.verdict));
  const x: X = { w, m, p, ps: p.inside && w.prisons?.find((q) => q.key === p.inside!.prison), inv, d: inv && defendantOf(inv, p.id) }, q = seeMan(w, p)?.want, def = q && DEF[q.k];
  if (q && def) { const open = def.say.flatMap((t, i) => (isSo(t, x) ? [i] : [])); x.v = q.v !== undefined && open.includes(q.v) ? q.v : open[(p.id + q.since) % open.length]; }
  return x;
}
const left = (x: X) => (x.p.inside?.until ?? x.p.prisonUntil ?? x.w.day) - x.w.day;
const served = (x: X) => x.w.day - (x.p.inside?.since ?? x.w.day);
const doing = (x: X) => !!x.p.inside && !x.p.inside.pretrial;
const markOf = (x: X) => x.ps?.marks?.find((k) => k.id === x.p.id && !k.prot && k.due > x.w.day);
/** Who sits at his table at home. */
function home(w: W, p: Person): { who: Person; word: string } | undefined {
  const wife = P(w, p.spouse);
  if (isAlive(wife)) return { who: wife, word: wife.sex === 'f' ? 'wife' : 'husband' };
  const kid = p.children.map((k) => P(w, k)).find((k): k is Person => isAlive(k) && age(w, k) < 17);
  if (kid) return { who: kid, word: kid.sex === 'f' ? 'daughter' : 'boy' };
  const old = P(w, p.mother) ?? P(w, p.father);
  return isAlive(old) ? { who: old, word: old.sex === 'f' ? 'mother' : 'father' } : undefined;
}
/** One of the player's men who is in there with him and is somebody. */
const beside = (x: X): Person | undefined => (x.ps ? insideOf(x.w, x.m.p).filter((q) => q.id !== x.p.id && q.outfitId === x.m.o.id && q.inside?.prison === x.ps!.key && !q.inside.pretrial && q.inside.juice >= 30).sort((a, b) => b.inside!.juice - a.inside!.juice)[0] : undefined);
/** A man in an office who takes the player's envelope and could do it with a word. */
const ours = (x: X, kinds: string[], key = true): Seat | undefined => offices(x.w).find((s) => kinds.includes(s.kind) && (!key || s.key === x.ps?.key) && pays(x.w, x.m, s) && holderOf(x.w, s));
/** The guard who walks where he is and has his hand out. */
const guard = (x: X) => (x.ps ? [...staffAt(x.ps, 'yard'), ...staffAt(x.ps, 'block'), ...(x.ps.staff ?? [])].find(buyable) : undefined);
/** Somebody downtown is still building a case in which his word would be worth having. */
const courted = (x: X): Investigation | undefined => (x.p.outfitId === null ? undefined : casesAgainst(x.w, x.p.outfitId).find((v) => v.knownBy.includes(x.p.outfitId!) && v.phase !== 'closed'));
const juice = (p: Person, n: number) => { if (p.inside) p.inside.juice = lim(p.inside.juice + n, 0, 90); };

// ---------------------------------------------------------------- the wants

/** Something that can be said about it, and when it's so if it isn't always. A list of them is ways of saying the one thing, and the player gets one that he hasn't read lately. */
type Said = string | ((x: X) => string);
type Tell = Said | readonly [so: (x: X) => boolean, said: Said];
const isSo = (t: Tell, x: X) => typeof t === 'string' || typeof t === 'function' || t[0](x);
const put = (t: Tell | undefined, x: X): string => { const s = typeof t === 'string' || typeof t === 'function' || !t ? t : t[1]; return typeof s === 'function' ? s(x) : s ?? ''; };
/** Which of them it is this time, as its place in the list, so that it can be worked out again. */
const which = (c: Ctx, key: string, l: readonly Tell[], x: X): number => Number(anew(c, `yd:${key}`, l.flatMap((t, i) => (isSo(t, x) ? [String(i)] : []))));

interface Way { key: string; label: (x: X) => string; hint: string; n?: number; hours?: number; show?: (x: X) => boolean; odds?: (x: X) => number; block?: (x: X) => string | undefined; run?: (c: Ctx, x: X) => void; done: Tell[]; fail?: Tell[]; bad?: (x: X) => void; w: number; act?: string }
/** `title` goes with `say`, one for one. */
interface WantDef { key: string; title: string[]; short: string; say: Tell[]; when: (x: X) => boolean; now?: (x: X) => boolean; weight?: number; again: number; due?: (x: X) => number; ways: Way[] }

const HOME = 'looked_after_family', KEPT = 'looked_after_inside', THERE = 'was_there';
const go = (label: string, hint: string, done: Tell[], w = 12, run?: Way['run']): Way => ({ key: 'go', label: () => label, hint: `${hint} They write down who visits.`, hours: 2, act: THERE, w, done, run: (c, x) => { addHeat(x.m.p, 2); run?.(c, x); } });
const appealP = (x: X) => lim(0.42 + (ours(x, ['judge'], false) ? 0.22 : 0) + (has(x.p, 'veteran') ? 0.06 : 0), 0.1, 0.85);
const boardP = (x: X) => lim(0.34 + (ours(x, ['parole'], false) ? 0.4 : 0) - (has(x.p, 'hotblooded') ? 0.08 : 0), 0.1, 0.9);
const bailP = (x: X) => lim(0.4 + (ours(x, ['judge'], false) ? 0.3 : 0) - (x.d?.charge === 'murder' ? 0.15 : 0), 0.1, 0.85);
const dealP = (x: X) => lim(0.5 + skill(x.m.p, 'presence') * 0.02 + (has(x.p, 'standup') || has(x.p, 'oldschool') ? 0.15 : 0) - (has(x.p, 'coward') ? 0.15 : 0), 0.2, 0.95);
const early = (p: Person, days: number, w: W) => { const i = p.inside!; i.until = Math.max(w.day + 20, i.until - days); p.prisonUntil = i.until; if (i.parole !== undefined) i.parole = Math.min(i.parole, i.until); };

const before = (y: number) => (x: X) => yearOf(x.w.day) < y;
/** What goes there: the city jail is on an island. */
const ride = (x: X) => (x.ps?.key === 'halloran' ? 'boat' : yearOf(x.w.day) < 1955 ? 'train' : 'bus');
/** "Rocco Bianco's wife", and whether she's old enough to have a landlord. */
const theirs = (x: X) => `{name}'s ${home(x.w, x.p)!.word}`;
const grown = (x: X) => { const h = home(x.w, x.p); return !!h && age(x.w, h.who) >= 17; };
const wed = (x: X) => isAlive(P(x.w, x.p.spouse));
const at = (k: string) => (x: X) => x.p.inside?.post === k;
const ELSEWHERE = ['shop', 'chapel', 'library', 'infirmary', 'commissary'];
const seen = (x: X) => seeMan(x.w, x.p)?.seen;
const PAGE = ['page nine', 'the drawing', 'the big green book'];

/** An hour across a table. It's said again whenever the player goes, whether he was asked to or not. */
const VISITS: Tell[] = [
  (x) => `You went over on the morning ${ride(x)}. {first} had borrowed a clean shirt for it, from a {man} who strangled somebody. You told {him} who had married and who had got fat. {He} wanted to know what the street smelled like. You did your best.`,
  'You took a pack of cards. {first} won eleven dollars from you that {he} can\'t spend, and {he} wants it written down.',
  'There was a guard at each end, and somebody\'s wife crying at the next table. {first} talked about {his} tomatoes. {He} hasn\'t got any tomatoes. You asked how they were.',
  '{first} asked after everybody by name, and you told {him}. Then {he} asked who had {his} chair now. You said that nobody did.',
  'You\'d forgotten how loud it is. {first} shouts everything now, the weather included, and half of the room knows what you had for dinner.',
  'You talked about baseball for fifty minutes. {first} had something else that {he} wanted to say, and {he} said it when the guard had already got {him} as far as the door.',
  'You brought {him} an orange. {He} held it for the whole hour, and gave it back at the end, because of the rules. {He} asked if you\'d eat it outside the gate, where {he} could see.',
  'They\'d put {first} at the wrong table, across from somebody else\'s mother. {He} had been talking to her for ten minutes when you got there, and {he} says that she\'s very worried about you.',
];
/** What comes in the post. */
const PARCELS: Tell[] = [
  (x) => `The parcel got to {first} with the salami still in it, which the guards say is a record.${x.v === 0 ? ' {He} has two boots now, a left and a right, and has been seen walking about for no reason.' : ''}`,
  'The guards opened it, and tasted it, and sent it on. {first} got half a salami, both boots, and a note from somebody to say thank you.',
  '{first} has been the most popular {man} on the tier since Thursday. {He} thinks that it\'ll last until the weekend.',
  'It all got there. {first} has traded the tobacco for a mirror, the mirror for a better blanket, and a piece of the blanket for some tobacco.',
  '{first} cut the salami with a length of string, for nine people, and it came out even. {He} has been asked to come back and do the soap.',
];
/** Half a year of the rent. */
const RENTS: Tell[] = [
  (x) => `The landlord came back, and was given tea, and was paid for half a year.${before(1955)(x) ? ' He carried the coal up himself.' : ''} ${theirs(x)} has written to {him} about it. The letter was read out on the tier.`,
  [grown, (x) => `It was paid on the Monday, by a boy who said that he'd found it in the street. ${theirs(x)} didn't believe a word of it, and gave him soup.`],
  (x) => `Half a year, in cash, in an envelope with no name on it. Somebody has started to sweep the step outside ${theirs(x)}'s door, and nobody asked them to.`,
  [grown, (x) => `You paid it, and the landlord wrote “with compliments” on the receipt, and whose. ${theirs(x)} has it in a frame, and the frame's facing the stairs.`],
];

export const WANTS: WantDef[] = [
  { key: 'marked', title: ['Somebody means to make an example', 'The spoon', 'A different bunk', 'A pawn'], short: 'Somebody beside him in the yard', again: 60, when: (x) => !!markOf(x), now: () => true, due: (x) => markOf(x)!.due,
    say: [
      '{first} sent a message out with the bread man. It was four words long and one of them was a name. There\'s a table in there that needs to show people something, and they\'ve picked {him} to show it on.',
      'Two men have been looking at {first} at dinner, and one of them borrowed {his} spoon and didn\'t give it back. {He} has been inside long enough to know what comes after the spoon.',
      'They moved {first}\'s bunk on Monday, and nobody will say who asked for it. It\'s the one by the door now. The {man} in the next one has been told to sleep heavily.',
      'Somebody left a chess piece on {first}\'s pillow. It was a pawn. {He} doesn\'t play, but {he} knows what happened to the last {man} who was given one.',
    ],
    ways: [
      { key: 'beside', label: (x) => `Have ${nm(beside(x)!)} stand beside him`, hint: 'Already in there, and people make room.', show: (x) => !!beside(x), w: 16, act: KEPT, run: (_c, x) => { markOf(x)!.prot = true; juice(x.p, 8); }, done: [
        (x) => `${nm(beside(x)!)} sat down next to {first} at breakfast and ate {his} egg. That was all ${he(beside(x)!)} did.${x.v === 1 ? ' The spoon came back at dinner, washed.' : ' It\'s been very quiet at breakfast since.'}`,
        (x) => `${nm(beside(x)!)} asked the whole of the mess hall if anybody had any business with {first}. A man at the back said that he'd been thinking of somebody else.`,
        (x) => `${nm(beside(x)!)} has moved into the next bunk, and snores. Nobody has been near either of them, on both accounts.`] },
      { key: 'word', label: (x) => { const s = ours(x, ['warden', 'guards'])!; return `Have a word with ${called(s, holderOf(x.w, s)!)}`; }, hint: 'It is what the envelope is for.', show: (x) => !!ours(x, ['warden', 'guards']), w: 14, act: KEPT, run: (_c, x) => { markOf(x)!.prot = true; juice(x.p, 4); }, done: [
        (x) => `Two men were moved to a different block on the Tuesday, for their health.${x.v === 1 ? ' {first} has got {his} spoon.' : ' {first} waved to them from the window.'}`,
        '{first} is on light duties now, next to a guard with a shotgun and a cold. {He} says that it\'s dull, and that you\'re to leave it that way.',
        'There was a search of the block at six in the morning. They only turned over the one table. They found what they\'d been told that they\'d find.'] },
      { key: 'guard', label: (x) => `Pay Officer ${guard(x)!.name.split(' ').pop()} to walk behind him`, hint: 'He goes where {first} goes until they pick somebody else.', n: 110, show: (x) => !!guard(x), w: 13, act: KEPT, run: (_c, x) => { markOf(x)!.prot = true; juice(x.p, 2); }, done: [
        (x) => `Officer ${guard(x)!.name.split(' ').pop()} has taken a great interest in {first}. He stands behind {him} in the yard and hums. They have picked on somebody else, who can't afford the humming.`,
        (x) => `Officer ${guard(x)!.name.split(' ').pop()} walks two steps behind {first} all day, and is telling {him} about his divorce. Nobody else will come within earshot.`] },
      { key: 'fund', label: () => 'Buy them off', hint: 'Cartons, to the right table. They\'ll know now that you pay.', n: 190, w: 11, act: KEPT, run: (_c, x) => { markOf(x)!.prot = true; juice(x.p, -4); }, done: [
        'Twenty cartons went in and were counted. Nobody looks at {first} at dinner now. Nobody passes {him} the salt either.',
        'It was twenty cartons, and they asked for a wrist watch on top. They\'ve sent word that {first} is always welcome.'] },
    ] },
  { key: 'lawyer', title: ['A better lawyer', 'A lawyer of twenty-four', 'Some of the trial', 'Something blue'], short: 'A lawyer who knows his name', again: 200, when: (x) => !!x.d && !x.d.cooperating && (x.d.lawyer ?? 0) < 2 && !!x.inv?.trialDay && x.inv.trialDay > x.w.day + 6, now: () => true, due: (x) => x.inv!.trialDay! - 3,
    say: [
      (x) => `{name} goes on trial for ${x.d!.charge} in ${fmtMonth(x.inv!.trialDay!)}. The lawyer {he} has came to see {him} once, called {him} by somebody else's name, and asked if {he} did it. {He} would like a different one.`,
      (x) => `The lawyer is twenty-four, and he fainted at the last one. {name} is up for ${x.d!.charge} in ${fmtMonth(x.inv!.trialDay!)}, and has worked out on the wall how old {he} will be when {he} comes home. {He} has asked if you know anybody.`,
      (x) => `The lawyer that they gave {name} has something else on that week, and thinks that he can be there for some of it. It's ${x.d!.charge}, in ${fmtMonth(x.inv!.trialDay!)}. {He} would like one who can come every day.`,
      (x) => `{name}'s lawyer told {him} to wear something blue, and that was all of the advice. It's for ${x.d!.charge}, and it's in ${fmtMonth(x.inv!.trialDay!)}. {He} has asked if there's anybody you can think of who would read the papers.`,
    ],
    ways: [
      { key: 'best', label: (x) => `Send him ${bestLawyer(x.w)}`, hint: 'The best in the city. It makes a real difference to a jury.', n: 1250, w: 18, act: KEPT, run: (_c, x) => { x.d!.lawyer = 2; }, done: [
        (x) => `${bestLawyer(x.w)} went in with two clerks and a hamper. He has asked for the names of all eleven witnesses, and three of them have gone to stay with relatives.`,
        (x) => `${bestLawyer(x.w)} read the file on the way there, and was laughing before he got to the gate. He only wants a blackboard, and for {first} to have a haircut.`,
        (x) => `${bestLawyer(x.w)} shook hands with {first}, and with the man in the next cell, in case. The District Attorney has sent for his own file back, to read it again.`] },
      { key: 'local', label: () => 'Send the lawyer from the neighbourhood', hint: 'Better than the one the court gave him, and never late.', n: 380, show: (x) => (x.d!.lawyer ?? 0) < 1, w: 10, act: KEPT, run: (_c, x) => { x.d!.lawyer = 1; }, done: [
        'He has gravy on his tie and he knows every bailiff by name. He told {first} to get a haircut, and to stop smiling at the judge.',
        'He charges by the day, and he talks until they stop him. He has already got the prosecutor\'s name wrong twice. He says that it\'s on purpose.'] },
    ] },
  { key: 'bail', title: ['Out until the trial', 'A cousin in Canada', 'Before lunch'], short: 'Another go at bail', again: 400, weight: 2, when: (x) => !!x.p.inside?.pretrial && !!x.d && !x.d.bail && !x.d.cooperating && !!x.inv?.trialDay && x.inv.trialDay > x.w.day + 30, due: (x) => x.inv!.trialDay! - 20,
    say: [
      (x) => `They wouldn't give {name} bail. The judge said that {he} might leave town. {He} has never been further than the end of the ${before(1950)(x) ? 'streetcar' : 'subway'} line, and {he} would like to sleep in {his} own bed until ${fmtMonth(x.inv!.trialDay!)}.`,
      (x) => `{name} was turned down for bail, on account of a cousin in Canada. {He} hasn't had so much as a card from Canada. The trial isn't until ${fmtMonth(x.inv!.trialDay!)}, and the {man} in the next bunk sings.`,
      (x) => `The judge looked at {name}, and looked at the clock, and said that there'd be no bail, and went to lunch. The lawyer would like to try it again, and earlier in the morning. The trial isn't until ${fmtMonth(x.inv!.trialDay!)}.`,
    ],
    ways: [{ key: 'bail', label: () => 'Pay for a second hearing, and the bond', hint: 'A judge who takes your envelope helps. If it goes wrong the lawyer is paid all the same.', n: 620, odds: bailP, w: 16, act: KEPT, run: (c, x) => { x.d!.bail = true; releaseFromPrison(c, x.p, 'bail'); }, done: [
      'The judge looked at {first} for a while and named a sum, and it was on the table before he had finished naming it. {first} is home. {He} is in the bath, and has been since Thursday.',
      'They let {first} out by the side door at four, with {his} laces in an envelope. {He} walked home, and then round the block, and then home again.',
      'It was a different judge, with a cold, and he wanted to be at home as well. {first} was out by three.'], fail: [
      'The judge had read the file, which nobody had expected of him. {first} went back on the ferry. {He} says that it was a nice ride.',
      'The judge asked where {first} had been, the last time that somebody came to the door with a paper. The lawyer asked for a glass of water. It was a short morning.'] }] },
  { key: 'deal', title: ['A visitor with a sandwich', 'A clean collar', 'A chair and a telephone', 'A house with a porch', 'A warm room'], short: 'To hear that he isn\'t forgotten', again: 420, weight: 2.4, when: (x) => !!courted(x) && !x.d?.cooperating,
    say: [
      'A man from downtown has been to see {name} twice. He brought a sandwich. He told {first} what a good school costs, and what a man\'s children look like after nine years. {first} ate the sandwich. {He} says {he} didn\'t say anything, and {he} would like to know that you know that.',
      '{name} has had a visitor with a clean collar and a great deal of time. All he wants is a name. {first} has told him to go to hell, twice. {He} wants you to hear it from {him}, before you hear it from somebody else.',
      'They let {name} use the telephone in the captain\'s office, for as long as {he} liked, and brought {him} a chair to do it in. {He} rang you. {He} doesn\'t know what {he} has done to deserve a chair, {he} says, and that\'s why {he}\'s ringing.',
      'Somebody downtown has sent {name} a photograph of a house. It has got a porch, and it\'s in a town that nobody has heard of, and there was no letter with it. {He} has sent it on to you. {He} wants it understood that {he} sent it on.',
      'They took {name} over to the courthouse on Thursday, for nothing, and sat {him} down in a warm room with a man who only wanted to talk about fishing. {He} came back with a cigar. {He} has told everybody about the cigar, before they could ask.',
    ],
    ways: [
      { ...go('Go and see him yourself', 'It\'s your face that counts.', [
        'You sat across the glass from {first} for an hour and talked about a horse. {He} laughed once. When the bell went {he} put {his} hand flat on the glass, and you put yours. The man from downtown has been told to come back in nine years.',
        'You went over the old days, and with the guard there you left most of them out. {first} filled in the rest with {his} eyebrows. {He} hasn\'t had a visitor from downtown since.',
        '{first} said that somebody had offered {him} a new name. You asked what was wrong with the old one. {He} thought about it, and said that {he} had never liked it, and you both laughed until they rang the bell.'], 18), odds: dealP, fail: [
        'You said the right things, and {first} nodded at each of them. {He} looked at your shoes. {He} asked what they cost.',
        '{first} was very polite. {He} asked after everybody by name, and it was a long list, and {he} looked at {his} cuff in between.'] },
      { key: 'year', label: () => 'Pay his people for a year, in advance', hint: 'It is an answer that a wife can put in a drawer.', n: 480, w: 22, act: HOME, done: [
        [(x) => x.v === 0, (x) => `${atHome(x)}. When the man came with the sandwich, {first} asked him if he had any mustard.`],
        (x) => `${atHome(x)}. The man from downtown came again, and was told that {first} was out.`,
        (x) => `${atHome(x)}. The man from downtown wanted to know what {first} was smiling about.`] },
    ] },
  { key: 'family', title: ['A borrowed coat', 'The rent at home', 'Everything is fine', 'The clock', 'Candles', 'A lodger', 'Nights'], short: 'Somebody to see to his people', again: 330, weight: 2, when: (x) => !!home(x.w, x.p),
    say: [
      (x) => `${theirs(x)} came on visiting day in a coat that {he} knew was borrowed. Nobody said anything about it. {He} has asked the {man} in the next bunk to write to you, because {his} own hand isn't good, and because {he} was ashamed.`,
      (x) => `The landlord has been to see ${grown(x) ? theirs(x) : `the woman who has ${theirs(x)}`}. He was very polite, and he looked at the furniture. {first} heard about it eleven days later, from a man who had heard it from a barber.`,
      (x) => `{name} says that {he} is fine. The food is fine and the bed is fine. {He} said it four times. Then {he} asked if anybody had been round to see {his} ${home(x.w, x.p)!.word}.`,
      (x) => `{name} was sent a photograph of {his} ${home(x.w, x.p)!.word}, at home, in the good room. The clock isn't in it. The clock was in the last one. {He} has asked if somebody could go round and see what else isn't.`,
      [grown, (x) => `The letters from ${theirs(x)} come in pencil now, and they smell of candles. {first} asked the chaplain what it costs to have the lights put back on. The chaplain said that he'd pray for it, and {he} thought of you.`],
      [wed, (x) => { const h = P(x.w, x.p.spouse)!; return `{name}'s ${h.sex === 'f' ? 'wife' : 'husband'} has taken in a lodger, for the money. He's very quiet, ${he(h)} writes, and very handy. {first} read that out to the whole tier, and asked them what they made of “handy”.`; }],
      [grown, (x) => { const h = home(x.w, x.p)!; return `Nobody had told {name} that {his} ${h.word} was working nights. {He} heard it from a guard, who sees ${him(h.who)} through the window of the laundry on his way home. The guard thought that {he} knew.`; }],
    ],
    ways: [
      { key: 'rent', label: (x) => (before(1955)(x) ? 'Pay the rent and the coal' : 'Pay the rent and the gas'), hint: 'Half a year of it.', n: 170, w: 15, act: HOME, run: (_c, x) => { const h = home(x.w, x.p); if (h && h.who.houseId !== x.m.p.houseId) remember(x.w, h.who.id, x.m.p.id, { kind: 'debt', act: HOME, w: 12 }); }, done: RENTS },
      { key: 'call', label: (x) => `Go round and see {his} ${home(x.w, x.p)!.word}`, hint: 'An hour, a cake, and nothing in an envelope.', hours: 2, w: 9, act: HOME, done: [
        (x) => `You sat in the kitchen with your hat on your knee. ${theirs(x)} gave you the good chair, and the wrong end of the cake, and you mended the window. It is all over the building that you mended the window.`,
        [grown, (x) => { const h = home(x.w, x.p)!; return `You went round with a cake, and there was a cake there already. ${theirs(x)} had made it in case somebody came. ${He(h.who)} has made one every Sunday since {he} went in.`; }],
        [grown, (x) => `You had an hour under a photograph of {first} in a hat that {he} never owned. ${theirs(x)} told you all about {him}, and you didn't correct any of it.`]] },
    ] },
  { key: 'board', title: ['The parole board', 'The deaf one', 'Three questions', 'Nine times'], short: 'Help with the parole board', again: 380, weight: 3, when: (x) => doing(x) && x.p.inside!.parole !== undefined && x.w.day >= x.p.inside!.parole && left(x) > 240,
    say: [
      '{name} can go before the board. {He} has learned to say that {he} is sorry, and {he} does it quite well, but it wants a job on the outside, a priest, and a tie. {He} hasn\'t got any of them.',
      'There are three of them on the board, and one is deaf, and he is the one who decides. {name} goes up next. {He} would like somebody to have spoken to the deaf one first. Loudly.',
      'The form for the parole board has three questions on it: where {name} would live, who would give {him} work, and what {he} would do with {his} evenings. {He} has put your name down for all three.',
      '{name} has been practising on the chaplain. The chaplain plays the parole board, and {first} is sorry, and so far {he} has been turned down nine times. The real one is soon.',
    ],
    ways: [{ key: 'board', label: () => 'A lawyer, a job and a letter from a priest', hint: 'The board helps more if it takes your envelope. If they say no, he waits most of a year to ask again.', n: 420, odds: boardP, w: 22, act: KEPT, run: (c, x) => { x.w.metrics.paroles++; releaseFromPrison(c, x.p, 'parole'); }, done: [
      'The board was told that {first} would be a salesman of umbrellas. They asked {him} what {he} had learned, and {he} said patience. {He} was home for supper. It was raining, and {he} hadn\'t got an umbrella.',
      'It took eleven minutes. They had the job, and the letter, and one of them had a train to catch. {first} is home, and has asked if {he} can keep the tie.',
      'One of them asked {first} to speak up, and {he} said that {he} was sorry so loudly that a guard came in. They let {him} go on the Friday.'], fail: [
      'They were very nice about it. One of them asked {first} about the night in question, and {he} corrected him on a detail. {He} can ask again in nine months.',
      'The priest had written a beautiful letter, and it was about somebody else. It\'ll be nine months before {first} can ask again.'], bad: (x) => { x.p.inside!.parole = x.w.day + 270; } }] },
  { key: 'appeal', title: ['Page nine', 'Juror number six', 'The big green book'], short: 'An appeal', again: 1100, weight: 1.6, when: (x) => doing(x) && left(x) > 2.5 * YEAR && served(x) > 60,
    say: [
      'There is a man on {name}\'s tier who used to be a lawyer, until he wasn\'t. He has read the whole trial, and he says there is something wrong on page nine. {first} has read page nine so often that it has come off. {He} wants somebody with an office to look at it.',
      'It has come out that one of the jurors at {name}\'s trial was asleep for some of it. A man from a newspaper was there, and he made a drawing. {first} wants somebody with an office to have a look at the drawing.',
      '{name} has been reading law in the library. The judge told that jury a thing that a judge isn\'t allowed to tell a jury, {he} says, and it\'s all in the big green book. {He} has sent you the number of the page. {He} wants somebody with an office to look at it.',
    ],
    ways: [{ key: 'appeal', label: () => 'Pay for the appeal', hint: 'A quarter off his time if it goes well. A judge who takes your envelope helps.', n: 700, odds: appealP, w: 18, act: KEPT, run: (_c, x) => early(x.p, Math.round(left(x) / 4), x.w), done: [
      (x) => `Three judges read ${PAGE[x.v ?? 0] ?? PAGE[0]}, and one of them laughed. A quarter has come off. {first} is out in ${fmtMonth(x.p.inside!.until)}.${x.v ? '' : ' The man on the tier has put up a sign.'}`,
      (x) => `Three judges had ${PAGE[x.v ?? 0] ?? PAGE[0]} home with them for a weekend. A quarter has come off. {first} is out in ${fmtMonth(x.p.inside!.until)}, and {he} has the letter up on the wall, where other people have girls.`], fail: [
      (x) => `Three judges read ${PAGE[x.v ?? 0] ?? PAGE[0]} and found nothing wrong with it. They did find something wrong with page thirty, but it was in {first}'s favour, and they have agreed to say no more about it.`,
      'It came back in eight days, with one word on it. {first} has written to ask if they could say a bit more about that.'] }] },
  { key: 'doctor', title: ['A bad chest', 'Two hundred and four', 'Nineteen pounds'], short: 'A real doctor', again: 300, weight: 2.4, when: (x) => !!x.p.inside && x.p.health < 58, now: (x) => x.p.health < 35,
    say: [
      '{name} has been in the infirmary for nine days. The doctor there was a vet, and is still thought of as a good one. He looked at {first}\'s teeth. {He} would like to be looked at by somebody who does people.',
      '{name} coughs at night, and the {man} in the next bunk has started to count. It was two hundred and four on Tuesday. They\'ve sent you the number between them, in case you know a doctor.',
      '{name} had {him}self weighed on the kitchen scales, the ones for the flour. {He} has lost nineteen pounds in there. {He} had it written down, and signed by the cook, and sent out to you.',
    ],
    ways: [{ key: 'doctor', label: () => 'Send your own doctor in', hint: 'He goes in on the Sunday, with a bag.', n: 160, w: 15, act: KEPT, run: (_c, x) => { x.p.health = Math.min(90, x.p.health + 28); }, done: [
      (x) => `Your doctor listened to {first}'s back for a long time, and then he shouted at the vet. {first} has a bed by the ${before(1950)(x) ? 'stove' : 'radiator'} now, and an egg every day. {He} has put on six pounds.`,
      'Your doctor went in with a bag, and came out without it. {first} is on four pills a day and an orange. {He} has been told to sleep with the window shut, if somebody would give {him} a window.'] }] },
  { key: 'gate', title: ['The day he walks', 'The blanket', 'In two letters', 'Somebody else\'s clothes'], short: 'Something to come home to', again: 900, weight: 3, when: (x) => doing(x) && left(x) < 80 && left(x) > 12, due: (x) => x.w.day + left(x) - 3,
    say: [
      (x) => `{name} is out in ${fmtMonth(x.w.day + left(x))}. They will give {him} back the ${x.p.sex === 'f' ? 'coat' : 'suit'} {he} came in, and the fare, and the bus goes at noon. {He} hasn't asked for anything. {He} only mentioned what time the bus goes.`,
      (x) => `{name} has given away {his} soap, {his} blanket and {his} place by the window. {He} has got until ${fmtMonth(x.w.day + left(x))} to manage without them. {He} asked, as if it were nothing, whether anybody out here would know {him}.`,
      (x) => `Somebody who has been out four times has told {name} what to expect. Nobody's there, and the shoes don't fit. {first} is out in ${fmtMonth(x.w.day + left(x))}, and {he} isn't expecting anybody. {He} has said so in two letters.`,
      (x) => `{name} tried on the clothes that {he} came in with. They'd fit somebody, {he} says. {He} is out in ${fmtMonth(x.w.day + left(x))}, and would sooner not walk up {his} own street in them.`,
    ],
    ways: [
      { key: 'suit', label: () => 'A suit, a car, and something in the pocket', hint: 'So that he comes back to the street the way he ought to.', n: 210, w: 16, act: KEPT, run: (_c, x) => { x.p.wealth += cost(x.w, 90); x.p.standing = Math.min(100, x.p.standing + 1); }, done: [
        'The suit went in to {name} in a box, to try on. It is the right size. {He} has slept in it. There will be a car at the gate with the engine running, and the man driving it has been told to say nothing about the food.',
        'Your tailor went in with a tape and a guard, and {name} stood up straight for him. There\'ll be a car, and something in the glove box, and {he} can have the window down the whole way.'] },
      go('Tell him you\'ll be at the gate yourself', 'It costs you a morning.', [
        'You told {name} that you\'d be at the gate. {He} said that there was no need. Then {he} asked what time.',
        '“You don\'t want to come all that way,” said {name}. You said that you didn\'t, no. {He} asked if you\'d bring something to eat.'], 13),
    ] },
  { key: 'place', title: ['Out of the wash house', 'An easier place to work', 'An easier place to work', 'An easier place to work', 'An easier place to work', 'An easier place to work'], short: 'An easier place to work', again: 700, weight: 1.3, when: (x) => doing(x) && left(x) > 300 && x.p.inside!.juice < 45 && x.p.inside!.post !== 'mess',
    say: [
      [(x) => !ELSEWHERE.includes(x.p.inside?.post ?? ''), '{name} is on the four o\'clock shift, with lye. {His} hands have gone like somebody else\'s. There is a {man} leaving the kitchen before long, feet first, and {first} has always been interested in food.'],
      [at('shop'), 'The machine shop takes a finger a year, and it\'s always off somebody new, because it\'s the new ones who get the old machine. {name} has sent you a drawing of the machine. {He} has heard that there\'s a place going in the kitchen.'],
      [at('chapel'), '{name} sweeps the chapel, and the chaplain talks to {him} while {he} does it. They\'re still on Genesis. {He} would sooner peel potatoes, and {he} hears that there\'s a place.'],
      [at('library'), 'There are sixty books in the library, and one of them\'s the rules. {name} gives them out and gets them back. {He} has read them. There\'s a place coming up in the kitchen, and {he} would like to be asked for something that people want.'],
      [at('infirmary'), '{name} carries the pails in the infirmary, and has had everything that they\'ve had in there, one after another. There\'s a place going in the kitchen. {He} thinks that {he} could be ill of something better there.'],
      [at('commissary'), '{name} counts tins in the stores, and is searched every time that {he} goes through the door. In the kitchen, {he} hears, they only look in your hands.'],
    ],
    ways: [
      { key: 'word', label: (x) => { const s = ours(x, ['warden', 'guards'])!; return `Have a word with ${called(s, holderOf(x.w, s)!)}`; }, hint: 'It is what the envelope is for.', show: (x) => !!ours(x, ['warden', 'guards']), w: 12, act: KEPT, run: (_c, x) => { x.p.inside!.post = 'mess'; juice(x.p, 9); }, done: [
        '{first} works in the kitchen now. {He} is in charge of onions. A man who is in charge of onions in there is a man people say good morning to.',
        '{first} has got an apron and a key. It only opens the flour. {He} wears it round {his} neck, and people have started to ask {him} things.'] },
      { key: 'fee', label: () => 'Pay whoever makes the list', hint: 'There is always a list, and somebody always makes it.', n: 130, w: 12, act: KEPT, run: (_c, x) => { x.p.inside!.post = 'mess'; juice(x.p, 8); }, done: [
        'The list came out on Monday with {first}\'s name spelled wrong, in the kitchen, under bread. {He} has never baked anything. Nobody in there expects to be able to tell.',
        'It took a carton, and a man who can type. {first} is on the porridge now. You can tell a good deal about people, {he} says, from how they hold out a bowl.'] },
    ] },
  { key: 'books', title: ['Boots', 'The mattress', 'Two menus', 'A piece of blanket', 'What it costs in there'], short: 'Boots, and something to smoke', again: 210, when: () => true,
    say: [
      'They gave {name} boots. One is a nine and the other is an eleven, and they are both for the left foot. {He} has an extra pair of socks on one side. {He} says that you wouldn\'t believe what a man can get for a carton in there.',
      [before(2000), '{name} has been smoking a mixture of {his} own. It is mostly the mattress. {He} wonders if you could see your way to something in a tin.'],
      '{name} isn\'t complaining about the food. {He} only wrote out everything that {he} had last Sunday, and on another sheet everything that {his} mother used to make, and sent you both of them in the one envelope.',
      '{name} would like a blanket. They have got blankets in there, and {he} has one. {He} has sent you a piece of it, so that you can see.',
      'There\'s somebody on {name}\'s tier who cuts hair, and somebody who mends shoes, and somebody who writes other people\'s letters home, and they all want paying in tobacco. {first} hasn\'t got any. {His} hair\'s down to {his} collar.',
    ],
    ways: [{ key: 'parcel', label: () => 'Send a parcel', hint: 'Boots, a blanket, tobacco and a salami. Cigarettes are money in there.', n: 45, w: 9, act: KEPT, run: (_c, x) => juice(x.p, 6), done: PARCELS }] },
  { key: 'visit', title: ['Visiting day', 'For the form', 'A friend of yours', 'A table by the window', 'The same hat', 'Eleven things'], short: 'A visit', again: 260, weight: 1.2, when: (x) => (seen(x) ?? -999) < x.w.day - 150,
    say: [
      [(x) => seen(x) === undefined, 'Every second Sunday they call out names, and the ones who hear theirs go down and get their hair wet. {name} has had {his} hair dry since {he} got there.'],
      '{name} was asked who would be coming to see {him}, for the form. {He} thought about it and wrote down your name. The guard said that he had heard of you. {first} sat up straighter all week.',
      '{name} has told the whole tier that {he} knows you. They\'ve been very nice about it. Nobody has said that they don\'t believe {him}.',
      'There\'s a table in the visiting room, by the window, that {name} has got {his} eye on. It wants two people. {He} has asked what you\'re doing on the second Sunday.',
      [(x) => seen(x) !== undefined, (x) => `It has been ${numberWord(Math.round((x.w.day - seen(x)!) / 30.4))} months since you went to see {name}. {He} didn't mention it. {He} asked if you'd still got the same hat.`],
      '{name} has been saving up things to tell you. {He} had eleven, the last that anybody heard, and somebody on the tier has offered {him} two cigarettes for the one about the chaplain.',
    ],
    ways: [go('Go and see him', 'An hour across a table, with a guard at each end.', VISITS)] },
];
/** Where a year's money goes when it's paid ahead. */
function atHome(x: X): string { const h = home(x.w, x.p); return h ? `{His} ${h.word} had it in an envelope on the Friday, all twelve months, and wrote and told {him}` : 'It went into the bank in {his} name, all twelve months, and they sent {him} the book'; }
const DEF = Object.fromEntries(WANTS.map((d) => [d.key, d]));

const words = (p: Person, s: string) => { const t = fill(p, p.sex === 'f' ? s.replace(/(?<!\{)\b(him|his|he)\b(?!\})/g, '{$1}') : s); return t.replace(/(^|[.!?] )([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase()); };
/** Text about him by name in braces; a label or a hint may also say "him", where there is no other man in it. */
const told = (p: Person, s: string) => tidy(fill(p, s).replace(/(^|[.!?] )([a-z])/g, (_, a: string, b: string) => a + b.toUpperCase()));

export interface ManWant { key: string; title: string; text: string; short: string; due: string; days: number }
export function wantOf(w: W, m: Mine, p: Person): ManWant | undefined {
  const q = seeMan(w, p)?.want, d = q && DEF[q.k], x = d && about(w, m, p);
  if (!q || !d || !x || !d.when(x)) return undefined;
  return { key: q.k, title: words(p, d.title[x.v ?? 0] ?? d.title[0]), text: told(p, put(d.say[x.v ?? 0], x)), short: words(p, d.short), due: fmtMonth(q.due), days: q.due - w.day };
}

export interface WayView { key: string; label: string; hint: string; hours: number; price?: number; odds?: string; block?: string }
const wayView = (x: X, y: Way): WayView => { const n = y.n === undefined ? undefined : cost(x.w, y.n); return { key: y.key, label: words(x.p, y.label(x)), hint: words(x.p, y.hint), hours: y.hours ?? 1, price: n, odds: y.odds && oddsOf(y.odds(x)), block: y.block?.(x) ?? (n === undefined ? undefined : short(x.w, n)) }; };
const openWays = (x: X, d: WantDef): Way[] => d.ways.filter((y) => !y.show || y.show(x));
export function waysFor(w: W, p: Person): WayView[] {
  const m = mine(w), q = seeMan(w, p)?.want, d = q && DEF[q.k];
  if (!m || !d || !wantOf(w, m, p)) return [];
  const x = about(w, m, p);
  return openWays(x, d).map((y) => wayView(x, y));
}

/** The things that can be done for a man whether he asks or not. They count for less than what he asked for. */
const ANY: { key: string; want: string; way: string; cool: number }[] = [{ key: 'visit', want: 'visit', way: 'go', cool: 60 }, { key: 'parcel', want: 'books', way: 'parcel', cool: 90 }, { key: 'rent', want: 'family', way: 'rent', cool: 180 }];
export function careFor(w: W, p: Person): WayView[] {
  const m = mine(w), q = seeMan(w, p);
  if (!m || !tieTo(w, m, p)) return [];
  const x = about(w, m, p), on = wantOf(w, m, p)?.key;
  return ANY.filter((a) => a.want !== on && (a.want !== 'family' || home(w, p))).map((a) => { const until = q?.gone?.[`c:${a.key}`] ?? 0; return { ...wayView(x, DEF[a.want].ways.find((y) => y.key === a.way)!), key: a.key, ...(until > w.day ? { block: `You did that not long ago. Again in ${fmtMonth(until)}.` } : {}) }; });
}

function carry(c: Ctx, x: X, d: WantDef, y: Way, part: number): string {
  const { w } = c, n = y.n === undefined ? 0 : cost(w, y.n), t = y.done[which(c, `${d.key}.${y.key}`, y.done, x)];
  if (n) spend(w, n, `for ${nm(x.p)}, inside`);
  // the words are settled first where doing it takes away the thing they are about; where it changes a date, afterwards
  const say = put(t, x);
  y.run?.(c, x);
  remember(w, x.p.id, x.m.p.id, { kind: y.act === THERE ? 'bond' : 'debt', act: y.act ?? KEPT, w: Math.round(y.w * part) });
  return told(x.p, x.p.inside ? put(t, x) : say);
}

/** See to what he asked for. */
export function seeTo(c: Ctx, p: Person, key: string): string {
  const { w, rng } = c, m = mine(w), man = seeMan(w, p), q = man?.want, d = q && DEF[q.k];
  if (!m || !man || !q || !d || !wantOf(w, m, p)) return 'That has been seen to already.';
  const x = about(w, m, p), y = openWays(x, d).find((z) => z.key === key);
  if (!y) return 'Not that way.';
  const no = wayView(x, y).block;
  if (no) return no;
  man.want = undefined; man.need = 0;
  if (y.key === 'go') man.seen = w.day;
  if (y.odds && !rng.chance(y.odds(x))) {
    if (y.n) spend(w, cost(w, y.n), `for ${nm(p)}, inside`);
    y.bad?.(x);
    remember(w, p.id, m.p.id, { kind: 'bond', act: THERE, w: 5 });
    log(w, `You tried to see to it for ${nm(p)}, and it didn't come off: ${lower(d.short, p)}.`);
    return told(p, put(y.fail![which(c, `${d.key}.not`, y.fail!, x)], x));
  }
  // the player owed him one, and this was it
  const debt = youOwe(w, p), out = carry(c, x, d, y, 1);
  if (debt) settleFavour(c, debt, true, m.p, p, 'was not forgotten while he was inside'.replace('he was', `${he(p)} was`));
  m.p.rep.honour = Math.min(100, m.p.rep.honour + 1);
  log(w, `You saw to it for ${nm(p)}: ${lower(d.short, p)}.`);
  return debt ? `${out} ${fill(p, 'That squares what you owed {him}.')}` : out;
}
const lower = (s: string, p: Person) => words(p, s).replace(/^./, (a) => a.toLowerCase());

/** Look after him without being asked. */
export function look(c: Ctx, p: Person, key: string): string {
  const { w } = c, m = mine(w), a = ANY.find((z) => z.key === key), v = careFor(w, p).find((z) => z.key === key);
  if (!m || !a || !v) return 'Not now.';
  if (v.block) return v.block;
  const man = manOf(w, p), x = { ...about(w, m, p), v: undefined };
  (man.gone ??= {})[`c:${key}`] = w.day + a.cool;
  man.need = Math.max(0, man.need - 25);
  if (key === 'visit') man.seen = w.day;
  return carry(c, x, DEF[a.want], DEF[a.want].ways.find((y) => y.key === a.way)!, 0.5);
}

// ---------------------------------------------------------------- the guards

/** What it costs the player to put a guard on his side from outside, and why he can't. */
export function guardBar(w: W, m: Mine, ps: PrisonState, id: number): { price: number; block?: string } | undefined {
  const g = ps.staff?.find((q) => q.id === id);
  if (!g) return undefined;
  const n = cost(w, g.price * 1.5), us = `o${m.o.id}`;
  return { price: n, block: g.owner === us ? 'He is yours already.' : g.owner ? 'Somebody else pays him.' : !buyable(g) ? 'He would write it down.' : m.p.rank === 'associate' ? 'He doesn\'t know who you are.' : !insideOf(w, m.p).some((q) => q.outfitId === m.o.id && q.inside?.prison === ps.key && !q.inside.pretrial) ? 'You have nobody in there for him to look after.' : short(w, n) };
}
export function payGuard(c: Ctx, ps: PrisonState, id: number): string {
  const { w } = c, m = mine(w), g = ps.staff?.find((q) => q.id === id), v = m && guardBar(w, m, ps, id);
  if (!m || !g || !v) return 'Not now.';
  if (v.block) return v.block;
  spend(w, v.price, `Officer ${g.name.split(' ').pop()}, at ${prisonShort(ps.key)}`);
  g.owner = `o${m.o.id}`;
  for (const q of insideOf(w, m.p)) if (q.outfitId === m.o.id && q.inside?.prison === ps.key) juice(q, 3);
  log(w, `Officer ${g.name} at ${prisonShort(ps.key)} is on your side now.`);
  return `Officer ${g.name} was sent a hat, and there was something under the lining. He has worn it to work. Your men say good morning to him, and he looks at the ceiling. He was paid for the ceiling.`;
}

// ---------------------------------------------------------------- the month

/** A month goes by for the player's men inside. `tell` sends one letter at most. */
export function yardMonthly(c: Ctx, tell: (p: Person) => void) {
  const { w, rng } = c, m = mine(w), st = w.yard;
  if (!m) return;
  if (st && st.outfit !== m.o.id) for (const k in st.d) st.d[k].want = undefined;
  const men = hisMen(w, m);
  if (!men.length && !st) return;
  const y = yardOf(w), ids = new Set(men.map((p) => p.id));
  y.outfit = m.o.id;
  for (const k in y.d) if (!ids.has(Number(k)) && !isJailed(w, P(w, Number(k)))) delete y.d[k];
  let open = 0, first: Person | undefined;
  for (const p of men) {
    const man = manOf(w, p), x = about(w, m, p), d0 = man.want && DEF[man.want.k];
    if (man.want && (!d0 || !d0.when(x))) man.want = undefined;   // it was settled some other way
    else if (man.want && d0 && w.day >= man.want.due) {
      const heard = man.want.told;
      man.want = undefined; man.need = 25;
      remember(w, p.id, m.p.id, { kind: 'slight', act: 'let_it_go_by', w: heard ? 14 : 8 });
      log(w, `${nm(p)} asked you for something from inside and you let it go by: ${lower(d0.short, p)}.`);
    }
    const free = (d: WantDef) => (man.gone?.[d.key] ?? 0) <= w.day && d.when(x);
    // what can't wait pushes aside what can
    const press = man.want ? (DEF[man.want.k].now?.(x) ? undefined : WANTS.find((d) => d.now?.(x) && free(d))) : WANTS.find((d) => d.now?.(x) && free(d));
    if (!man.want) man.need = lim(man.need + rng.int(8, 17));
    if (press || (!man.want && man.need >= 60 && open < 5)) {
      const d = press ?? rng.weighted(WANTS.filter((q) => !q.now?.(x) && free(q) && (q.due?.(x) ?? w.day + 99) > w.day + 5), (q) => q.weight ?? 1);
      if (d) { man.want = { k: d.key, since: w.day, due: Math.round(d.due?.(x) ?? w.day + rng.int(75, 120)), v: which(c, d.key, d.say, x) }; (man.gone ??= {})[d.key] = w.day + d.again; }
    }
    if (man.want) { open++; if (!man.want.told && (!first || (DEF[man.want.k].now?.(x) && !DEF[seeMan(w, first)!.want!.k].now?.(about(w, m, first))))) first = p; }
  }
  if (first && w.day - (y.asked ?? -999) >= 55) { y.asked = w.day; seeMan(w, first)!.want!.told = true; tell(first); }
}
export { cap };
