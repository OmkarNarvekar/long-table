// What the player's people settle for him: the letters he has handed over, and everything that comes while he is overseas. They answer
// a good many in a month, and he has said he doesn't want to be asked, so all of it is one line on the paper and a short log.
import { dateOf, MONTHS } from '../calendar';
import { Cap, numberWord } from '../text';
import type { ChronicleEntry, World } from '../types';
import { opening, type Routine } from './index';

const KIND = 'delegated';
function since(w: World, days: number): ChronicleEntry[] {
  const out: ChronicleEntry[] = [];
  for (let i = w.chronicle.length - 1; i >= 0 && w.day - w.chronicle[i].day <= days; i--) if (w.chronicle[i].kind === KIND) out.push(w.chronicle[i]);
  return out;
}
export const IN_YOUR_NAME: Routine = {
  key: 'name', label: 'Done in your name', owns: [KIND], page: { key: 'family', at: ['runs', 'chart', 'f.auto'], label: 'Who runs what' },
  tip: 'The letters you have handed over, which your people answer without stopping the clock. They are counted here, and every one is written down in the Chronicle. Take any of it back on the Family page.',
  line: (w) => {
    const l = since(w, 31);
    if (!l.length) return undefined;
    const last = `“${opening(l[0].text, 60).replace(/[.!?]$/, '')}”`;
    return l.length === 1 ? `One thing was settled for you this month: ${last}.` : `${Cap(numberWord(l.length))} things were settled for you this month. The last was ${last}.`;
  },
  log: (w) => since(w, 93).map((e) => { const t = dateOf(e.day); return { head: `${MONTHS[t.m].slice(0, 3)} ${t.d}`, text: e.text }; }),
};
