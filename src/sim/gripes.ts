// What a capo has against the house that is about business and not about blood: the cut, a crew that has outgrown the family,
// somebody else's war, drugs, and men left inside. Each is a level from 0 to 100 on the man himself (`Person.gripes`). Every month
// the level creeps toward what the facts deserve and falls faster than it rose, so a grievance takes most of a year to become
// one and goes away when the thing is put right. A loyal man feels all of it less. `strainOf` (schism.ts) reads the worst two.
// What can be done about each is `fixesFor` and `doFix`, and everybody uses them: the player on the Family page or by letter
// (gripeletters.ts), and every other boss once a month. This file writes only small slights and esteem: it must not feed murders.
import { anew } from './again';
import { YEAR, yearOf } from './calendar';
import { fillSeat, members } from './outfits';
import { infl } from './kit';
import { Cap, first, He, he, him, his, nm, numberWord, theirs } from './text';
import type { GripeKey, Outfit, Person, Venue, War, World } from './types';
import { chron, feel, has, hatred, isAlive, isInside, loyalty, P, remember, skill, type Ctx } from './world';
import { isA } from './data/rackets';

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const cash$ = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
const pct = (n: number) => `${Math.round(n * 100)}%`;
export const GRIPES: GripeKey[] = ['cut', 'outgrown', 'war', 'drugs', 'inside'];

/** Bound at startup (see gripeletters.ts), so this file does not have to import the letters. */
export const gripeHooks: { raise?: (c: Ctx, kind: string, ctx: Record<string, string | number>) => void } = {};

/** Where a level starts to be talked about, where it is brought to the boss, and where it is bad. */
export const HEARD = 10, ASKS = 20, BAD = 32;
export const gripeWord = (n: number): string => (n < ASKS ? 'grumbling' : n < BAD ? 'sore' : 'bitter');

// ---------------------------------------------------------------- the facts

/** What a crew pays the house: the house's rate, or a lighter one the boss has given that capo. */
export const rateOf = (o: Outfit, capo: number | undefined): number => Math.min(o.kickup, (capo !== undefined ? o.rates?.[capo] : undefined) ?? 1);

interface Crew { men: Person[]; places: Venue[]; earned: number }
/** Every capo's crew and places in one pass, for the sums below. */
export function crewsOf(w: World, o: Outfit): Map<number, Crew> {
  const out = new Map<number, Crew>();
  const m = members(w, o);
  for (const k of m) if (k.rank === 'capo') out.set(k.id, { men: [], places: [], earned: 0 });
  for (const p of m) if (p.capo !== undefined && (p.rank === 'soldier' || p.rank === 'associate')) out.get(p.capo)?.men.push(p);
  for (const v of w.venues) {
    if (v.owner !== o.id || v.manager === undefined) continue;
    const g = out.get(v.manager) ?? out.get(w.people[v.manager]?.capo ?? -1);
    if (g) { g.places.push(v); g.earned += v.earned ?? 0; }
  }
  return out;
}

/** A man of the crew died in a war: who paid for it is kept on the war. */
export function lostMan(war: War, dead: Person) {
  if (dead.capo === undefined || (dead.rank !== 'soldier' && dead.rank !== 'associate') || (dead.outfitId !== war.a && dead.outfitId !== war.b)) return;
  const x = ((war.cost ??= {})[dead.capo] ??= { men: 0, places: 0 });
  x.men++;
}
/** A place was taken by the other side of a war. Called while its manager is still written on it. */
export function lostPlace(w: World, v: Venue, from: number | undefined, to: number) {
  const mg = P(w, v.manager), capo = mg?.rank === 'capo' ? mg.id : mg?.capo;
  if (from === undefined || capo === undefined) return;
  const war = w.wars.find((x) => !x.ended && ((x.a === from && x.b === to) || (x.b === from && x.a === to)));
  if (war) ((war.cost ??= {})[capo] ??= { men: 0, places: 0 }).places++;
}
/** What the wars of the last two years have cost a capo and nobody has made good. */
export function warBill(w: World, o: Outfit, k: Person): { men: number; places: number; war?: War } {
  let men = 0, places = 0, war: War | undefined;
  for (const x of w.wars) {
    if ((x.a !== o.id && x.b !== o.id) || (x.ended !== undefined && w.day - x.ended > 2 * YEAR)) continue;
    const c = x.cost?.[k.id];
    if (!c) continue;
    men += c.men; places += c.places; war = x;
  }
  return { men, places, war };
}
/** Is it his quarrel too? A man who hates the other side's boss, or has sworn to kill one of them, does not count what it costs. */
function hisWar(w: World, o: Outfit, war: War, k: Person): boolean {
  const them = w.outfits[war.a === o.id ? war.b : war.a];
  return (them?.boss !== undefined && hatred(w, k.id, them.boss) >= 30) || (k.vendetta !== undefined && w.people[k.vendetta.target]?.outfitId === them?.id);
}

