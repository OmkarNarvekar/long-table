// The premises a kind of work turns up as, and the loose ends it leaves. (Filled in below; see Twist and Lead in jobs.ts.)
import type { Lead, Twist } from './jobs';

export const TWISTS: Record<string, Twist[]> = {
  payroll: [
    { key: 'ice', blurb: 'The ice and coal yard on {street} pays its drivers in cash on Saturday mornings, and the man who carries the satchel is sixty and walks.' },
    { key: 'shipyard', blurb: 'The shipyard pays off on the pier at four o\'clock, in envelopes, with two watchmen and a dog.', docks: true, heat: 3, pay: 1.2, label: 'Take the shipyard payroll' },
    { key: 'christmas', blurb: 'The week before Christmas the plant on {street} pays double wages and a turkey voucher, and there has never been so much cash on the premises.', months: [10, 11], pay: 1.4, heat: 3,
      approach: { key: 'turkey', label: 'As the men who deliver the turkeys', hint: 'A van, white coats, and nobody looks at a man carrying a box.', skill: 'cunning', odds: 0.05 } },
  ],
};

export const LEADS: Record<string, Lead[]> = {
  payroll: [{ def: 'warehouse', chance: 0.5, note: 'A man who works the loading dock at {place} noticed the cars on payday, and he has a friend with a warehouse that nobody watches.' }],
};
