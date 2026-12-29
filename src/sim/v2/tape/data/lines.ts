// What can be said on a Thursday, for whoever is listening. `true` can be checked, and it's about somebody else. `dead` is a real killing by a
// rival's man. `lie` sends people to stand in the rain. `small` is what a table really talks about, and one in four of them will be the thing
// that this listener can't leave alone.
import { RACKETS } from '../../../data/rackets';
import type { Person } from '../../../types';
import { boss, era, isAlive, isInside, known, lim, me, mine, noise, orgOf, P, pay, venuesOf, type Ctx, type Outfit } from '../../kit';
import type { CardV2 } from '../types';

export const SMALL: Record<string, { say: readonly string[] }> = {
  sauce: { say: ['An onion, a bit of orange peel, and cinnamon. You don\'t tell anybody about the cinnamon.', 'My mother\'s sauce had cinnamon in it. She took it to her grave, and I had to work it out by smell.'] },
  word: { say: ['Eight letters, garden plant, poisonous. It isn\'t rhubarb. I\'ve tried rhubarb.', 'It\'s eight letters, and it ends in R. I\'ve been on it since Sunday. It\'s poisonous, it says.'] },
  feet: { say: ['It\'s my feet. By four o\'clock I\'ve got ankles like a bishop. Somebody said salt.', 'He told me to take the weight off them. I said, doctor, it\'s my weight, where am I going to put it?'] },
  horse: { say: ['There\'s a horse in the fourth on Saturday called Aunt Teresa. I had an aunt Teresa. She never lost at anything.', 'Put it on the grey in the fourth. It looked at me. I\'m telling you, it looked at me.'] },
  ball: { say: ['He dropped it in the eighth inning. The eighth. I was sitting right there.', 'It was the eighth, and there were two men on, and I had mustard on my good trousers.'] },
  opera: { say: ['What\'s that tune, the four of them, all singing at once and nobody listening? It\'s like this table.', 'It goes up at the end, and she\'s dying, and he\'s in the wrong room. What\'s it called?'] },
  saint: { say: ['For keys it\'s Saint Jude. It is. My grandmother found a cow with Saint Jude.', 'I said one to Saint Jude for the car keys. Nothing. I think that he only does boats.'] },
  baby: { say: ['Four nights that child has been up with its teeth. She rubs clove oil on, and I put a drop in my coffee.', 'They all go yellow in the first week. Ours was like a lemon. Nobody tells you.'] },
};
const SHOPS = (c: Ctx, o: Outfit) => venuesOf(c.w, o).filter((v) => v.racket);
const rivals = (c: Ctx) => Object.values(c.w.outfits).filter((o) => !o.dissolved && o.id !== mine(c.w)?.id && isAlive(boss(c.w, o)) && SHOPS(c, o).length > 0);
/** The outfit that he has already told the truth about comes round again, because one true thing isn't a case. */
export const rival = (c: Ctx, on?: number): Outfit | undefined => { const all = rivals(c); return all.find((o) => o.id === on && c.rng.chance(0.65)) ?? c.rng.weighted(all, (o) => (orgOf(c.w, o).tier < 3 ? 4 : 1)); };