/** Which side of the drug question a capo is on: money, or the old rules. */
export function drugSide(w: World, k: Person): { wants: number; hates: number } {
  const age = (w.day - k.born) / YEAR;
  const old = (has(k, 'oldschool') ? 32 : 0) + (has(k, 'devout') ? 18 : 0) + (age >= 60 ? 8 : 0);
  const young = old >= 14 ? 0 : ((has(k, 'greedy') ? 28 : 0) + (k.ambition.kind === 'wealth' ? 20 : 0) + (has(k, 'climber') || has(k, 'ambitious') ? 10 : 0)) * (age > 55 ? 0.5 : 1);
  return { wants: young, hates: old >= 14 ? old : 0 };
}
const looksAway = (o: Outfit, id: number) => !!o.away?.includes(id);
const deals = (w: World, o: Outfit) => o.narcotics && w.venues.some((v) => v.owner === o.id && isA(v.racket, 'drugs'));

/** What the facts deserve today, before a man's loyalty takes the edge off. */
export function due(w: World, o: Outfit, k: Person, key: GripeKey, crews: Map<number, Crew>, others: number): number {
  if ((k.eased?.[key] ?? 0) > w.day) return 0;
  const g = crews.get(k.id);
  if (!g) return 0;
  const all = [...crews.values()], n = members(w, o).length;
  switch (key) {
    case 'cut': {
      if (g.earned <= 0) return 0;
      const mean = all.reduce((a, x) => a + x.earned, 0) / all.length, rate = rateOf(o, k.id);
      // the more he brings in the more of it he sees go up the stairs, and a man who pays more than the one beside him counts it twice
      const envy = Object.entries(o.rates ?? {}).some(([id, r]) => Number(id) !== k.id && crews.has(Number(id)) && r <= rate - 0.04) ? 7 : 0;
      return Math.max(0, (rate - 0.28) * 260 * clamp(g.earned / Math.max(1, mean), 0.35, 1.6) + (rate > 0.2 ? envy : 0)) * (has(k, 'greedy') ? 1.35 : has(k, 'generous') || has(k, 'humble') ? 0.6 : 1);
    }
    case 'outgrown': {
      const boss = P(w, o.boss);
      const own = Math.max(0, g.men.length - 6) * 2.8 + Math.max(0, g.places.length - 3) * 3.4;
      const want = has(k, 'ambitious') || has(k, 'climber') || has(k, 'proud') || k.ambition.kind === 'chair' || k.ambition.kind === 'rise' ? 1.35 : has(k, 'humble') || k.ambition.kind === 'peace' ? 0.3 : 0.9;
      return Math.min(46, own) * want * clamp(k.standing / Math.max(30, boss?.standing ?? 60), 0.6, 1.2) * clamp(0.6 + n / 100, 0.6, 1.25);
    }
    case 'war': {
      const b = warBill(w, o, k);
      let s = b.men * 14 + b.places * 8;
      const on = w.wars.find((x) => !x.ended && (x.a === o.id || x.b === o.id));
      if (on?.fronts?.some((f) => !f.ended && (f.hood === k.hood || g.places.some((v) => v.hood === f.hood)))) s += 9;   // it is being fought on his doorstep
      const war = b.war ?? on;
      return war && hisWar(w, o, war, k) ? s * 0.35 : s;
    }
    case 'drugs': {
      if (yearOf(w.day) < 1950) return 0;
      const s = drugSide(w, k);
      if (o.narcotics) return deals(w, o) ? s.hates : s.hates * 0.4;
      // a ban is easier to live with while nobody else is getting rich, and harder when the man at the next table is let off it
      if (looksAway(o, k.id)) return 0;
      return s.wants * clamp(0.5 + others * 0.12, 0.5, 1.25) + (o.away?.length ? (s.wants ? 8 : s.hates * 0.5) : 0);
    }
    case 'inside': {
      const men = g.men.filter((x) => isInside(w, x)).length;
      return men && o.unpaid !== undefined && w.day - o.unpaid < 60 ? men * 16 : 0;
    }
  }
}

/** How much of it he lets himself feel: a man who loves the boss puts up with a good deal. */
const feels = (w: World, k: Person, boss: Person) => clamp((78 - loyalty(w, k.id, boss.id)) / 50, 0.12, 1.1) * (k.ambition.kind === 'peace' ? 0.7 : 1);

/** His gripes, worst first, with the ones nobody would hear about left out. */
export function gripesOf(k: Person): { key: GripeKey; n: number }[] {
  return GRIPES.map((key) => ({ key, n: k.gripes?.[key] ?? 0 })).filter((x) => x.n >= HEARD).sort((a, b) => b.n - a.n);
}

