// What the player can do for his name in a neighbourhood: stand the street a feast, send round coal, or let it be known who is not
// to be crossed. The street keeps two books on every outfit (street.ts): respect, which is how well it is liked and trusted, and
// fear. Each deed costs money or something worse, and cannot be repeated in the same place for weeks.
import { infl } from './kit';
import { addHeat, moveSentiment } from './street';
import type { Person, World } from './types';
import { isAlive, isInside } from './world';

interface Deed { key: string; label: string; hint: string; base: number; respect: number; fear: number; heat: number; cool: number; word: string }

export const DEEDS: Deed[] = [
  { key: 'coal', label: 'Coal and a basket for every door', base: 120, respect: 7, fear: 0, heat: 0, cool: 45, word: 'The women on the stoops say the right name now.',
    hint: 'A truck of coal and a Christmas basket at each door. The block likes you for it, and the priest hears of it. Costs money; once every six weeks here.' },
  { key: 'feast', label: 'A feast day for the block', base: 400, respect: 14, fear: 0, heat: 0, cool: 120, word: 'There was a band, and lamb, and a blessing. They will talk of it for a year.',
    hint: 'Tables in the street, a band on a truck, and the priest to bless it. The surest way to be liked, and the dearest. Once every four months here.' },
  { key: 'word', label: 'Let it be known who is not to be crossed', hint: 'A few quiet words in the right bars. It frightens the street and costs nothing, but nobody loves a man for it and the law hears of it. Once every six weeks here.',
    base: 0, respect: -2, fear: 9, heat: 4, cool: 45, word: 'The word went round the bars by morning.' },
];

const me = (w: World): Person | undefined => w.people[w.player.charId];
const cost = (w: World, d: Deed) => Math.round((d.base * infl(w)) / 5) * 5;
const left = (w: World, hood: number, d: Deed) => Math.max(0, (w.hoodDeeds?.[`${hood}:${d.key}`] ?? -1e9) + d.cool - w.day);

export interface DeedView { key: string; label: string; hint: string; price: number; enabled: boolean; reason?: string }

/** The deeds on offer in one neighbourhood, with the reason for any that cannot be done now. */
export function deedsIn(w: World, hood: number): DeedView[] | undefined {
  const pl = me(w);
  if (!pl || !isAlive(pl) || pl.outfitId === null) return undefined;
  return DEEDS.map((d) => {
    const price = cost(w, d), wait = left(w, hood, d);
    const reason = isInside(w, pl) ? 'Not from in here.' : wait > 0 ? `Done lately. Give it ${wait > 30 ? `${Math.ceil(wait / 30)} months` : `${wait} days`}.` : pl.wealth < price ? `It is $${price.toLocaleString()}, and you do not have it.` : undefined;
    return { key: d.key, label: d.label, hint: d.hint, price, enabled: !reason, reason };
  });
}

export function doDeed(w: World, key: string, hood: number): { ok: boolean; text: string } {
  const pl = me(w), d = DEEDS.find((x) => x.key === key), h = w.hoods[hood];
  if (!pl || !isAlive(pl) || pl.outfitId === null || !d || !h) return { ok: false, text: 'Nothing was done.' };
  const v = deedsIn(w, hood)?.find((x) => x.key === key);
  if (!v?.enabled) return { ok: false, text: v?.reason ?? 'Nothing was done.' };
  const price = v.price;
  pl.wealth -= price;
  if (price) (w.ledger ??= []).push({ day: w.day, line: `${d.label.charAt(0).toLowerCase()}${d.label.slice(1)}, ${h.name}`, amount: -price });
  (w.hoodDeeds ??= {})[`${hood}:${d.key}`] = w.day;
  moveSentiment(w, hood, pl.outfitId, d.respect, d.fear);
  if (d.heat) addHeat(w, hood, d.heat);
  return { ok: true, text: `${d.word}${price ? ` $${price.toLocaleString()}.` : ''}` };
}
