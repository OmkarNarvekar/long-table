// Every prosecutor has one small vanity, and writes with it. It is on the note that he sends you after your first case, on the receipts he
// shouldn't have written, and on the papers he would like you to use. Keep both, and one day you can read them to him.
import { Table } from '../kit';

export interface Habit {
  key: string;
  /** What he says about it, in the note. */ boast: string;
  /** What a thing looks like when he has made it. */ mark: string;
  /** Left on a paper that he has been at. */ smudge: string;
  /** What he says when he is shown the first one, and what you say when you have shown him the second. */ shift: string; you: string;
  /** A paper that seems to help him, and doesn't matter. */ spare: { name: string; text: string };
  headline: string; to?: number;
}
export const HABITS = new Table<Habit>([
  { key: 'pen', boast: 'Nobody uses this pen but me. It was my father\'s.', mark: 'It\'s in green ink.', smudge: 'Somebody has gone over the date in green ink.',
    shift: 'Anybody could have written that. I lend my pen to the whole office. I always have.', you: 'You lend it to everybody. But you wrote to me once, to say that you never do.',
    spare: { name: 'Stationer\'s bill', text: 'City Hall. One dozen bottles of ink, green, for the use of any office that asks.' }, headline: 'The Green Pen' },
  { key: 'machine', to: 1988, boast: 'Please excuse the letter e. It has been crooked since law school, and nobody else is allowed to touch the machine.', mark: 'It\'s typed, and every e is crooked.', smudge: 'The date has been typed over, and the e is crooked.',
    shift: 'There are forty typewriters in that building, and any clerk can use mine. They do it all the time.', you: 'You wrote to me once, to say that nobody else is allowed to touch it.',
    spare: { name: 'Repair man\'s bill', text: 'City Hall. Nine typewriters, cleaned and oiled. Several bent letters. No charge for the sandwich found in the last one.' }, headline: 'The Crooked E' },
  { key: 'sheet', boast: 'The paper was my grandmother\'s. There were two hundred sheets, and I count them.', mark: 'It\'s on lavender notepaper.', smudge: 'There\'s a scrap of lavender paper stuck to the back.',
    shift: 'It\'s notepaper. They sell it in every shop in the city.', you: 'You wrote to me once, to say that it was your grandmother\'s, and that you count it.',
    spare: { name: 'Shop catalogue', text: 'Notepaper. White, cream, blue, lavender (now only to order). Matching envelopes.' }, headline: 'Grandmother\'s Notepaper' },
]);