/** In a few words, to go after "over": what it is about. */
export function gripeWhy(w: World, o: Outfit, k: Person, key: GripeKey): string {
  switch (key) {
    case 'cut': return 'the size of the cut';
    case 'outgrown': return `how big ${his(k)} crew has got`;
    case 'war': { const x = warBill(w, o, k).war ?? w.wars.find((q) => !q.ended && (q.a === o.id || q.b === o.id)); const them = x && w.outfits[x.a === o.id ? x.b : x.a]; return them ? `what the war with ${them.name} has cost` : 'what the war cost'; }
    case 'drugs': return drugSide(w, k).hates ? 'drug money in the house' : 'drug money that goes to everybody else';
    case 'inside': return 'men inside and nobody paying their wives';
  }
}

/** The same with the numbers in, for the boss who asks. */
export function gripeLine(w: World, o: Outfit, k: Person, key: GripeKey): string {
  const g = crewsOf(w, o).get(k.id), H = He(k);
  if (!g) return '';
  switch (key) {
    case 'cut': {
      const r = rateOf(o, k.id), low = Object.entries(o.rates ?? {}).find(([id, x]) => Number(id) !== k.id && x <= r - 0.04 && isAlive(P(w, Number(id))));
      return `${his(k).replace(/^h/, 'H')} places brought in ${cash$(g.earned)} last month, and the house took ${pct(r)} of it off the top.${low ? ` ${nm(w.people[Number(low[0])])} pays ${pct(low[1])}, and ${he(k)} knows it.` : ''}`;
    }
    case 'outgrown': return `${H} has ${g.men.length === 1 ? 'one man' : `${numberWord(g.men.length)} men`} and ${g.places.length === 1 ? 'one place' : `${numberWord(g.places.length)} places`}. ${['Outfits have started with less.', 'There are bosses in this city with fewer.', `${H} can remember when it was two men and a card table.`][k.id % 3]}`;
    case 'war': {
      const b = warBill(w, o, k);
      const lost = [b.men ? (b.men === 1 ? 'a man' : `${numberWord(b.men)} men`) : '', b.places ? (b.places === 1 ? 'a place' : `${numberWord(b.places)} places`) : ''].filter(Boolean).join(' and ');
      return lost ? `${H} has lost ${lost} to it, and nobody asked ${him(k)} before it started.` : `It is being fought outside ${his(k)} own front door.`;
    }
    case 'drugs': return drugSide(w, k).hates ? (o.narcotics ? `${H} was brought up to believe there was one thing this house didn't touch.` : `Somebody in the house is dealing, and ${he(k)} has been told ${he(k)} imagined it.`)
      : o.away?.length ? `Another crew is dealing and nobody says a word. ${H} asked, and was told there is a rule.` : `Other outfits are getting rich on it. ${H} has been told to be proud of the rule.`;
    case 'inside': { const n = g.men.filter((x) => isInside(w, x)).length; return !n ? `There have been men of ${theirs(k)} inside, and nobody sent their wives a thing.` : `${n === 1 ? 'One' : numberWord(n).replace(/^./, (m) => m.toUpperCase())} of ${his(k)} men ${n === 1 ? 'is' : 'are'} inside, and the envelopes to the ${n === 1 ? 'wife' : 'wives'} have stopped.`; }
  }
}

// ---------------------------------------------------------------- what can be done about it

export type FixKey = 'rate' | 'lower' | 'place' | 'up' | 'trim' | 'say' | 'blood' | 'allow' | 'away' | 'forbid' | 'stop' | 'care' | 'no';
export interface Fix { key: FixKey; label: string; hint: string; cost?: number; bar?: string }

const seatOpen = (w: World, o: Outfit): 'underboss' | 'consigliere' | undefined => {
  const m = members(w, o);
  return !m.some((p) => p.rank === 'underboss') ? 'underboss' : !m.some((p) => p.rank === 'consigliere') ? 'consigliere' : undefined;
};
const round5 = (n: number) => Math.round(n / 5) * 5;
/** What it costs to make good what a war took off him: so much a man for the families, less for a place. */
export const bloodPrice = (w: World, o: Outfit, k: Person) => { const b = warBill(w, o, k); return round5(infl(w) * Math.max(300, b.men * 500 + b.places * 300)); };
export const carePrice = (w: World, o: Outfit, k: Person) => round5(infl(w) * 350 * Math.max(1, crewsOf(w, o).get(k.id)?.men.filter((x) => isInside(w, x)).length ?? 1));
/** A place the boss could hand him: one nobody minds, or that the boss or somebody with no crew is minding. Never the player's own. */
function spare(w: World, o: Outfit): Venue | undefined {
  return w.venues.filter((v) => { if (v.owner !== o.id || !v.racket) return false; const g = P(w, v.manager); return !g || g.id === o.boss || (g.capo === undefined && g.rank !== 'capo'); }).sort((a, b) => (b.earned ?? 0) - (a.earned ?? 0) || a.id - b.id)[0];
}
/** The smallest other crew, to give men to. */
function smallest(w: World, o: Outfit, k: Person, crews: Map<number, Crew>): Person | undefined {
  return [...crews].filter(([id]) => id !== k.id && id !== w.player.charId && !isInside(w, w.people[id])).sort((a, b) => a[1].men.length - b[1].men.length || a[0] - b[0]).map(([id]) => w.people[id])[0];
}
const movable = (w: World, k: Person, g?: Crew) => (g?.men ?? []).filter((x) => x.id !== w.player.charId && x.houseId !== k.houseId && !x.pledge && !isInside(w, x)).sort((a, b) => loyalty(w, a.id, k.id) - loyalty(w, b.id, k.id) || a.id - b.id);

