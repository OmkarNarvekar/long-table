// Passing the hat. When an outfit is leaned on, wanted or hunted, and the till cannot carry the Department, a boss may ask the made men
// to put money together for envelopes. How readily he does it is his nature: the greedy and the frightened pass it early, the proud and
// the fearless wait. A boss the player does not play does it on his own; the player gets a letter for his share, sized to his rank. When
// the player is the boss he calls it himself from the Law page (coolheat.ts, "Pass the hat"). The money does what the player's own
// envelopes do (`envelopeEffect`).
import { evMonth, evOpt as opt, raise, registerSpecs } from './events';
import { crackdownOn } from './crackdown';
import { gatherHat, hatGivers, hatShare, hatTarget, settleHat, skimOf } from './coolheat';
import { liveOutfits } from './family';
import { first, nm } from './text';
import type { Outfit, Person, World } from './types';
import { chron, has, isAlive, isInside, P, remember, type Ctx } from './world';

type X = Record<string, number | string>;
const me = (w: World) => w.people[w.player.charId];
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const cash$ = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
const GAP = 270;   // days between two collections in one outfit

type Why = 'law' | 'heat' | 'wanted';
/** What is the matter, if anything is: the task force, the papers, or the boss himself being looked for. */
export function pressure(w: World, o: Outfit, boss: Person): { why: Why; n: number } | undefined {
  const heat = o.heat ?? 0, cd = crackdownOn(w, o.id);
  // the frightened start earlier, the proud and the fearless later
  const low = 45 - (has(boss, 'cautious') ? 8 : 0) - (has(boss, 'coward') ? 10 : 0) + (has(boss, 'proud') ? 8 : 0) + (has(boss, 'fearless') ? 8 : 0);
  if (cd) return { why: 'law', n: 1.2 + heat / 100 };
  if ((boss.heat ?? 0) >= 60) return { why: 'wanted', n: 0.8 + (boss.heat ?? 0) / 150 };
  if (heat >= low) return { why: 'heat', n: (heat - low) / 25 + 0.4 };
  return undefined;
}
/** How readily he asks. */
export function readiness(boss: Person): number {
  return 1 + (has(boss, 'greedy') ? 0.8 : 0) + (has(boss, 'cautious') ? 0.5 : 0) + (has(boss, 'coward') ? 0.6 : 0) + (has(boss, 'ruthless') ? 0.2 : 0) + (has(boss, 'humble') ? 0.1 : 0)
    - (has(boss, 'proud') ? 0.4 : 0) - (has(boss, 'fearless') ? 0.3 : 0) - (has(boss, 'generous') ? 0.2 : 0);
}

export function hatMonthly(c: Ctx) {
  const { w, rng } = c;
  for (const o of liveOutfits(w)) {
    const boss = P(w, o.boss);
    if (!boss || !isAlive(boss) || boss.id === w.player.charId || isInside(w, boss)) continue;
    if (o.hatDay !== undefined && w.day - o.hatDay < GAP) continue;
    if (o.cash >= hatTarget(w) * 1.5) continue;        // the till can carry it, and nobody needs to be asked
    const pr = pressure(w, o, boss);
    if (!pr || !rng.chance(clamp(0.05 * pr.n * readiness(boss), 0, 0.3))) continue;
    if (hatGivers(w, o, boss).length < 2) continue;
    go(c, o, boss, pr.why);
  }
}

function go(c: Ctx, o: Outfit, boss: Person, why: Why) {
  const { w } = c, pl = me(w);
  const g = gatherHat(c, o, boss);
  const own = hatShare(w, boss);
  boss.wealth -= Math.min(boss.wealth, own);
  const pot = g.pot + own, skim = skimOf(c, o, boss, pot);
  o.hatDay = w.day;
  const asks = isAlive(pl) && pl.outfitId === o.id && pl.id !== boss.id && ['capo', 'underboss', 'consigliere', 'soldier'].includes(pl.rank) && !isInside(w, pl);
  if (asks) { raise(c, 'hat_pass', { o: o.id, boss: boss.id, why, pot, skim, share: hatShare(w, pl) }); return; }
  const r = settleHat(c, o, boss, pot, skim);
  if (pl && pl.outfitId === o.id) chron(w, { kind: 'notice', text: `${nm(boss)} sent the hat round the made men. ${r.ok ? 'The Department took it, and the heat on the outfit went down.' : 'The Department took it, and nothing came of it.'}`, people: [boss.id], houses: [w.player.houseId], weight: 1, public: false });
}