type Made = Omit<CardV2, 'id'>;
export function truth(c: Ctx, o: Outfit | undefined, used: readonly string[]): Made | undefined {
  const v = o && c.rng.pick(SHOPS(c, o).filter((q) => !used.includes(`v${q.id}`))), b = boss(c.w, o); if (!v || !b) return undefined;
  const what = RACKETS[v.racket!].label.toLowerCase(), day = c.rng.pick(['Mondays', 'Tuesdays', 'Wednesdays']);
  return { card: `v${v.id}`, kind: 'true', who: b.id, place: v.id, t: c.rng.pick([`You know what goes on at ${v.name}? It's ${b.last}'s. ${cap(what)}, in the back, and the money goes out on ${day}.`, `${b.last} is still running ${what} out of ${v.name}. ${day}. You could set a clock by it.`]) };
}
export function dead(c: Ctx, used: readonly string[]): Made | undefined {
  const { w, rng } = c, ours = mine(w)?.id, k = rng.pick((w.killings ?? []).filter((q) => q.killerOutfit !== null && q.killerOutfit !== ours && w.day - q.day < 365 * 15 && isAlive(P(w, q.killer)) && !isInside(w, P(w, q.killer)!) && P(w, q.killer)!.outfitId !== ours && !used.includes(`k${q.victim}`)));
  const by = k && P(w, k.killer), v = k && P(w, k.victim); if (!k || !by || !v) return undefined;
  return { card: `k${v.id}`, kind: 'dead', who: by.id, t: rng.pick([`Everybody says that they don't know who did for ${v.first} ${v.last}. It was ${by.first} ${by.last}. ${by.sex === 'm' ? 'He' : 'She'} tells people.`, `${by.first} ${by.last} did ${v.first} ${v.last}, and then went to the wake and had two plates.`]) };
}
export interface LieDef { say: string; came: string; none: string; good: string; does: (c: Ctx) => void }
const quiet = (n: number) => (c: Ctx) => { noise(c.w, mine(c.w), 'rackets', -n); noise(c.w, mine(c.w), 'jobs', -n); };
export const LIES: Record<string, LieDef> = {
  pier: { say: 'Pier nine, Friday, midnight. Bring the long truck, and tell nobody.', came: 'There were eleven men on pier nine on Friday, in the rain, dressed as dockers. One of them had an umbrella.', none: 'Nobody went near pier nine on Friday. There was a cat.', good: 'Your own truck came over the bridge at midnight with its lights on.', does: (c) => pay(c.w, era(c.w, 620), 'a truck that nobody was looking at') },
  safe: { say: 'It\'s all in the wall behind the boiler at the old laundry. I wouldn\'t trust a bank with it.', came: 'Somebody has taken the wall down at the old laundry. The whole wall. They\'ve left a receipt.', none: 'The old laundry still has all its walls.', good: 'While they were at it, six boxes left your place by the front door.', does: quiet(12) },
  peace: { say: 'I\'m getting too old. After Christmas I\'m finished, and it all goes to the boys. I mean it this time.', came: 'The car that\'s been outside your house for a year has gone. The neighbours have been asking after it.', none: 'The car is still outside your house. They\'ve bought a cushion.', good: 'Nobody has followed you anywhere for nine days. You went to the pictures.', does: (c) => { me(c.w).heat = lim((me(c.w).heat ?? 0) - 18); quiet(6)(c); } },
  man: { say: 'He\'s been talking to them. I\'m not saying who. He\'s got a moustache.', came: 'They\'ve moved a man of theirs out of the city overnight. You\'d never have known that he was theirs. He had a moustache.', none: 'You\'ve now got four men who\'ve shaved.', good: 'There\'s one fewer person writing down who comes to your door.', does: quiet(10) },
  crate: { say: 'It\'s coming in with the oranges. Tuesday\'s boat, not Monday\'s.', came: 'They opened nine hundred crates of oranges on Tuesday, by hand. They\'d nowhere to put them. The whole street has got oranges.', none: 'Tuesday\'s boat came in, and nobody even counted the oranges.', good: 'Monday\'s boat had been very quiet.', does: (c) => { pay(c.w, era(c.w, 450), 'Monday\'s boat'); known(c.w, mine(c.w), 2, 0); } },
};
/** What somebody says who hasn't been told that he ought to be careful. */
export const LEAKS = ['{man} told the whole room what\'s in the garage. You hadn\'t told {man.him} not to.', '{man} did an impression of the man who brings the envelopes, with his name.', '{man} asked across the table whether the thing on Tuesday was still on. You said that the dentist had cancelled.', '{man} counted the month out loud. {man.He} does it to help {man.him} think.', '{man} wanted to know why nobody was talking about the warehouse.'];
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** How well somebody says a line that has been written for him. */
export const acting = (p: Person) => p.skills.presence * 0.6 + p.skills.discretion * 0.4;
