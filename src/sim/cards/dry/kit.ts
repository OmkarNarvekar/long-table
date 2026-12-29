// What the chapters of the Dry Years share: the story they belong to, the people who come back, and how it stands between them.
import { RACKETS } from '../../data/rackets';
import { Before, chapters, FromBefore, madeBy, paidBy, type Saga, yearsOf } from '../../directors/saga';
import { numberWord } from '../../text';
import { addWords } from '../say';

export const DRY = 'dry';
/** The year that it is all legal again. The trade says when that is, for the whole city: the story only lives through it. */
export const LEGAL = RACKETS.bootlegging.to;
export const chapter = chapters(DRY, { stamp: 'THE DRY YEARS', art: 'crane', needs: ['in the life'], domain: undefined });

/** The story is made of these chapters, and they ask it what it owes, so it is handed over when it is there. */
let story: Saga;
export const tells = (s: Saga) => (story = s);
/** What it has brought in since the last letter. */
export const made = () => madeBy(() => story);
/** What it has brought in, in all the years. */
export const total = () => paidBy(() => story);

/** Whoever had the copper to begin with, and the man with the boat. */
export const cook = (optional = false) => new FromBefore({ optional });
export const captain = (optional = false) => new FromBefore({ optional, sex: 'm' });
/** What sort of partner he was: halves, or by leaning, or it went up to the outfit. */
export const how = () => new Before(DRY, { half: ['still:half', 'sold:halves'], lean: 'still:lean', up: 'still:up' });
/** Whether there is a boat in it. */
export const boat = () => new Before(DRY, { share: 'boat:buy', loads: 'boat:load' }, 'none');
/** Whether the man on the beat is looked after. */
export const beat = () => new Before(DRY, { paid: 'badge:pay', drinks: 'badge:case' }, 'sore');

/** What he did when everybody could see that it was ending. */
export const plan = () => new Before(DRY, { sold: 'last:sell', licence: 'last:licence', stock: 'last:stock' }, 'none');

addWords({ dryyears: (s) => { const n = yearsOf(s, DRY); return n === 1 ? 'one year' : `${numberWord(n)} years`; } });