export function fixesFor(w: World, o: Outfit, k: Person, key: GripeKey): Fix[] {
  const out: Fix[] = [], poor = (n: number) => (o.cash < n ? `The till has ${cash$(Math.max(0, o.cash))} in it.` : undefined);
  const F = first(k), crews = crewsOf(w, o);
  switch (key) {
    case 'cut': {
      const r = rateOf(o, k.id), to = Math.max(0.12, r - 0.1), v = spare(w, o);
      out.push({ key: 'rate', label: `Take ${pct(to)} from ${him(k)} and not ${pct(r)}`, hint: `Only ${F}. The other capos will hear the number before you have finished saying it.`, bar: r <= 0.12 ? `${He(k)} pays next to nothing now.` : undefined });
      out.push({ key: 'lower', label: `Bring everybody down to ${pct(Math.max(0.1, o.kickup - 0.05))}`, hint: 'Less for the house from every crew, and nobody to be jealous of.', bar: o.kickup <= 0.1 ? 'It cannot go lower.' : undefined });
      out.push({ key: 'place', label: v ? `Give ${him(k)} ${v.name} to run` : `Give ${him(k)} a place to run`, hint: `More for ${him(k)} to keep. It also makes ${him(k)} bigger.`, bar: v ? undefined : 'Every place you have is somebody\'s already.' });
      break;
    }
    case 'outgrown': {
      const seat = seatOpen(w, o), to = smallest(w, o, k, crews), can = movable(w, k, crews.get(k.id)).length;
      out.push({ key: 'up', label: seat ? `Bring ${him(k)} up to ${seat}` : `Bring ${him(k)} upstairs`, hint: `${He(k)} leaves the crew behind and sits beside you. The crew goes to somebody else.`, bar: seat ? undefined : 'You have an underboss and a consigliere, and both are alive.' });
      out.push({ key: 'trim', label: to ? `Move some of ${his(k)} men to ${nm(to)}` : `Move some of ${his(k)} men`, hint: `The ones ${he(k)} will miss least, and whatever they run goes with them. ${He(k)} will know why, and won't thank you.`, bar: to && can ? undefined : to ? 'The men who are left would not go.' : 'There is no other crew to send them to.' });
      out.push({ key: 'say', label: `Give ${him(k)} a bigger say`, hint: `A chair near yours and first word on what happens on ${his(k)} streets. It holds ${him(k)} for a year or so. ${He(k)} will be bigger at the end of it.` });
      break;
    }
    case 'war': { const n = bloodPrice(w, o, k); out.push({ key: 'blood', label: `Make it good (${cash$(n)})`, hint: `Money for the families and for what ${he(k)} lost, out of the till. If the war goes on, so does the bill.`, cost: n, bar: poor(n) }); break; }
    case 'drugs': {
      const hates = drugSide(w, k).hates > 0;
      if (hates) {
        if (o.narcotics) out.push({ key: 'forbid', label: 'Get the house out of it', hint: 'The old men will sleep. The ones who were earning from it won\'t.' });
        if (o.away?.length) out.push({ key: 'stop', label: 'Stop looking the other way', hint: `The rule is the rule for everybody. ${nm(w.people[o.away[0]])} will have something to say about it.` });
      } else {
        out.push({ key: 'away', label: `Look the other way for ${him(k)}`, hint: 'An envelope every month and more attention from the law. If it gets out, the old men and the Commission will both want to know what you knew.' });
        const ban = w.commission?.narcotics === 'banned' && w.commission.seats.includes(o.id);
        out.push({ key: 'allow', label: 'Let the house deal', hint: 'Enormous money, federal attention, and old men staring at their plates.', bar: ban ? 'The Commission forbids it to the families, and you have a seat there.' : undefined });
      }
      break;
    }
    case 'inside': { const n = carePrice(w, o, k); out.push({ key: 'care', label: `Pay the lawyers and the wives (${cash$(n)})`, hint: 'A year of it, in advance. The men inside will hear before the wives do.', cost: n, bar: poor(n) }); break; }
  }
  out.push({ key: 'no', label: `Tell ${him(k)} no`, hint: `It costs nothing today. ${He(k)} will go on thinking about it.` });
  return out;
}

