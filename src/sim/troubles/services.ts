// What a man who owes you can do about it, by who he is today: the baker has an oven and a back room, the clerk of the court has
// your folder in a drawer, the priest has a pulpit, and the man with nothing has a pair of eyes and a stoop. One debt is spent on
// one of these and then it is gone. A small debt covers a small thing. Asked for more than he owes, a man says so.
import type { Defendant, Favour, FavourSize, Investigation, Outfit, Person, Venue, World } from '../types';
import { closeKin, ensureIndex, feel, has, hatred, he, him, his, isAlive, isInside, isLawman, P, remember, siblings, skill, type Ctx } from '../world';
import { callOdds, collects, favoursOwedTo, FAVOUR_WEIGHT, holderOf, settleFavour } from '../favours';
import { reconcile } from '../acts';
import { eligibleCutout, pullIn } from '../deniables';
import { addHeat, addOutrage } from '../law';
import { atWar, sitDown, warsOf } from '../ops';
import { rankValue } from '../outfits';
import { SHOP_KINDS } from '../proprietors';
import { seatsOf } from '../seats';
import { addHeat as hoodHeat, claimVenue, moveSentiment } from '../street';
import { first, He, nm, notYourCapo } from '../text';
import { helpWith, openTroubles, troubleLine, troubleTopic, waysToHelp, zOf, type Way } from '../troubles';
import { isHiding } from '../war';
import { brief, CITY, civilian, CLERGY, free, inLife, kinWord, money, POLICE, price, titled, turfOf, yours } from './kit';

/** Everything a service needs to know: who is owed, who owes, and the debt. */
export interface Sx { w: World; pl: Person; d: Person; f: Favour; o?: Outfit }

export interface ServiceDef {
  key: string;
  /** The smallest debt that covers it. */
  takes: FavourSize;
  /** What it costs him to say yes over and above the size of it, 0 for nothing. */
  hard?: (x: Sx) => number;
  /** Can he do this for this man just now? True; a reason he can't, shown greyed; or false, and it is not spoken of. */
  can: (x: Sx) => boolean | string;
  label: (x: Sx) => string;
  hint: (x: Sx) => string;
  /** Said of the one who owed, for the book: "swore to an alibi". His own things are "his". */
  used: (x: Sx) => string;
  /** He does it. Says what happened, to the one he owed. */
  run: (c: Ctx, x: Sx) => string;
}
/** One of them, ready to be shown. */
export interface Service { key: string; label: string; hint: string; block?: string; odds?: number; favour: Favour; takes: FavourSize }

// The police have a list of their own (src/sim/force/services.ts, bound here at startup).
export interface CopHook {
  /** Every key `list` can ever return: the dossier's menu is made once, at startup. */
  keys: string[];
  /** `used` is what the book says he did for it: "lost a page out of a file". */
  list: (w: World, cop: Person) => { key: string; label: string; hint: string; block?: string; used?: string }[];
  run: (c: Ctx, cop: Person, key: string, arg?: number) => string;
}
export const serviceHooks: { police?: CopHook } = {};
/** The police's own list is for a man in an outfit. Anybody else has the three things at the bottom. */
const badges = (w: World): CopHook | undefined => (w.people[w.player.charId]?.outfitId !== null ? serviceHooks.police : undefined);

// ---------------------------------------------------------------- finding things for them to do

const oid = (x: Sx) => (x.pl.outfitId !== null && x.pl.rank !== 'none' ? x.pl.outfitId : undefined);
const open = (w: World, v: Venue) => !(v.closedUntil && v.closedUntil > w.day);
const ordinary = (x: Sx) => civilian(x.w, x.d) || CLERGY.has(x.d.role);

/** What a debt comes to in cash, and what he has. */
const worth = (w: World, f: Favour) => price(w, f.size === 'small' ? 120 : f.size === 'large' ? 500 : 1500);
const inHand = (x: Sx) => Math.min(worth(x.w, x.f), Math.floor((x.d.wealth * 0.7) / 5) * 5);

