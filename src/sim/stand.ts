// The stand: holding a place of your own when another outfit has its eye on it. What works here goes by what the player and his
// best man can do, and never by how many men the outfit has, so a small outfit with good people in it can keep its ground.
// watch.ts shows these answers beside the old ones and carries them out; ops.ts and corner/raids.ts count what was got ready.
import { era, lim } from './corner/kit';
import { liveOutfits, outfitStrength } from './family';
import { grantFavour } from './favours';
import { atWar, warsOf } from './ops';
import { members } from './outfits';
import { outNow } from './out';
import { sentiment } from './street';
import { first, He, he, him, his, nm } from './text';
import type { OpIntel, Operation, Outfit, Person, Venue, World } from './types';
import { isAlive, isInside, loyalty, P, remember, skill, type Ctx } from './world';

export type StandKey = 'ask' | 'parley' | 'trap' | 'turn' | 'street' | 'ruling';
/** One answer: who does it, the chance of it (nothing is rolled without one), what it costs, and what comes of it. */
interface Answer { key: StandKey; label: string; blurb: string; tip: string; by?: Person; p?: number; price?: number; why?: string; run: (c: Ctx, ok: boolean) => string }
/** What the street has to think of the outfit before it will come out of its doors. */
export const STREET_LEAST = 20;
const BOUGHT = 2, YEAR = 365;
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const me = (w: World): Person => w.people[w.player.charId];

/** The place, when somebody is coming for one that belongs to the player's own outfit. */
export function standPlace(w: World, op: Operation): Venue | undefined {
  const mine = me(w)?.outfitId;
  if (mine === null || mine === undefined || op.outfit === mine || op.venue === undefined || (op.kind !== 'takeover' && op.kind !== 'bombing')) return undefined;
  const v = w.venues.find((x) => x.id === op.venue);
  return v?.owner === mine ? v : undefined;
}

// ---------------------------------------------------------------- an outfit that keeps away for a while
export const shyOf = (w: World, a: Outfit, b: number | undefined): boolean => b !== undefined && (a.shy?.[b] ?? 0) > w.day && !atWar(w, a.id, b);
const keepAway = (w: World, a: Outfit, b: number, days: number) => { (a.shy ??= {})[b] = Math.max(a.shy[b] ?? 0, w.day + days); };

// ---------------------------------------------------------------- on the night
/** What was got ready for the night, line by line, as corner/raids.ts shows it. */
export function standLines(op: Operation | undefined): { t: string; n: number; how: string }[] {
  const s = op?.stand, out: { t: string; n: number; how: string }[] = [];
  if (s?.trap) out.push({ t: 'You are waiting for them', n: s.trap, how: 'the welcome you had waiting for them' });
  if (s?.turned) out.push({ t: 'One of theirs has been bought', n: BOUGHT, how: 'the man of theirs who stayed home that night' });
  if (s?.street) out.push({ t: 'The street is standing with you', n: s.street, how: 'the neighbours sitting up with their lamps lit' });
  return out;
}
export const standBonus = (op: Operation | undefined) => standLines(op).reduce((n, x) => n + x.n, 0);
/** A bomb is hard to stop, and only somebody who got ready for it has a chance. */
export const bombStopped = (op: Operation) => { const n = standBonus(op); return n > 0 ? lim(0.15 + n / 16, 0, 0.85) : 0; };
/** It failed, and there was a trap: the man is laughed at, and his people keep away for a year. */
export function trapShut(w: World, op: Operation, leader: Person, holder: number): string {
  if (!op.stand?.trap) return '';
  remember(w, leader.id, w.player.charId, { kind: 'humiliation', act: 'walked_into_trap', w: 12 });
  const o = w.outfits[op.outfit];
  keepAway(w, o, holder, YEAR);
  return ` You'd been expecting them. ${cap(o.name)} will keep away from your places for a year.`;
}

// ---------------------------------------------------------------- the answers
function freeMen(w: World): Person[] {
  const pl = me(w), o = w.outfits[pl.outfitId!], out = outNow(w);
  return members(w, o).filter((p) => p.id !== pl.id && p.tier === 'full' && (pl.rank === 'boss' || (p.rank !== 'boss' && p.rank !== 'underboss')) && !isInside(w, p) && !out.has(p.id) && !((p.tiedUntil ?? 0) > w.day));
}
/** The strongest boss with no war on with either side. */
function judge(w: World, a: number, b: number): Person | undefined {
  return liveOutfits(w).filter((o) => o.id !== a && o.id !== b && !warsOf(w, o.id).some((x) => [x.a, x.b].some((y) => y === a || y === b)) && isAlive(P(w, o.boss)) && !isInside(w, P(w, o.boss)))
    .map((o) => ({ o, n: outfitStrength(w, o) })).sort((x, y) => y.n - x.n || x.o.id - y.o.id).map((x) => P(w, x.o.boss)!)[0];
}
function callOff(w: World, op: Operation) { op.done = true; op.result = 'called off'; w.metrics.opsFailed++; }