const soothe = (k: Person, key: GripeKey, keep: number) => { if (k.gripes?.[key]) k.gripes[key] = k.gripes[key]! * keep; };
const ease = (w: World, k: Person, key: GripeKey, days: number) => { (k.eased ??= {})[key] = w.day + days; };

/** The house deals, or it does not. The same thing whoever decides it and wherever it is said. */
export function setDrugs(c: Ctx, o: Outfit, on: boolean) {
  const { w } = c;
  o.narcotics = on; o.away = undefined;
  if (!on) for (const v of w.venues) if (v.owner === o.id && isA(v.racket, 'drugs')) v.racket = undefined;
  for (const k of members(w, o)) if (o.boss !== undefined && k.id !== o.boss && w.day - k.born >= 50 * YEAR) remember(w, k.id, o.boss, { kind: on ? 'slight' : 'esteem', act: on ? 'allowed_narcotics' : 'forbade_narcotics', w: 8 });
}

/** The boss does something about it. Returns what happened, told to a player who is the boss. */
export function doFix(c: Ctx, o: Outfit, k: Person, key: GripeKey, fix: FixKey): string {
  const { w } = c;
  const boss = P(w, o.boss);
  const f = fixesFor(w, o, k, key).find((x) => x.key === fix);
  if (!boss || !f) return 'It had settled itself.';
  if (f.bar) return f.bar;
  const F = first(k), crews = crewsOf(w, o), g = crews.get(k.id);
  const pleased = (n: number, act = 'listened') => remember(w, k.id, boss.id, { kind: 'esteem', act, w: n });
  const others = [...crews.keys()].filter((id) => id !== k.id).map((id) => w.people[id]);
  /** Told to the player when the house is his, and he isn't told it twice in the same words: a line is known by its place, as the
   *  names in it change. For another boss nobody reads it. */
  const told = (...all: string[]) => (boss.id === w.player.charId && !w.player.auto ? all[anew(c, `fix:${fix}`, all.map((_, i) => i))] : all[0]);
  if (fix === 'no') w.metrics.gripesRefused = (w.metrics.gripesRefused ?? 0) + 1; else w.metrics.gripesFixed = (w.metrics.gripesFixed ?? 0) + 1;
  switch (fix) {
    case 'rate': {
      (o.rates ??= {})[k.id] = Math.max(0.12, Math.round((rateOf(o, k.id) - 0.1) * 100) / 100);
      soothe(k, 'cut', 0.35); ease(w, k, 'cut', 540); pleased(8, 'lowered_kickup');
      for (const x of others) if (has(x, 'greedy') || has(x, 'proud')) (x.gripes ??= {}).cut = (x.gripes?.cut ?? 0) + 5;
      return told(
        `You wrote a number on a matchbook and pushed it across. ${F} read it, put the matchbook in ${his(k)} breast pocket, and asked how you were keeping. By Sunday every capo in the house had seen the matchbook.`,
        `“${pct(o.rates[k.id])},” you said, “and it stays in this room.” ${F} swore on ${his(k)} children, or somebody's. It got out of the room before ${he(k)} did.`,
        `You let ${F} cut the cards for it, and then you gave ${him(k)} the ten points whatever they said. ${He(k)} thinks ${he(k)} is lucky. ${He(k)} has been telling the others how lucky.`,
        `${pct(o.rates[k.id])}. ${F} asked you to put it in writing, and you looked at ${him(k)}, and ${he(k)} said no, no, forget it. ${He(k)} left walking like somebody who has had a stone taken out of ${his(k)} shoe.`);
    }
    case 'lower': {
      o.kickup = Math.max(0.1, Math.round((o.kickup - 0.05) * 100) / 100);
      for (const x of [k, ...others]) { soothe(x, 'cut', x === k ? 0.45 : 0.7); remember(w, x.id, boss.id, { kind: 'esteem', act: 'lowered_kickup', w: 6 }); }
      ease(w, k, 'cut', 360);
      return told(
        `You said it at the table, over the soup: ${pct(o.kickup)}, from everybody, starting now. ${F} looked at ${his(k)} spoon. Somebody at the far end asked you to say it again.`,
        `You had it chalked up on the slate behind the bar, where the soup goes: ${pct(o.kickup)}. They read it one at a time, with their coats on. Nobody wanted to be the first to look pleased.`,
        `${pct(o.kickup)} from now on, and the same for all of them. ${F} had come for a favour and gone home with a holiday for everybody, and ${he(k)} had to stand there and be thanked by people ${he(k)} can't stand.`);
    }
    case 'place': {
      const v = spare(w, o)!, old = P(w, v.manager);
      v.manager = k.id;
      if (old && old.id !== boss.id && old.id !== k.id) remember(w, old.id, boss.id, { kind: 'slight', act: 'took_venue', w: 8 });
      soothe(k, 'cut', 0.4); ease(w, k, 'cut', 240); pleased(10);
      return told(
        `You gave ${F} the keys to ${v.name}. ${He(k)} went round there the same night and moved the furniture.`,
        `You told ${F} that ${v.name} was ${theirs(k)}, and ${he(k)} said ${he(k)} couldn't, and held ${his(k)} hand out for the key while ${he(k)} was saying it.`,
        `${v.name} goes to ${F}. ${He(k)} stood across the road from it until it got dark, counting who went in.`);
    }
    case 'up': {
      const seat = seatOpen(w, o)!;
      soothe(k, 'outgrown', 0.4); pleased(16);
      // the player is asked, like anybody would ask him; the others are told
      if (k.id === w.player.charId && !w.player.auto) { gripeHooks.raise?.(c, 'seat_offer', { seat, boss: boss.id }); return ''; }
      fillSeat(c, o, seat, k, true); k.gripes = undefined;
      return told(
        `You told ${F} the chair was ${theirs(k)}. ${He(k)} asked who would look after the crew, and you said that was a thing an ${seat === 'underboss' ? 'underboss' : 'adviser'} could worry about. ${He(k)} has bought a better hat.`,
        `You pulled the chair out for ${F} yourself, in front of the rest. ${He(k)} sat down on the edge of it. It took ${him(k)} until the coffee to try the back.`);
    }
    case 'trim': {
      const to = smallest(w, o, k, crews)!, men = movable(w, k, g).slice(0, Math.max(2, Math.min(4, Math.round((g?.men.length ?? 0) / 3))));
      for (const x of men) { x.capo = to.id; x.sponsor = undefined; }
      soothe(k, 'outgrown', 0.45);
      remember(w, k.id, boss.id, { kind: 'slight', act: 'took_my_men', w: 13 });
      const lot = men.length === 1 ? nm(men[0]) : `${numberWord(men.length)} of ${his(k)} men`;
      return told(
        `You told ${F} that ${nm(to)} was short-handed, and that ${men.length === 1 ? `${nm(men[0])} was` : `${lot} were`} going over there. ${F} said ${men.length === 1 ? `${he(men[0])} did good work` : 'they were good men'}. ${He(k)} said it twice.`,
        `You asked ${F} for the loan of ${lot}, to help ${nm(to)} out. ${He(k)} asked for how long. You said that ${he(k)} would hardly notice, and ${he(k)} said that no, ${he(k)} was noticing.`,
        `${Cap(lot)} moved over to ${nm(to)} on Monday, with whatever they run. ${F} shook hands on the pavement and stood there after the car had gone, buttoning ${his(k)} gloves.`);
    }
    case 'say':
      soothe(k, 'outgrown', 0.35); ease(w, k, 'outgrown', 420); pleased(10);
      k.standing = Math.min(100, k.standing + 5);
      return told(
        `You moved ${F} two chairs up the table and asked ${him(k)} what ${he(k)} thought, in front of everybody. ${He(k)} thought a great many things. It took until the fruit.`,
        `“Ask ${F},” you said, the next time that somebody brought you something from ${his(k)} end of the city. ${He(k)} has started keeping a man on ${his(k)} own door, to say that ${he(k)} is busy.`,
        `${F} gets the first word on ${his(k)} own streets, and the chair by the radiator. Two of the others came to tell you how cold it is where they sit.`,
        `You took ${F} along to the barber's and let ${him(k)} have the chair next to yours, with the towels on. The whole street walked past that window, and some of them twice.`);
    case 'blood': {
      o.cash -= f.cost!; k.wealth += Math.round(f.cost! * 0.4);
      for (const x of w.wars) if (x.cost?.[k.id]) delete x.cost[k.id];
      soothe(k, 'war', 0.3); pleased(12);
      return told(
        `${cash$(f.cost!)}, in envelopes, with a name on each one. ${F} took them round to the houses and said where they came from.`,
        `You counted out ${cash$(f.cost!)} on the desk, and ${F} wrote down who it was for. ${He(k)} read you the names. ${He(k)} read them slowly, and you let ${him(k)}.`,
        `${cash$(f.cost!)}, and you went round some of the doors with ${F} yourself. At one of them they made you eat an egg.`);
    }
    case 'care': {
      o.cash -= f.cost!;
      for (const x of g?.men ?? []) if (isInside(w, x)) remember(w, x.id, boss.id, { kind: 'bond', act: 'looked_after_family', w: 6 });
      soothe(k, 'inside', 0.2); ease(w, k, 'inside', YEAR); pleased(9);
      return told(
        `The lawyer got a year in advance and stopped being out to lunch. ${F} took the first envelopes round to the wives, and was given cake at every stop.`,
        `${cash$(f.cost!)}, and it's done until next year: the lawyer, the rents, the shoes for school. One of the wives has sent you a scarf. It's a terrible scarf, and ${F} says you'll have to wear it.`,
        `You paid all of it, a year in front. The word was inside before the money was, and somebody up there had a cigar on the strength of it.`);
    }
    case 'away':
      (o.away ??= []).push(k.id); soothe(k, 'drugs', 0.2); pleased(6);
      return told(
        `You told ${F} that you never go down to that end of ${w.hoods[k.hood]?.name ?? 'the city'}, and that you don't expect to. ${He(k)} said it was a pity, there was a nice bakery. There will be an envelope every month and you will not ask what it's for.`,
        `“My eyes aren't what they were,” you said. ${F} recommended a doctor, and then ${he(k)} understood. An envelope will come on the first of the month, with nothing written on it.`);
    case 'stop': {
      const was = (o.away ?? []).map((id) => P(w, id)).filter((x): x is Person => isAlive(x));
      o.away = undefined; soothe(k, 'drugs', 0.3); pleased(8);
      for (const x of was) { (x.gripes ??= {}).drugs = Math.max(x.gripes.drugs ?? 0, 16); remember(w, x.id, boss.id, { kind: 'slight', act: 'ruled_against', w: 8 }); }
      return told(
        `You sent for ${was.length ? nm(was[0]) : 'the man who was dealing'} and said the rule in front of ${F}, slowly, so there could be no mistake about it. The envelopes stop.`,
        `The last envelope went back the way it came, not opened. ${was.length ? nm(was[0]) : 'The man who was dealing'} sent to ask if there had been something wrong with it. You sent to say there had.`);
    }
    case 'allow': setDrugs(c, o, true); soothe(k, 'drugs', 0.1); return told('The house will deal. You said it at the table. The old men looked at their plates, and two of the young ones looked at their watches.', `You said yes. ${F} had come with nine reasons and had only got to the third. One of the old men went out for some air, and took his coat.`);
    case 'forbid': setDrugs(c, o, false); soothe(k, 'drugs', 0.2); return told(`No more of it. You said it at the table, so it is a rule. ${F} kissed you on both cheeks in front of the waiter.`, `It stops, all of it, today. ${F} said thank you and couldn't say anything else. Somebody down the table was doing a sum on his cuff, and it wasn't coming out.`);
    case 'no':
      (k.gripes ??= {})[key] = (k.gripes[key] ?? 0) + 4;
      remember(w, k.id, boss.id, { kind: 'slight', act: 'refused_demands', w: 7 });
      return told(
        `You told ${F} no. ${He(k)} nodded for a while. ${He(k)} finished ${his(k)} coffee, and left the biscuit.`,
        `You said no, and why. ${F} asked you to say the why again. ${He(k)} moved ${his(k)} lips while you were saying it, so as to have it right for the others.`,
        `“No,” you said. “No?” said ${F}. Then ${he(k)} thanked you for your time, which ${he(k)} had never done before.`,
        `You told ${F} that this wasn't the year for it. ${He(k)} asked which year you had in mind, quite pleasantly, and got out a little book.`,
        `${F} heard you out with ${his(k)} hand on the door. ${He(k)} said that ${he(k)} had told them you'd say that.`);
  }
}