/** The one thing of the player's own house this man could put right, and how he would do it. */
function mendable(x: Sx): { t: ReturnType<typeof openTroubles>[number]; way: Way } | undefined {
  for (const t of openTroubles(x.w)) {
    if (P(x.w, t.who)?.houseId !== x.pl.houseId) continue;
    const way = waysToHelp(x.w, x.d, t).filter((y) => !y.block && FAVOUR_WEIGHT[y.size] <= FAVOUR_WEIGHT[x.f.size] * 2.4).sort((a, b) => (b.odds ?? 1) - (a.odds ?? 1))[0];
    if (way) return { t, way };
  }
  return undefined;
}
const dock = (x: Sx): { inv: Investigation; def: Defendant } | undefined => {
  for (const inv of x.w.cases ?? []) { if (inv.phase !== 'indicted') continue; const def = inv.defendants?.find((q) => q.id === x.pl.id && !q.verdict); if (def) return { inv, def }; }
  return undefined;
};
/** Something on paper or in a box that is meant to put the player away. */
const parcel = (x: Sx) => { for (const inv of x.w.cases ?? []) { if (inv.phase === 'closed') continue; const e = inv.evidence.find((q) => q.against === x.pl.id && !q.lost && (q.kind === 'physical' || q.kind === 'financial')); if (e) return e; } return undefined; };
/** The heaviest sheet in the city's own files on the player, or failing that on his people. */
function sheet(x: Sx) {
  const o = oid(x);
  let best: { e: Investigation['evidence'][number]; s: number } | undefined;
  for (const inv of x.w.cases ?? []) {
    if (inv.phase === 'closed' || (inv.agency !== 'police' && inv.agency !== 'da')) continue;
    for (const e of inv.evidence) { if (e.lost) continue; const mine = e.against === x.pl.id; if (!mine && (o === undefined || inv.outfit !== o)) continue; const s = e.w + (mine ? 100 : 0); if (!best || s > best.s) best = { e, s }; }
  }
  return best?.e;
}
/** Somebody in office he knows and the player does not. */
function guest(x: Sx): Person | undefined {
  let best: Person | undefined, bs = 0;
  for (const s of seatsOf(x.w)) {
    const h = P(x.w, s.holder);
    if (!free(x.w, h) || h.id === x.pl.id || h.id === x.d.id || h.houseId === x.pl.houseId || feel(x.w, h.id, x.pl.id).affection >= 25) continue;
    if (h.houseId !== x.d.houseId && feel(x.w, h.id, x.d.id).affection < 15) continue;
    if (s.weight > bs) { bs = s.weight; best = h; }
  }
  return best;
}
/** Him, or a grown child or brother of his, for work nobody can connect to the player. */
function hand(x: Sx): Person | undefined {
  const fam = [x.d, ...x.d.children.map((id) => x.w.people[id]), ...siblings(x.w, x.d)].filter((p): p is Person => !!p && p.houseId !== x.pl.houseId && eligibleCutout(x.w, p));
  return fam.sort((a, b) => skill(b, 'nerve') - skill(a, 'nerve'))[0];
}
/** A rival's place that a man in office, or in a union, could have shut for a few weeks. */
function theirPlace(x: Sx, kinds?: string[]): Venue | undefined {
  const o = oid(x);
  if (o === undefined) return undefined;
  const near = new Set([x.pl.hood, x.d.hood, ...(x.w.outfits[o]?.turf ?? [])]);
  return x.w.venues.filter((v) => v.owner !== undefined && v.owner !== o && open(x.w, v) && near.has(v.hood) && !!v.racket && (!kinds || kinds.includes(v.kind)))
    .sort((a, b) => b.tier - a.tier || a.id - b.id)[0];
}
const DOCKS = ['pier', 'warehouse', 'yard', 'garage'];
const ownPlace = (x: Sx) => x.w.venues.find((v) => v.proprietor === x.d.id && v.owner === undefined && SHOP_KINDS.has(v.kind) && open(x.w, v));
/** The one who has it in for the player worst, short of blood. */
function foe(x: Sx): Person | undefined {
  let best: Person | undefined, bh = 20;
  for (const id of ensureIndex(x.w).relsBy.get(x.pl.id) ?? []) { const q = x.w.people[id]; if (!free(x.w, q) || q.houseId === x.pl.houseId || q.id === x.d.id) continue; const h = hatred(x.w, id, x.pl.id); if (h > bh && h < 78) { bh = h; best = q; } }
  return best;
}
/** One of the player's own, inside where this man carries keys. */
const oursInside = (x: Sx) => { const o = oid(x); return Object.values(x.w.people).filter((p) => isAlive(p) && !!p.inside && ((o !== undefined && p.outfitId === o) || p.houseId === x.pl.houseId)).sort((a, b) => rankValue(b.rank) - rankValue(a.rank))[0]; };
/** One of them doing a few months on a police charge. */
const oursHeld = (x: Sx) => { const o = oid(x); return Object.values(x.w.people).filter((p) => isAlive(p) && !p.inside && p.prisonUntil !== undefined && p.prisonUntil > x.w.day && p.id !== x.pl.id && ((o !== undefined && p.outfitId === o) || p.houseId === x.pl.houseId)).sort((a, b) => rankValue(b.rank) - rankValue(a.rank))[0]; };
const chairs = (p: Person) => p.rank === 'boss' || p.rank === 'underboss' || p.rank === 'consigliere' || p.rank === 'capo';
const theirBoss = (x: Sx) => { const o = oid(x); return o !== undefined && x.d.outfitId !== null && x.d.outfitId !== o && x.d.rank === 'boss' ? x.w.outfits[x.d.outfitId] : undefined; };
/** What a paper, an office or a wire could tell the player's people that they do not know yet. */
const unknownCase = (x: Sx) => { const o = oid(x); return o === undefined ? undefined : (x.w.cases ?? []).find((i) => i.outfit === o && i.phase !== 'closed' && i.phase !== 'indicted' && !i.knownBy.includes(o)); };
const BUREAU: Record<Investigation['agency'], string> = { police: 'the Detective Bureau', da: 'the District Attorney', tax: 'the Treasury', narcotics: 'the Bureau of Narcotics', federal: 'the federal building' };

/** What he heard on the stoop, in order of how badly the player needs to know it. */
function report(c: Ctx, x: Sx): string {
  const { w, rng } = c;
  const { d, pl } = x;
  const o = oid(x);
  const plot = w.schemes.find((s) => !s.done && s.target === pl.id && s.owner !== pl.id && s.owner !== d.id && (s.kind === 'murder' || s.kind === 'beating' || s.kind === 'ruin'));
  const by = plot && P(w, plot.owner);
  if (plot && isAlive(by)) { remember(w, pl.id, by.id, { kind: 'wound', act: 'plotted_murder', w: 20 }); return `${brief(d)} came back in a week and would not sit down. ${nm(by)} has been asking where you eat, which side of the street you walk on, and what time you go home.`; }
  const kin = w.schemes.find((s) => !s.done && s.kind === 'murder' && s.owner !== d.id && P(w, s.target)?.houseId === pl.houseId);
  const kb = kin && P(w, kin.owner), kt = kin && P(w, kin.target);
  if (kin && isAlive(kb) && kt) { remember(w, pl.id, kb.id, { kind: 'wound', act: 'plotted_murder', w: 14, victim: kt.id }); return `${brief(d)} rang from a booth. ${nm(kb)} has two men watching ${nm(kt)}'s street door, in shifts, with sandwiches.`; }
  if (inLife(d) && o !== undefined && d.outfitId !== o) {
    const s = w.schemes.find((q) => !q.done && P(w, q.owner)?.outfitId === d.outfitId && P(w, q.target)?.outfitId === o);
    const a = s && P(w, s.owner), b = s && P(w, s.target);
    if (a && b) return `${brief(d)} should not have told you and did. ${nm(a)} is working up to something with ${nm(b)}, and it will not be a card on his birthday.`;
    const g = w.outfits[d.outfitId!]?.grudges?.[o] ?? 0;
    return g > 25 ? `${brief(d)} says your name comes up at his table with the fruit and is still there with the coffee. Nobody has been given a job yet.` : `${brief(d)} says his people talk about parking, their feet, and the price of veal. Your outfit has not come up since the spring.`;
  }
  const t = openTroubles(w).find((q) => { const p = P(w, q.who); return !q.heard && !!p && p.hood === d.hood && p.id !== d.id && p.houseId !== pl.houseId && p.houseId !== d.houseId; });
  if (t) { t.heard = true; return `${brief(d)} came round with a bag of oranges and one piece of news. ${nm(P(w, t.who)!)} is in trouble. ${troubleLine(w, t)}`; }
  const near = Object.values(w.people).find((p) => isAlive(p) && p.hood === d.hood && p.tier === 'full' && p.id !== pl.id && p.id !== d.id && p.secrets.some((s) => !s.knownBy.includes(pl.id) && s.kind !== 'informant'));
  if (near) { const s = near.secrets.find((q) => !q.knownBy.includes(pl.id) && q.kind !== 'informant')!; s.knownBy.push(pl.id); return `${brief(d)} heard something through a wall. It is about ${nm(near)}, and it is on ${his(near)} page now, under what you know.`; }
  return rng.pick([
    `${brief(d)} sat on the stoop every night for a month and heard two marriages and a radio serial. Nobody said your name.`,
    `${brief(d)} kept ${his(d)} ears open and has nothing for you, and was sorry about it, and told you who is behind with the grocer instead.`,
  ]);
}