const WHY: Record<Why, string> = {
  law: 'The task force has been through the neighbourhood twice, and a third of the outfit has been to the same barber, so as not to be alone.',
  heat: 'The papers have found the outfit, and the precincts have started to remember faces.',
  wanted: 'There is a man downtown with a photograph of the boss on his desk, and he has stopped being polite about it.',
};

function gone(c: Ctx, x: X) { const o = c.w.outfits[Number(x.o)], b = P(c.w, Number(x.boss)); return !o || o.dissolved || !b || !isAlive(b); }

export function wireHat() {
  registerSpecs({
    hat_pass: {
      title: () => 'The hat is going round',
      text: (c, x) => {
        const b = P(c.w, Number(x.boss))!;
        if (gone(c, x)) return 'It was settled before the letter was opened.';
        const nature = has(b, 'greedy') ? ` ${first(b)} counts a hat the way ${first(b)} counts everything.` : has(b, 'coward') ? ` ${first(b)} wants it done this week, and does not say why.` : has(b, 'proud') ? ` ${first(b)} has not enjoyed asking, and has made that clear.` : '';
        return `${evMonth(c)}. ${WHY[x.why as Why]} ${nm(b)} has asked every made man to put something in a hat, for envelopes through the Department. Your share, by your place, is ${cash$(Number(x.share))}.${nature} Somebody will remember who put in what.`;
      },
      options: (c, x) => {
        if (gone(c, x)) return [opt('refuse', 'Leave it')];
        const w = c.w, share = Number(x.share), half = Math.round(share / 2), p = me(w);
        return [
          opt('full', 'Put in your share', `${cash$(share)}. ${first(P(w, Number(x.boss))!)} will think well of it.`, p.wealth < share ? cash$(share) : undefined),
          opt('short', p.wealth < half ? 'Put in what you have' : 'Put in half', `${cash$(Math.min(half, Math.max(0, p.wealth)))}. It will be noticed, and so will the rest.`),
          opt('refuse', 'Keep your hands in your pockets', 'Nothing out of your pocket. He will remember it, and so will the men who did pay.'),
        ];
      },
      auto: (c, x) => (me(c.w).wealth >= Number(x.share) ? 'full' : 'short'),
      resolve: (c, x, k) => {
        if (gone(c, x)) return 'It was settled before the letter was opened.';
        const { w } = c, o = w.outfits[Number(x.o)], b = P(w, Number(x.boss))!, p = me(w);
        const share = Number(x.share);
        const put = k === 'full' ? Math.min(share, p.wealth) : k === 'short' ? Math.min(Math.round(share / 2), Math.max(0, p.wealth)) : 0;
        p.wealth -= put;
        if (put > 0) (w.ledger ??= []).push({ day: w.day, line: 'put into the hat for the Department', amount: -put });
        if (k === 'full') remember(w, b.id, p.id, { kind: 'esteem', act: 'paid_the_hat', w: 5 });
        else if (k === 'short') remember(w, b.id, p.id, { kind: 'slight', act: 'refused_the_hat', w: 2 });
        else remember(w, b.id, p.id, { kind: 'slight', act: 'refused_the_hat', w: 7 });
        const r = settleHat(c, o, b, Number(x.pot) + put, Number(x.skim));
        const end = r.ok ? 'The Department took it, and the heat on the outfit has gone down.' : 'The Department took it, and nothing came of it.';
        return k === 'full' ? `You put in ${cash$(put)}. ${first(b)} nodded, and did not write it down. ${end}`
          : k === 'short' ? `You put in ${cash$(put)}, which is not nothing, and which is not what was asked. ${first(b)} looked at it for a while. ${end}`
          : `You put nothing in. ${first(b)} said nothing either, which was louder. ${end}`;
      },
    },
  });
}