/** What a boss of his own kind would do about it, if he did anything. */
export function bossWould(c: Ctx, o: Outfit, boss: Person, k: Person, key: GripeKey): FixKey {
  const { w, rng } = c;
  const ok = new Set(fixesFor(w, o, k, key).filter((f) => !f.bar && (!f.cost || o.cash > f.cost * 1.5)).map((f) => f.key));
  const pick = (...xs: FixKey[]): FixKey => xs.find((x) => ok.has(x)) ?? 'no';
  switch (key) {
    case 'cut': {
      if (has(boss, 'greedy') && rng.chance(0.5)) return 'no';
      const sore = [...crewsOf(w, o).keys()].filter((id) => (w.people[id].gripes?.cut ?? 0) >= HEARD).length;
      return sore >= 2 ? pick('lower', 'rate') : rng.chance(0.4) ? pick('place', 'rate', 'lower') : pick('rate', 'lower');
    }
    case 'outgrown': return ok.has('up') ? 'up' : k.id !== w.player.charId && (has(boss, 'paranoid') || has(boss, 'ruthless') || rng.chance(0.3)) ? pick('trim', 'say') : 'say';
    case 'war': return pick('blood');
    case 'drugs': return drugSide(w, k).hates ? (has(boss, 'greedy') ? 'no' : pick('stop', 'forbid')) : has(boss, 'oldschool') || has(boss, 'devout') ? 'no' : rng.chance(0.12) ? pick('allow', 'away') : pick('away');
    case 'inside': return pick('care');
  }
}