/** Everything he can do about it that goes by skill. With only a rumour there is one thing: finding out. */
export function standAnswers(w: World, op: Operation, it: OpIntel): Answer[] {
  const v = standPlace(w, op), lead = P(w, op.leader), rival = w.outfits[op.outfit], pl = me(w), mine = w.outfits[pl.outfitId!];
  if (!v || !lead || !rival) return [];
  const inside = isInside(w, pl), own = inside ? 'You can\'t do it from where you are.' : undefined;
  const sly = [...(inside ? [] : [pl]), ...freeMen(w)].sort((a, b) => skill(b, 'cunning') - skill(a, 'cunning'))[0] as Person | undefined;
  const cun = sly ? skill(sly, 'cunning') : 0, whose = !sly || sly.id === pl.id ? 'Your own cunning' : `The cunning of ${nm(sly)}, your best free man for it,`, nobody = sly ? undefined : 'You have nobody free.';
  const you = sly?.id === pl.id, sure = () => { it.stage = op.progress < 40 ? 'planned' : 'underway'; it.certain = true; it.culprit = op.outfit; const r = w.player.corner?.raids.find((x) => x.op === op.id); if (r && r.known < 2) r.known = 2; };
  if (it.stage === 'rumour') return [{
    key: 'ask', label: 'Find out who it is', blurb: 'Somebody in the neighbourhood knows. With a name you can do something about it.', by: sly, why: nobody,
    tip: `${whose} decides it, against how well they keep their mouths shut. You can try it once.`, p: lim(0.55 + (cun - skill(lead, 'discretion')) / 28, 0.15, 0.92),
    run: (_c, ok) => {
      if (!ok) return `${you ? 'You' : nm(sly!)} bought drinks in four bars and heard four different names. One of them was the barman's.`;
      sure();
      return `It took two evenings and a barber. It's ${nm(lead)}, of ${rival.name}, and what ${he(lead)} wants is ${v.name}.`;
    },
  }];
  const bad = Math.max(rival.grudges?.[mine.id] ?? 0, mine.grudges?.[rival.id] ?? 0), war = !!atWar(w, rival.id, mine.id), pres = skill(pl, 'presence'), out: Answer[] = [];
  const sour = (n: number) => { (rival.grudges ??= {})[mine.id] = (rival.grudges[mine.id] ?? 0) + n; };
  out.push({
    key: 'parley', label: `Sit down with ${him(lead)}`, blurb: `You and ${nm(lead)}, across a table, with your hands where ${he(lead)} can see them. If it goes badly, ${he(lead)} knows that you know.`, by: pl, why: own ?? (isInside(w, lead) ? `${He(lead)} isn't where you could sit down with ${him(lead)}.` : undefined),
    tip: `Your presence decides it, against ${his(lead)} nerve and cunning. ${war ? 'The war makes it harder.' : bad < 8 ? 'It helps that there is no grudge between the two outfits.' : 'It would go easier if there were no grudge between the two outfits.'}`,
    p: lim(0.45 + (pres - (skill(lead, 'nerve') + skill(lead, 'cunning')) / 2) / 24 + (bad < 8 ? 0.1 : 0) - (war ? 0.15 : 0), 0.08, 0.88),
    run: (_c, ok) => {
      if (!ok) { op.leaked = true; return `${nm(lead)} ate your veal, said that ${he(lead)}'d never heard of ${v.name}, and asked what time it closes. ${He(lead)} knows that you know.`; }
      callOff(w, op);
      for (const [a, b] of [[rival, mine], [mine, rival]]) if ((a.grudges?.[b.id] ?? 0) > 0) a.grudges![b.id] = Math.max(0, a.grudges![b.id] - 8);
      remember(w, lead.id, pl.id, { kind: 'esteem', act: 'talked_out_of_it', w: 5 });
      return `You talked about ${his(lead)} mother for an hour and about ${v.name} for two minutes. ${nm(lead)} says that there's been a misunderstanding. ${He(lead)} let you pay for the coffee.`;
    },
  });
  const wait = Math.round(4 + cun * 0.3);
  out.push({
    key: 'trap', label: 'Be waiting for them', blurb: 'Let them come, and be ready. If it fails on them, they\'ll keep away from your places for a year.', by: sly, why: nobody,
    tip: `${whose} decides how good it is: worth ${wait} on the night, where a man on the door is worth about 3. Nothing is rolled until they come.`,
    run: () => { (op.stand ??= {}).trap = wait; return `${you ? 'You have' : `${nm(sly!)} has`} been over ${v.name} with a piece of chalk, and marked where everybody is to stand. There's a car in the alley with its lamps off. All they have to do is come.`; },
  });
  const men = op.team.filter((id) => id !== lead.id).map((id) => P(w, id)).filter((p): p is Person => isAlive(p) && !isInside(w, p));
  const weak = men.sort((a, b) => loyalty(w, a.id, lead.id) - loyalty(w, b.id, lead.id))[0] as Person | undefined;
  if (weak) {
    const price = era(w, 120 + 60 * v.tier), best = Math.max(pres, skill(pl, 'cunning'));
    out.push({
      key: 'turn', label: `Buy one of ${his(lead)} men`, blurb: `There's always one who thinks he isn't paid enough. If he takes it he stays home, and they come one short. If he doesn't, he tells ${nm(lead)}.`, by: pl, price, why: own ?? (pl.wealth < price ? `It would take $${price.toLocaleString()}, and you haven't got it.` : undefined),
      tip: `Your cunning or your presence, whichever is better, against what the man thinks of ${nm(lead)}. The money is gone either way.`,
      p: lim(0.6 + (best - 8) / 28 - loyalty(w, weak.id, lead.id) / 90, 0.1, 0.9),
      run: (_c, ok) => {
        pl.wealth -= price; weak.wealth += price;
        (w.ledger ??= []).push({ day: w.day, line: `to one of the men who were coming for ${v.name}`, amount: -price });
        if (!ok) { sour(10); return `${nm(weak)} put your $${price.toLocaleString()} in ${his(weak)} coat and went straight to ${nm(lead)} with the story. ${He(weak)} didn't mention the money.`; }
        op.team = op.team.filter((id) => id !== weak.id); (op.stand ??= {}).turned = weak.id; sure();
        return `${nm(weak)} counted $${price.toLocaleString()} twice and told you which door they mean to use. On the night ${he(weak)}'s going to have a bad stomach.`;
      },
    });
  }
  const resp = sentiment(w, v.hood, mine.id).respect;
  out.push({
    key: 'street', label: 'Ask the street to stand with you', blurb: 'The shopkeepers sit up with their lights on. It slows them down, and it counts on the night. They\'ll hear that you know.', by: pl,
    why: own ?? (resp < STREET_LEAST ? `The street doesn't think enough of you yet. It respects you ${Math.round(resp)}, and it would take ${STREET_LEAST}.` : undefined),
    tip: `What decides it is how much ${w.hoods[v.hood].name} respects your outfit. It takes ${STREET_LEAST}, and more of it is worth more on the night. Nothing is rolled.`,
    run: () => { op.progress = Math.max(0, op.progress - 30); op.leaked = true; (op.stand ??= {}).street = lim(Math.round(resp / 15), 1, 5); return `The baker leaves his lamp on all night now, and the widow over ${v.name} has a saucepan and a chair by the window. ${nm(lead)}'s car has been round the block twice and hasn't stopped.`; },
  });
  const boss = war ? undefined : judge(w, rival.id, mine.id);
  if (boss) out.push({
    key: 'ruling', label: 'Ask for a ruling', blurb: `Take it to ${nm(boss)} of ${w.outfits[boss.outfitId!].name}, who has no side in it. If ${he(boss)} speaks for you, they keep away for a year and a half, and you owe ${him(boss)} a large favour.`, by: pl, why: own,
    tip: `Your standing and your presence decide it, and what ${nm(boss)} thinks of you.`,
    p: lim(0.2 + pl.standing / 180 + (pres - 8) / 36 + loyalty(w, boss.id, pl.id) / 150, 0.06, 0.88),
    run: (c, ok) => {
      if (!ok) return `${nm(boss)} heard you out and sent you home with a salami. ${He(boss)} says a man who can't look after ${v.name} should get a smaller one.`;
      callOff(w, op); keepAway(w, rival, mine.id, Math.round(YEAR * 1.5));
      grantFavour(c, boss, pl, 'large', `spoke for him when somebody came for ${v.name}`);
      return `${nm(boss)} sent for ${nm(lead)} and kept ${him(lead)} standing. ${cap(v.name)} stays yours, and ${rival.name} will keep away for eighteen months. ${first(boss)} walked you to the door and said that ${he(boss)}'d think of something you could do for ${him(boss)}.`;
    },
  });
  return out;
}

/** Carries one out. It can be tried once for each operation, and a man who was sent is busy for a month. */
export function standAct(c: Ctx, a: Answer): { ok: boolean; text: string } {
  const ok = a.p === undefined || c.rng.chance(a.p), text = a.run(c, ok);
  if (a.by && a.by.id !== c.w.player.charId) a.by.tiedUntil = c.w.day + 30;
  return { ok, text };
}
