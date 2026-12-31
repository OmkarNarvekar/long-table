// Two letters about who lives where: one of his own who has nowhere to sleep, and one who would like to live somewhere else.
import { Card } from '../../cards/card';
import { Bond, Slight, Standing } from '../../cards/results';
import type { Stage } from '../../cards/stage';
import { NotePart, PersonPart, SumPart } from '../../directors/parts';
import type { Pitch } from '../../director';
import { era, free, lim, loyalty, P, type Ctx, type Person, type World } from '../kit';
import { beds, bedFor, sleeps } from './mind';
import { bunkIn, CART } from './move';
import { homesOf, settle, under } from './where';

class Of extends PersonPart {
  constructor(private readonly few: (w: World) => (Person | undefined)[]) { super({ age: [14, 90] }); }
  protected pool({ w }: Ctx) { return this.few(w).filter((p): p is Person => !!p); }
}
const cart = () => new SumPart(({ w }) => era(w, CART));
/** No money, nobody of his own, and somewhere worse to sleep. */
export const homeless = (w: World) => under(w).filter((p) => free(w, p) && bedFor(w, p) && p.wealth < era(w, 350));
export const goer = (w: World) => { const g = w.v2?.homes?.going, p = g && P(w, g.id); return p && free(w, p) ? p : undefined; };
const goes = (s: Stage) => { const h = homesOf(s.w), g = h.going, p = s.p('who'); if (g && p) settle(s.w, p, g.to, g.why); h.going = undefined; };
const stays = (s: Stage) => { const h = homesOf(s.w), p = s.p('who'); if (p) h.since[p.id] = s.w.day; h.going = undefined; };

export const BED = new Card('v2_hm_bed', {
  cast: { who: new Of(homeless), cost: cart() }, stamp: 'ON THE STAIRS', art: 'door', mood: 'warm', size: 0.35, title: ['{who} hasn\'t got anywhere to sleep', 'There\'s somebody asleep on the stairs'],
  words: [
    `{who.name} has been sleeping in the back of a laundry. It was warm, {who.he} said, and you got used to the noise. On Tuesday they changed the lock.\n\n{who.He} is holding a paper bag with everything in it. There's a shirt, and a clock.`,
    `The landlady put {who.name}'s things in the street this morning, and it rained on them. It was about the rent, and also about a trombone.\n\n{who.He} isn't asking. {who.He} mentioned it three times.`,
    `Somebody fell over {who.name} on your stairs at five this morning. {who.He} had been there since two, and hadn't liked to knock.\n\nThe room {who.he} had was over a stable, and the stable has gone.`,
  ],
  auto: 'rent', answers: {
    bed: { say: `"There's a bed upstairs."`, if: ({ w }: Stage) => beds(w) > 0, hint: `{who.He}'d eat at your table, and be there when somebody came to the door.`, does: [(s) => { const p = s.p('who'); if (p) bunkIn(s.c, p); }], ends: `{who.He} put the clock next to the bed, and wound it. You can hear it from the kitchen.` },
    rent: { say: `Find {who.him} a room, and pay for it. {cost}.`, cost: 'cost', hint: `It'd be near you.`, does: [new Bond('who', 'v2_hm_rent', 9), (s) => { const p = s.p('who'); if (p) settle(s.w, p, s.you.hood, 'because you found the room'); }], ends: `It's got a window and a hook. {who.He} went in and out of the door twice, to try the key.` },
    no: { say: `"You'll find something."`, hint: `{who.He} would.`, does: [new Slight('who', 'v2_hm_nobed', 6)], ends: `{who.He} said that {who.he} would, and picked up the bag by the bottom, because of the rain.` },
  },
});
export const GOING = new Card('v2_hm_going', {
  cast: { who: new Of((w) => [goer(w)]), to: new NotePart(({ w }) => { const g = homesOf(w).going; return g ? w.hoods[g.to].name : 'the next street'; }), why: new NotePart(({ w }) => homesOf(w).going?.why ?? 'for a change'), cost: cart() },
  stamp: 'BY THE WAY', art: 'street', mood: 'plain', size: 0.3, title: ['{who} is thinking of moving', '{who} has been to look at a flat'],
  words: [
    `{who.name} has seen a place in {to}. {who.He} wants to go {why}. {who.He} told you about the taps first. Hot and cold, {who.he} said, and both of them work.`,
    `It took {who.name} until the coffee to get to it. There's a flat in {to}. {who.He}'d be going {why}, and it's nothing to do with you.\n\n"It's only {to}," {who.he} said. "It isn't the moon."`,
    `You heard it from the man with the cart, who had been asked for a price. {who.name} would like to live in {to}. {who.He} says that it's {why}.`,
  ],
  auto: 'go', answers: {
    go: { say: `"Then go."`, hint: `{who.He}'d work for you just the same, and count as yours in {to}.`, does: [goes, new Bond('who', 'v2_hm_let_go', 4)], ends: `{who.He} went on Saturday. {who.He} has sent word that the taps are a disappointment.` },
    pay: { say: `Pay for the cart. {cost}.`, cost: 'cost', hint: `You'd have somebody in {to} who owes you one.`, does: [goes, new Bond('who', 'v2_hm_rent', 9)], ends: `Two trips, and the second was all saucepans. {who.He} waved to you from the top of it.` },
    stay: { say: `"I'd sooner have you here."`, hint: `It goes by what {who.he} thinks of you.`, goes: [
      { odds: (s) => { const p = s.p('who'); return p ? lim(0.4 + loyalty(s.w, p.id, s.you.id) / 80, 0.15, 0.95) : 0.5; }, does: [stays, new Standing(1)], ends: `{who.He} thought about it with {who.his} mouth full. "They're only taps," {who.he} said.` },
      { does: [goes, new Slight('who', 'v2_hm_held', 6)], ends: `{who.He} said that {who.he}'d think about it. On Saturday there was a cart outside {who.his} door, and {who.he} didn't look round.` }] },
  },
});
export function reasons({ w }: Ctx): Pitch[] {
  const out: Pitch[] = []; if (goer(w)) out.push({ scene: GOING, weight: 3, matters: 0.5 });
  if (homeless(w).length) out.push({ scene: BED, weight: sleeps(w) ? 1.6 : 0.8, matters: 0.4 }); return out;
}