// ---------------------------------------------------------------- the clock

/** A crew the boss looks away from: the money, the heat, and now and then the day it gets out. */
function awayMonthly(c: Ctx, o: Outfit) {
  const { w, rng } = c;
  o.away = o.away!.filter((id) => { const k = P(w, id); return isAlive(k) && k.outfitId === o.id && k.rank === 'capo'; });
  const boss = P(w, o.boss);
  for (const id of o.away) {
    const k = w.people[id];
    if (isInside(w, k)) continue;
    k.wealth += Math.round(infl(w) * 260); o.cash += Math.round(infl(w) * 120);
    o.heat = Math.min(100, (o.heat ?? 0) + 0.35);
    if (!boss || !rng.chance(0.012)) continue;
    o.heat = Math.min(100, (o.heat ?? 0) + 7);
    boss.standing = Math.max(0, boss.standing - 5);
    if (w.commission?.narcotics === 'banned' && w.commission.seats.includes(o.id)) for (const s of w.commission.seats) if (s !== o.id && w.outfits[s] && !w.outfits[s].dissolved) (w.outfits[s].grudges ??= {})[o.id] = (w.outfits[s].grudges![o.id] ?? 0) + 6;
    for (const x of members(w, o)) if (x.rank === 'capo' && drugSide(w, x).hates) (x.gripes ??= {}).drugs = (x.gripes?.drugs ?? 0) + 10;
    chron(w, { kind: 'crew', head: `What ${k.first} ${k.last} was selling`, text: `Two detectives opened the trunk of a car that belongs to a cousin of ${nm(k)}, and it wasn't groceries. ${nm(boss)} says ${he(boss)} had no idea. People have been very polite about it.`, people: [k.id, boss.id], houses: [k.houseId], weight: 2, public: true });
  }
  if (!o.away.length) o.away = undefined;
}

