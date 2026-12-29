// Word of trouble, as the paper has it: one line for whoever outside his own house has something on his hands, as far as he has heard.
// What he could do for each of them is in the Ledger, under the same name. In his own house it is news like any other.
import { clippings, dated, opening, type Routine } from '../paper';
import { openTroubles, troubleShort } from '../troubles';
import { P } from '../world';
import { free } from './kit';

/** How many are named. The rest of them are in the Ledger. */
const NAMED = 2;
/** For so many days after nobody helped, the line says what became of it. */
const AFTER = 14;
const stop = (s: string) => (/[.!?…”"]$/.test(s) ? s : `${s}.`);

export const WORD: Routine = {
  key: 'word', label: 'Word of trouble', owns: ['trouble'], page: { key: 'ledger', at: ['ledger.word'], label: 'What you could do' },
  tip: 'People you have heard about who have something on their hands. Put it right for one of them, and he owes you a favour. Leave it, and somebody else might. What you could do about each of them is in the Ledger.',
  line: (w) => {
    const pl = P(w, w.player.charId);
    if (!free(w, pl)) return undefined;
    const open = openTroubles(w).filter((t) => t.heard && P(w, t.who)?.houseId !== pl.houseId).map((t) => ({ day: t.since, says: troubleShort(w, t) }));
    // (when it goes badly it is written up without a headline)
    const lost = clippings(w, 'trouble', AFTER).filter((e) => !e.head).map((e) => ({ day: e.day, says: opening(e.text, 130) }));
    return [...open, ...lost].sort((a, b) => b.day - a.day).slice(0, NAMED).map((x) => stop(x.says)).join(' ') || undefined;
  },
  logged: 'What you heard',
  log: (w) => clippings(w, 'trouble', 93).map((e) => dated(e.day, e.text)),
};