// ---------------------------------------------------------------- the list

export const SERVICES: ServiceDef[] = [
  {
    key: 'mend', takes: 'small',
    can: (x) => !!mendable(x),
    label: (x) => { const m = mendable(x), z = m && zOf(x.w, m.t); return z ? `For ${z.self && z.who.id !== x.pl.id ? `${yours(z)}, about ${troubleTopic(x.w, m!.t)}` : yours(z)}` : 'For your own house'; },
    hint: (x) => { const m = mendable(x); return m ? `${He(x.d)} ${m.way.able}.` : ''; },
    used: (x) => { const m = mendable(x), z = m && zOf(x.w, m.t); return z ? `saw to ${troubleTopic(x.w, m!.t)} for ${nm(x.pl)}` : 'helped at home'; },
    run: (c, x) => { const m = mendable(x); return m ? helpWith(c, x.d, m.t, m.way.key, { noDebt: true, debtor: x.pl }).text || `${brief(x.d)} saw to it.` : 'It had been settled already.'; },
  },
  {
    key: 'ears', takes: 'small',
    can: (x) => (!inLife(x.d) || x.d.outfitId !== x.pl.outfitId) && !POLICE.has(x.d.role),
    label: (x) => (inLife(x.d) ? `Ask what ${his(x.d)} people are saying` : `Have ${him(x.d)} keep ${his(x.d)} ears open`),
    hint: (x) => (inLife(x.d) ? `What ${x.w.outfits[x.d.outfitId!]?.name ?? 'his outfit'} is planning, as much as ${he(x.d)} knows of it.` : `A month on the stoop in ${x.w.hoods[x.d.hood]?.name ?? 'the neighbourhood'}: who is asking about you, and who on the block is in trouble.`),
    used: () => 'kept his ears open for a month',
    run: report,
  },
  {
    key: 'word', takes: 'small',
    can: (x) => { const o = oid(x); return o !== undefined && x.d.outfitId === o && chairs(x.d) && rankValue(x.d.rank) > rankValue(x.pl.rank); },
    label: (x) => (x.d.rank === 'boss' ? `Have ${him(x.d)} say your name at the table` : `Have ${him(x.d)} say your name upstairs`),
    hint: (x) => `Once, in the right room, when nobody has asked ${him(x.d)} to.`,
    used: (x) => `spoke up for ${nm(x.pl)} in front of the others`,
    run: (c, x) => {
      const b = P(x.w, x.o?.boss);
      x.pl.standing = Math.min(100, x.pl.standing + 4);
      if (isAlive(b) && b.id !== x.d.id) remember(c.w, b.id, x.pl.id, { kind: 'esteem', act: 'vouched', w: 9 });
      return x.d.rank === 'boss' ? `${brief(x.d)} put a hand on the back of your neck in front of eleven men and asked how your mother was. Three of them asked you the same thing before you got to the door.` : `${brief(x.d)} said your name upstairs between the soup and the fish. ${b ? `${first(b)} asked which one you were, and was told, and wrote nothing down, and nodded.` : 'Somebody nodded.'}`;
    },
  },
  {
    key: 'seen', takes: 'small',
    can: (x) => !inLife(x.d) && !POLICE.has(x.d.role) && x.d.standing >= 30 && x.d.standing > x.pl.standing + 6,
    label: (x) => `Be seen at lunch with ${him(x.d)}`,
    hint: () => 'The window table, on a Friday, for an hour and a half. People can draw their own conclusions.',
    used: (x) => `had lunch with ${nm(x.pl)} in the window of Delmonte's`,
    run: (c, x) => { x.pl.standing = Math.min(100, x.pl.standing + 3); void c; return `${titled({ p: x.d })} ate a chop in the window of Delmonte's and laughed at something you said, with ${his(x.d)} whole face. Four people you hardly know have rung to ask how you are keeping.`; },
  },
  {
    key: 'shop', takes: 'large',
    can: (x) => { const v = ownPlace(x); if (!v || oid(x) === undefined) return false; const t = turfOf(x.w, v.hood); return t && t.id !== oid(x) && atWar(x.w, t.id, oid(x)!) ? `${t.name} would burn it` : true; },
    label: (x) => `Bring ${ownPlace(x)?.name ?? 'his shop'} in with you`,
    hint: (x) => { const v = ownPlace(x), t = v && turfOf(x.w, v.hood); return `The envelope goes to your people and nobody has to lean on anybody. You look after the place yourself.${t && t.id !== oid(x) ? ` It is on ${t.name}'s street, and they will notice.` : ''}`; },
    hard: (x) => (has(x.d, 'honest') ? 14 : 0) + (has(x.d, 'proud') ? 6 : 0),
    used: (x) => `brought ${ownPlace(x)?.name ?? 'his shop'} in with ${x.o?.name ?? 'them'}`,
    run: (c, x) => {
      const v = ownPlace(x)!, o = x.o!;
      const t = turfOf(c.w, v.hood);
      claimVenue(c, v, o);
      v.manager = x.pl.id;
      if (t && t.id !== o.id) (t.grudges ??= {})[o.id] = (t.grudges[o.id] ?? 0) + 6;
      return `${brief(x.d)} hung the calendar with ${o.name}'s undertaker on it over the till at ${v.name}. That is all it takes on that street. The first envelope was four dollars over, to start things properly.`;
    },
  },
  {
    key: 'alibi', takes: 'large',
    can: (x) => { const q = dock(x); return !q || !ordinary(x) ? false : q.def.alibi ? 'somebody has sworn to it already' : true; },
    label: (x) => `Have ${him(x.d)} swear you were at ${his(x.d)} table`,
    hint: () => 'On the stand, with a hand on the Book. It takes something off your odds with the jury.',
    hard: (x) => (has(x.d, 'honest') ? 22 : 0) + (has(x.d, 'devout') ? 8 : 0),
    used: (x) => `swore that ${nm(x.pl)} had been at his table that night`,
    run: (c, x) => { dock(x)!.def.alibi = x.d.id; remember(c.w, x.pl.id, x.d.id, { kind: 'debt', act: 'gave_alibi', w: 14 }); return `${titled({ p: x.d })} has given a statement. You were at ${his(x.d)} table that night until one, you had two helpings of the rabbit, and you did not like the wine. ${He(x.d)} has put in the wine because ${he(x.d)} thinks it sounds true.`; },
  },
  {
    key: 'elsewhere', takes: 'small',
    can: (x) => ordinary(x) && !dock(x) && (x.pl.heat ?? 0) >= 18,
    label: (x) => `Have ${him(x.d)} tell the precinct you were with ${him(x.d)}`,
    hint: () => 'Not in court, only at the desk. The detectives lose interest in you for a while.',
    hard: (x) => (has(x.d, 'honest') ? 12 : 0),
    used: (x) => `told the precinct that ${nm(x.pl)} had been with him`,
    run: (c, x) => { addHeat(x.pl, -15); void c; return `${brief(x.d)} went down to the precinct in ${his(x.d)} Sunday coat and said you had been playing dominoes with ${him(x.d)} until midnight. They asked who won. ${He(x.d)} said ${he(x.d)} did, and got quite warm about it.`; },
  },
  {
    key: 'hide', takes: 'large',
    can: (x) => ordinary(x) && !!parcel(x),
    label: (x) => `Have ${him(x.d)} keep something under ${his(x.d)} floor`,
    hint: () => 'What the detectives are counting on finding. It goes somewhere they have no reason to look.',
    hard: (x) => (has(x.d, 'honest') ? 10 : 0),
    used: (x) => `kept a parcel under his floor for ${nm(x.pl)}`,
    run: (_c, x) => { const e = parcel(x)!; e.lost = true; e.what += ' (it was never found)'; return `It went under the floor of ${brief(x.d)}'s kitchen, behind the stove, with a sack of onions on top. When they came to you with the warrant they took the clock apart, and put it back together wrong.`; },
  },
  {
    key: 'bed', takes: 'large',
    can: (x) => (!ordinary(x) || isHiding(x.w, x.pl) || !((x.pl.heat ?? 0) >= 25 || (oid(x) !== undefined && warsOf(x.w, oid(x)!).length > 0) || Object.values(x.w.people).some((q) => q.vendetta?.target === x.pl.id && isAlive(q))) ? false : x.d.hood === x.pl.hood ? `${he(x.d)} lives on your own street` : true),
    label: (x) => `Sleep in ${his(x.d)} back room for two months`,
    hint: (x) => `In ${x.w.hoods[x.d.hood]?.name ?? 'another neighbourhood'}, where nobody would look for you. Hard to hit, and harder to arrest.`,
    used: (x) => `hid ${nm(x.pl)} in his back room for two months`,
    run: (c, x) => { x.pl.hiding = Math.max(x.pl.hiding ?? 0, c.w.day + 60); addHeat(x.pl, -12); return `A cot, a blanket with a railway's name on it, and a curtain instead of a door. ${CLERGY.has(x.d.role) ? 'The housekeeper steps round you in the morning and says excuse me.' : `${brief(x.d)}'s family step round you in the morning and say excuse me.`} You have eaten better there than you do at home, and you have told nobody that.`; },
  },
  {
    key: 'paper', takes: 'large',
    can: (x) => ['judge', 'prosecutor'].includes(x.d.role) || seatsOf(x.w).some((s) => s.kind === 'clerk' && s.holder === x.d.id) ? (sheet(x) ? true : false) : false,
    label: (x) => (x.d.role === 'judge' ? 'Have something thrown out' : 'Have a sheet of paper go astray'),
    hint: (x) => { const e = sheet(x); return e ? `${e.what.charAt(0).toUpperCase()}${e.what.slice(1)}. It is the worst thing they have.` : ''; },
    hard: (x) => (has(x.d, 'honest') ? 18 : 0),
    used: (x) => (x.d.role === 'judge' ? `ruled a piece of evidence out for ${nm(x.pl)}` : `lost a sheet of paper for ${nm(x.pl)}`),
    run: (_c, x) => { const e = sheet(x)!; const was = e.what; e.lost = true; e.what += x.d.role === 'judge' ? ' (ruled out)' : ' (gone astray)'; return x.d.role === 'judge' ? `Judge ${x.d.last} found something wrong with how they came by it, and read the reason aloud for eleven minutes, and nobody in the room followed it. They cannot use ${was}.` : `It was in the folder on Monday. On Tuesday the folder was in the other cabinet and it was not in the folder. ${brief(x.d)} has asked the cleaners to look. They will have to go on without ${was}.`; },
  },
  {
    key: 'coming', takes: 'small',
    can: (x) => (CITY.has(x.d.role) || ['editor', 'reporter', 'lawyer'].includes(x.d.role)) && oid(x) !== undefined,
    label: () => 'Ask what is coming',
    hint: (x) => (['editor', 'reporter'].includes(x.d.role) ? 'Papers hear about a case before the men in it do.' : 'Whether there is a folder downtown with your people\'s name on it.'),
    used: (x) => `told ${nm(x.pl)} what they were working on downtown`,
    run: (_c, x) => {
      const inv = unknownCase(x);
      const cd = (x.w.crackdowns ?? []).find((q) => !q.ended && !q.known);
      if (inv) { inv.knownBy.push(x.o!.id); const t = inv.targets.map((id) => P(x.w, id)).filter((p): p is Person => isAlive(p))[0]; return `There is a folder. It belongs to ${BUREAU[inv.agency]}, it has ${x.o!.name} on the tab${t ? `, and the first photograph in it is ${t.id === x.pl.id ? 'yours' : `of ${nm(t)}`}` : ''}. ${brief(x.d)} told you this while looking for ${his(x.d)} umbrella.`; }
      if (cd) { cd.known = true; return `${brief(x.d)} wrote four names on the back of a menu, let you read them, and put the menu in ${his(x.d)} pocket. They are the men working on ${cd.name}.`; }
      return `${brief(x.d)} looked, and looked again on Thursday. There is no folder with your people's name on it. There is one on a dentist, and you would not believe it.`;
    },
  },
  {
    key: 'inspector', takes: 'small',
    can: (x) => ['politician', 'wardheeler', 'official'].includes(x.d.role) && !!theirPlace(x),
    label: (x) => `Send an inspector to ${theirPlace(x)?.name ?? 'them'}`,
    hint: (x) => { const v = theirPlace(x); return `It belongs to ${x.w.outfits[v?.owner ?? -1]?.name ?? 'somebody else'}. Shut for three or four weeks over the wiring. They may work out who asked.`; },
    used: (x) => `had an inspector shut ${theirPlace(x)?.name ?? 'a place'} for ${nm(x.pl)}`,
    run: (c, x) => {
      const v = theirPlace(x)!; const t = x.w.outfits[v.owner!];
      v.closedUntil = c.w.day + c.rng.int(20, 32);
      const caught = c.rng.chance(0.3);
      if (caught && t) (t.grudges ??= {})[x.o!.id] = (t.grudges[x.o!.id] ?? 0) + 9;
      return `Two men with torches went through ${v.name} on a Friday night, at the busiest time, and found that the wiring was a danger to the public. The public was asked to leave.${caught ? ` ${t.name.replace(/^the /, 'The ')} had it out of the inspector whose idea it was.` : ' It is being put down to bad luck.'}`;
    },
  },
  {
    key: 'stoppage', takes: 'large',
    can: (x) => x.d.role === 'unionman' && !!theirPlace(x, DOCKS),
    label: (x) => `Call the men out at ${theirPlace(x, DOCKS)?.name ?? 'their pier'}`,
    hint: (x) => `Three weeks with nothing moving, over a matter of gloves. It belongs to ${x.w.outfits[theirPlace(x, DOCKS)?.owner ?? -1]?.name ?? 'somebody else'}.`,
    used: (x) => `called the men out at ${theirPlace(x, DOCKS)?.name ?? 'a pier'} for ${nm(x.pl)}`,
    run: (c, x) => {
      const v = theirPlace(x, DOCKS)!, t = x.w.outfits[v.owner!];
      v.closedUntil = c.w.day + c.rng.int(18, 28);
      if (t) (t.grudges ??= {})[x.o!.id] = (t.grudges[x.o!.id] ?? 0) + (c.rng.chance(0.5) ? 8 : 0);
      return `They came out at ${v.name} at eight o'clock over the gloves. There has never been a question about the gloves before. Forty trucks are standing in the street, and one of them is full of fish.`;
    },
  },
  {
    key: 'story', takes: 'small',
    can: (x) => ['editor', 'reporter'].includes(x.d.role),
    label: (x) => ((x.pl.heat ?? 0) >= 8 || (x.w.law?.outrage ?? 0) >= 12 ? 'Keep your name out of the paper' : 'A kind word in the paper'),
    hint: (x) => ((x.pl.heat ?? 0) >= 8 || (x.w.law?.outrage ?? 0) >= 12 ? 'Something else on page one for a couple of weeks. The precinct reads what everybody reads.' : 'A paragraph about the orphans\' picnic, and who paid for the ice cream.'),
    used: (x) => `was careful what he printed about ${nm(x.pl)}`,
    run: (c, x) => {
      if ((x.pl.heat ?? 0) >= 8 || (x.w.law?.outrage ?? 0) >= 12) { addHeat(x.pl, -10); if (x.o) x.o.heat = Math.max(0, (x.o.heat ?? 0) - 6); addOutrage(c.w, -7); return `A lion got out of a circus wagon in Ashgrove and was on page one for nine days. You were going to be on page one. ${brief(x.d)} says ${he(x.d)} did not have to do anything about the lion, only be enthusiastic.`; }
      x.pl.rep.generosity = Math.min(100, x.pl.rep.generosity + 4); x.pl.standing = Math.min(100, x.pl.standing + 2);
      return `You are on page twelve with a scoop in your hand and somebody else's child on your arm. ${brief(x.d)} has you down as a businessman.`;
    },
  },
  {
    key: 'pulpit', takes: 'small',
    can: (x) => CLERGY.has(x.d.role),
    label: () => 'A word from the pulpit',
    hint: (x) => `${x.w.hoods[x.d.hood]?.name ?? 'The parish'} will hear who paid for the boiler.`,
    used: (x) => `thanked ${nm(x.pl)} from the pulpit`,
    run: (c, x) => { moveSentiment(c.w, x.d.hood, oid(x), 5, 0); x.pl.rep.honour = Math.min(100, x.pl.rep.honour + 3); x.pl.rep.generosity = Math.min(100, x.pl.rep.generosity + 2); return `Between the banns and the bingo ${x.d.role === 'bishop' ? 'the Bishop' : `Father ${x.d.last}`} thanked you by name for the boiler. Three hundred people turned round to look, and your mother's friends have moved you up a pew.`; },
  },
  {
    key: 'peace', takes: 'large',
    can: (x) => (CLERGY.has(x.d.role) || x.d.standing >= 45) && !!foe(x),
    label: (x) => { const q = foe(x); return `Make your peace with ${q ? nm(q) : 'him'}`; },
    hint: (x) => { const q = foe(x); return `${q ? nm(q) : 'He'} has something against you. ${He(x.d)} will put the two of you in one room.`; },
    used: (x) => { const q = foe(x); return `made peace between ${nm(x.pl)} and ${q ? nm(q) : 'a man who hated him'}`; },
    run: (c, x) => {
      const q = foe(x)!;
      if (c.rng.chance(has(q, 'vindictive') ? 0.45 : 0.85)) { reconcile(c, x.pl, q, `in a room ${titled({ p: x.d })} found for it`); return `${nm(q)} came, and sat down, and kept ${his(q)} coat on for the first half hour. ${brief(x.d)} did the talking. You shook hands at the end of it, and ${first(q)} took the coat off to do it.`; }
      return `${nm(q)} sent a boy to say that ${he(q)} would not be coming. ${brief(x.d)} waited with you until ten, out of politeness, and ate all the biscuits.`;
    },
  },
  {
    key: 'yard', takes: 'small',
    can: (x) => { if (!['warden', 'guard'].includes(x.d.role)) return false; return !!oursInside(x); },
    label: (x) => { const p = oursInside(x); return `Have ${p ? nm(p) : 'one of yours'} looked after`; },
    hint: () => 'A better tier, a job indoors, and nobody goes through the parcels.',
    used: (x) => { const p = oursInside(x); return `looked after ${p ? nm(p) : 'a man'} inside`; },
    run: (_c, x) => { const p = oursInside(x)!; if (p.inside) p.inside.juice = Math.min(100, p.inside.juice + 18); p.health = Math.min(100, p.health + 15); return `${nm(p)} is in the library now, stamping books. The last man who had that job asked for it for eleven years.`; },
  },
  {
    key: 'truce', takes: 'large',
    can: (x) => { const t = theirBoss(x); if (!t) return false; const war = atWar(x.w, t.id, oid(x)!); if (!war) return (t.grudges?.[oid(x)!] ?? 0) >= 8; return chairs(x.pl) && x.pl.rank !== 'capo' ? true : 'you do not speak for your outfit'; },
    label: (x) => (atWar(x.w, theirBoss(x)?.id ?? -1, oid(x) ?? -2) ? `Have ${him(x.d)} come to the table` : `Have ${him(x.d)} let it go`),
    hint: (x) => (atWar(x.w, theirBoss(x)?.id ?? -1, oid(x) ?? -2) ? 'The war stops, on whatever terms the two of you have earned.' : `What ${theirBoss(x)?.name ?? 'his outfit'} has against ${x.o?.name ?? 'yours'}, most of it, dropped.`),
    used: (x) => (atWar(x.w, theirBoss(x)?.id ?? -1, oid(x) ?? -2) ? `came to the table because of ${nm(x.pl)}` : `let an old quarrel go for ${nm(x.pl)}`),
    run: (c, x) => {
      const t = theirBoss(x)!, war = atWar(c.w, t.id, oid(x)!);
      if (war) { const terms = sitDown(c, war, `${titled({ p: x.d })} owed ${nm(x.pl)} something, and this is what it bought.`); return `${titled({ p: x.d })} came with one man and no hat. The terms: ${terms}.`; }
      (t.grudges ??= {})[oid(x)!] = (t.grudges[oid(x)!] ?? 0) * 0.3;
      return `${titled({ p: x.d })} listened with ${his(x.d)} eyes shut, and said that ${he(x.d)} had forgotten what it was about. ${He(x.d)} had not. ${He(x.d)} told you the date.`;
    },
  },
  {
    key: 'pull_in', takes: 'small',
    can: (x) => { const p = hand(x); return !p || oid(x) === undefined ? false : true; },
    label: (x) => { const p = hand(x); return `Put ${!p || p.id === x.d.id ? him(x.d) : kinWord(x.w, x.d, p) ? `${his(x.d)} ${kinWord(x.w, x.d, p)} ${first(p)}` : nm(p)} to work for you`; },
    hint: (x) => { const p = hand(x); return p && p.id !== x.d.id ? `${first(p)} works for you off the books, and nobody can connect the two of you. ${brief(x.d)} will not thank you for it.` : `Off the books. Nobody can connect the two of you, until ${he(x.d)} is caught.`; },
    hard: (x) => (hand(x)?.id === x.d.id ? 6 : 14),
    used: (x) => { const p = hand(x); return p && p.id !== x.d.id ? `sent ${nm(p)} to work for ${nm(x.pl)}` : `went to work for ${nm(x.pl)}, off the books`; },
    run: (c, x) => { const p = hand(x); return p ? pullIn(c, x.pl, p, 'debt', x.d) : 'There was nobody to send.'; },
  },
  {
    key: 'introduce', takes: 'small',
    can: (x) => !!guest(x),
    label: (x) => { const h = guest(x); return h ? `Meet ${nm(h)}` : 'Ask for an introduction'; },
    hint: (x) => { const h = guest(x); if (!h) return ''; const s = seatsOf(x.w).find((q) => q.holder === h.id); return `${s ? `${s.title}. ` : ''}${He(x.d)} ${h.houseId === x.d.houseId ? 'is family' : `knows ${him(h)} to talk to`}, and will say you are a friend.`; },
    used: (x) => { const h = guest(x); return `introduced ${nm(x.pl)} to ${h ? nm(h) : 'somebody useful'}`; },
    run: (c, x) => { const h = guest(x)!; remember(c.w, h.id, x.pl.id, { kind: 'bond', act: 'introduced', w: 12 }); remember(c.w, h.id, x.pl.id, { kind: 'esteem', act: 'introduced', w: 6 }); return `${brief(x.d)} took you to a christening where ${nm(h)} was a guest and said you were a friend of the family. ${nm(h)} has a dry handshake and asked what line you were in, and laughed at the answer.`; },
  },
  // the three things any policeman who owes him could do for a man with no outfit behind him
  {
    key: 'blind', takes: 'small',
    can: (x) => POLICE.has(x.d.role) && ((x.w.hoodState[x.pl.hood]?.heat ?? 0) >= 12 || (x.pl.heat ?? 0) >= 10),
    label: (x) => `Have ${him(x.d)} look the other way for a month`,
    hint: (x) => `The beat in ${x.w.hoods[x.pl.hood]?.name ?? 'your neighbourhood'} goes quiet, and nobody writes your name down.`,
    used: (x) => `looked the other way for ${nm(x.pl)}`,
    run: (c, x) => { hoodHeat(c.w, x.pl.hood, -16); addHeat(x.pl, -10); return `${brief(x.d)} has taken a great interest in a church bazaar on the far side of the precinct. ${He(x.d)} is there every night. ${He(x.d)} has won a lamp.`; },
  },
  {
    key: 'let_go', takes: 'large',
    can: (x) => POLICE.has(x.d.role) && !!oursHeld(x),
    label: (x) => { const p = oursHeld(x); return `Have ${p ? nm(p) : 'one of yours'} let go`; },
    hint: () => 'A form nobody signed, and a side door.',
    used: (x) => { const p = oursHeld(x); return `let ${p ? nm(p) : 'a man'} walk out`; },
    run: (_c, x) => { const p = oursHeld(x)!; p.prisonUntil = undefined; return `It turned out that nobody had signed the form. ${nm(p)} was let out by the side door with ${his(p)} belt in ${his(p)} hand, and got on the wrong bus out of pure nerves.`; },
  },
  {
    key: 'lost_file', takes: 'large',
    can: (x) => POLICE.has(x.d.role) && !!sheet(x),
    label: () => 'Have something go missing',
    hint: (x) => { const e = sheet(x); return e ? `${e.what.charAt(0).toUpperCase()}${e.what.slice(1)}. The property room is damp, and things get moved.` : ''; },
    used: (x) => `lost something for ${nm(x.pl)}`,
    run: (_c, x) => { const e = sheet(x)!; const was = e.what; e.lost = true; e.what += ' (went missing from the property room)'; return `${brief(x.d)} signed the property book, went down, and came up again with a sandwich. They have not got ${was} any more.`; },
  },
  {
    key: 'money', takes: 'small',
    can: (x) => (isLawman(x.w, x.d) || inHand(x) < 20 ? (isLawman(x.w, x.d) ? false : `${he(x.d)} has not got it`) : true),
    label: (x) => `Take it in cash (${money(Math.max(0, inHand(x)))})`,
    hint: (x) => (inHand(x) < worth(x.w, x.f) ? `It is worth ${money(worth(x.w, x.f))}. That is what ${he(x.d)} has.` : 'What it is worth, and the two of you are square.'),
    used: (x) => `settled up in cash, ${money(inHand(x))}`,
    run: (c, x) => {
      const n = inHand(x), short = n < worth(x.w, x.f);
      x.d.wealth -= n; x.pl.wealth += n;
      (c.w.ledger ??= []).push({ day: c.w.day, line: `${titled({ p: x.d })}, settling up`, amount: n });
      return short ? `${brief(x.d)} put ${money(n)} on the table in ones and fives and a sock of quarters, and asked if you wanted to count the quarters.` : `${brief(x.d)} paid the ${money(n)} in an envelope that had been used before, with the old name crossed out. ${He(x.d)} stayed for one drink and was easier company than ${he(x.d)} has been in years.`;
    },
  },
  {
    key: 'forgive', takes: 'small',
    can: () => true,
    label: (x) => `Tell ${him(x.d)} it is forgotten`,
    hint: (x) => `The page comes out of the book. ${He(x.d)} will think better of you than ${he(x.d)} did while ${he(x.d)} owed you.`,
    used: () => 'was told to forget it',
    run: (c, x) => {
      const n = x.f.size === 'small' ? 10 : x.f.size === 'large' ? 20 : 30;
      remember(c.w, x.d.id, x.pl.id, { kind: 'bond', act: 'forgave_debt', w: n });
      remember(c.w, x.d.id, x.pl.id, { kind: 'esteem', act: 'forgave_debt', w: n / 2 });
      x.pl.rep.generosity = Math.min(100, x.pl.rep.generosity + 3);
      return `You told ${brief(x.d)} there was nothing owing. ${He(x.d)} asked what you wanted instead. You said nothing, and ${he(x.d)} waited, and you said it again. ${He(x.d)} has told ${closeKin(c.w, x.d).some(isAlive) ? `${his(x.d)} whole family` : 'the whole bar'}, and they do not believe it either.`;
    },
  },
];
const BY_KEY = new Map(SERVICES.map((s) => [s.key, s]));

// ---------------------------------------------------------------- asking

/** The debts this person can call in from that one today, the smallest first. A man collects his own; his house does when he is dead. */
export function callable(w: World, creditor: Person, debtor: Person): Favour[] {
  return favoursOwedTo(w, creditor.houseId).filter((f) => collects(w, creditor, f) && holderOf(w, f.debtor, f.debtorHouse)?.id === debtor.id).sort((a, b) => FAVOUR_WEIGHT[a.size] - FAVOUR_WEIGHT[b.size]);
}
/** The debt a service would be paid out of: the smallest that covers it, or the biggest there is. */
const outOf = (fs: Favour[], takes: FavourSize) => fs.find((f) => FAVOUR_WEIGHT[f.size] >= FAVOUR_WEIGHT[takes]) ?? fs[fs.length - 1];
const sxOf = (w: World, pl: Person, d: Person, f: Favour): Sx => ({ w, pl, d, f, o: pl.outfitId !== null ? w.outfits[pl.outfitId] : undefined });
/** What it costs him: the size of the thing, and what he is. */
const costOf = (s: ServiceDef, x: Sx) => (s.key === 'forgive' ? -60 : ({ small: 10, large: 25, life: 48 } as const)[s.takes] + (s.hard?.(x) ?? 0));

/** How one service stands between two people. Undefined when it is not something this man could do. */
export function serviceFor(w: World, pl: Person, d: Person, s: ServiceDef, fs = callable(w, pl, d)): Service | undefined {
  if (!fs.length || !isAlive(d)) return undefined;
  if (POLICE.has(d.role) && badges(w) && s.key !== 'forgive') return undefined;
  const f = outOf(fs, s.takes);
  const x = sxOf(w, pl, d, f);
  const inside = isInside(w, d);
  if (inside && s.key !== 'forgive' && s.key !== 'money') return undefined;
  const can = s.can(x);
  if (can === false) return undefined;
  const block = typeof can === 'string' ? notYourCapo(pl.rank, can) : FAVOUR_WEIGHT[f.size] < FAVOUR_WEIGHT[s.takes] ? `it is more than ${he(d)} owes you` : undefined;
  return { key: s.key, label: s.label(x), hint: s.hint(x), block, odds: s.key === 'forgive' ? undefined : callOdds(w, f, d, pl, costOf(s, x)), favour: f, takes: s.takes };
}

/** What this person could do for the player, who is owed by him: ready to show, the ones out of reach with the reason why. */
export function whatCanHeDo(w: World, d: Person): Service[] {
  const pl = w.people[w.player.charId];
  if (!isAlive(pl)) return [];
  const fs = callable(w, pl, d);
  if (!fs.length) return [];
  const out = SERVICES.map((s) => serviceFor(w, pl, d, s, fs)).filter((s): s is Service => !!s);
  const cops = POLICE.has(d.role) ? badges(w) : undefined;
  if (cops) for (const s of cops.list(w, d)) out.unshift({ ...s, favour: fs[fs.length - 1], takes: 'small' });
  return out;
}

/** The debt is called in for this. `yes` when the dice have been rolled already. */
export function callFor(c: Ctx, pl: Person, d: Person, key: string, yes?: boolean): { good: boolean; text: string } {
  const { w, rng } = c;
  const fs = callable(w, pl, d);
  const cop = POLICE.has(d.role) && key !== 'forgive' ? badges(w) : undefined;
  const s = cop ? undefined : BY_KEY.get(key);
  if (!fs.length || (!s && !cop)) return { good: false, text: `${brief(d)} does not owe you anything just now.` };
  const f = s ? outOf(fs, s.takes) : fs[fs.length - 1];
  const x = sxOf(w, pl, d, f);
  if (s && s.can(x) !== true) return { good: false, text: 'It is too late for that.' };
  // a policeman pays what he owes: what is too much for the debt is blocked, with the reason, before it comes to this
  const good = yes ?? (key === 'forgive' || !s || rng.chance(callOdds(w, f, d, pl, costOf(s, x))));
  if (!good) { settleFavour(c, f, false, d, pl); return { good, text: refusal(c, d) }; }
  const at = cop?.list(w, d).find((q) => q.key === key);
  if (at?.block) return { good: false, text: at.block };
  const used = s ? s.used(x) : at?.used ?? at?.label.toLowerCase();
  if (key === 'forgive') { f.status = 'paid'; f.closed = w.day; f.used = used; return { good, text: s!.run(c, x) }; }
  settleFavour(c, f, true, d, pl, used);
  return { good, text: s ? s.run(c, x) : cop!.run(c, d, key) };
}

const refusal = (c: Ctx, d: Person) => c.rng.pick([
  `${brief(d)} said ${he(d)} could not do it. ${He(d)} had three reasons, and two of them were the same reason. What ${he(d)} owed you is in the book as refused, and people do ask to see the book.`,
  `${brief(d)} let the telephone ring. You could hear it from the street. By the end of the week it was known that ${he(d)} had owed you and had not paid.`,
  `"Not that," ${brief(d)} said. "Anything else." You asked what else. ${He(d)} said not that either.`,
]);

// ---------------------------------------------------------------- the city spends what it is owed

/** What an AI would spend a debt on this month: something he needs and this man can do. Undefined when he would rather keep it. */
export function needOf(c: Ctx, p: Person, d: Person, f: Favour): { used: string; cost: number; run: () => void } | undefined {
  const { w } = c;
  const x = sxOf(w, p, d, f);
  const small = f.size === 'small';
  const lawman = isLawman(w, d);
  if (!lawman && ordinary(x) && inLife(p) && (p.heat ?? 0) >= 30) return { used: `told the precinct that ${nm(p)} had been with him`, cost: 10, run: () => addHeat(p, -15) };
  if (inLife(p) && p.outfitId === d.outfitId && chairs(d) && rankValue(d.rank) > rankValue(p.rank) && p.standing < 60) return { used: `spoke up for ${nm(p)} in front of the others`, cost: 10, run: () => { p.standing = Math.min(100, p.standing + 3); } };
  if (!small && inLife(p) && p.outfitId !== null && ['judge', 'prosecutor'].includes(d.role)) { const e = sheet(x); if (e) return { used: `lost a sheet of paper for ${nm(p)}`, cost: 25, run: () => { e.lost = true; e.what += ' (gone astray)'; } }; }
  if (!lawman && p.wealth < 120 && d.wealth > 60) { const n = Math.min(worth(w, f), Math.floor((d.wealth * 0.5) / 5) * 5); if (n >= 20) return { used: `settled up in cash, ${money(n)}`, cost: 10, run: () => { d.wealth -= n; p.wealth += n; } }; }
  if (!inLife(d) && !lawman && d.standing >= 30 && d.standing > p.standing + 10 && (p.ambition.kind === 'rise' || p.ambition.kind === 'chair')) return { used: `had lunch with ${nm(p)} where people could see them`, cost: 10, run: () => { p.standing = Math.min(100, p.standing + 2); } };
  return undefined;
}