export function gripesMonthly(c: Ctx) {
  const { w, rng } = c;
  const pl = w.people[w.player.charId], live = isAlive(pl) && !isInside(w, pl);
  const outfits = Object.values(w.outfits).filter((o) => !o.dissolved);
  const dealers = yearOf(w.day) >= 1950 ? new Set(w.venues.filter((v) => isA(v.racket, 'drugs') && v.owner !== undefined).map((v) => v.owner!)) : new Set<number>();
  for (const o of outfits) {
    const boss = P(w, o.boss);
    if (!boss || !isAlive(boss)) continue;
    if (o.narcotics) o.away = undefined;
    if (o.away) awayMonthly(c, o);
    if (o.rates) for (const id of Object.keys(o.rates).map(Number)) { const k = P(w, id); if (!isAlive(k) || k.outfitId !== o.id || k.rank !== 'capo' || o.rates[id] >= o.kickup) delete o.rates[id]; }
    const crews = crewsOf(w, o), others = dealers.size - (dealers.has(o.id) ? 1 : 0);
    for (const id of crews.keys()) {
      const k = w.people[id], f = feels(w, k, boss);
      for (const key of GRIPES) {
        const now = k.gripes?.[key] ?? 0, to = Math.min(50, due(w, o, k, key, crews, others)) * f;
        if (!now && to < 3) continue;
        const next = now + clamp(to - now, -5, key === 'war' ? 6 : 2.5);
        if (next < 1) { if (k.gripes) delete k.gripes[key]; } else (k.gripes ??= {})[key] = next;
      }
      const top = gripesOf(k)[0];
      if (!top || top.n < ASKS || isInside(w, k) || (k.askedBoss ?? -1e9) > w.day - 300) continue;
      if (k.id === pl?.id && !w.player.auto) {
        if (live && (w.player.cool?.gripe ?? 0) <= w.day) { k.askedBoss = w.day; (w.player.cool ??= {}).gripe = w.day + 120; gripeHooks.raise?.(c, 'gripe_mine', { key: top.key }); }
        continue;
      }
      if (boss.id === pl?.id && !w.player.auto) {
        // one at a time, and not every month
        if (live && (w.player.cool?.gripe ?? 0) <= w.day && !w.pending.some((d) => d.kind === 'gripe_ask')) { k.askedBoss = w.day; (w.player.cool ??= {}).gripe = w.day + 60; gripeHooks.raise?.(c, 'gripe_ask', { who: k.id, key: top.key }); }
        continue;
      }
      // another boss hears of it sooner if he is the kind who listens
      if (isInside(w, boss) || !rng.chance(0.08 + skill(boss, 'presence') * 0.006 + clamp(feel(w, boss.id, k.id).affection, -30, 60) / 600)) continue;
      k.askedBoss = w.day;
      doFix(c, o, k, top.key, bossWould(c, o, boss, k, top.key));
    }
  }
}
