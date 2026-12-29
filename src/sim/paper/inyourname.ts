// What the player's people settle for him: the letters he has handed over, and everything that comes while he is overseas. They answer
// a good many in a month, and he has said he doesn't want to be asked, so all of it is one line on the paper and a short log.
import { Cap, numberWord } from '../text';
import type { ChronicleEntry } from '../types';
import { clippings, dated, opening, stops, type Routine } from './index';

const KIND = 'delegated';
/** What the letter was called: it is the first thing that is written down about it, and the answer that was given comes after. */
const titleOf = (e: ChronicleEntry) => opening(e.text.slice(0, stops(e.text)[0]), 60).replace(/[.!?]$/, '');
export const IN_YOUR_NAME: Routine = {
  key: 'name', label: 'Done in your name', owns: [KIND], page: { key: 'family', at: ['runs', 'chart', 'f.auto'], label: 'Who runs what' },
  tip: 'The letters you have handed over, which your people answer without stopping the clock. They are counted here, and every one is written down in the Chronicle. Take any of it back on the Family page.',
  line: (w) => {
    const l = clippings(w, KIND, 31);
    if (!l.length) return undefined;
    const last = `“${titleOf(l[0])}”`;
    return l.length === 1 ? `One thing was settled for you this month: ${last}.` : `${Cap(numberWord(l.length))} things were settled for you this month. The last was ${last}.`;
  },
  log: (w) => clippings(w, KIND, 93).map((e) => dated(e.day, e.text)),
};
