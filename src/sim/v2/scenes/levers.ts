// The Back Room's levers for the set pieces and the Annex.
import type { CheatDef } from '../cheats';
import { free, isAlive, me, P, type Z } from '../kit';
import { director } from '../../director';
import { nm } from '../../text';
import { ASKS_SHELF } from '../annex/asks';
import { LONG_SHELF } from '../annex/long';
import { annexOf } from '../annex/state';
import { begin, canBegin, scenesNow, tellNext } from './kit';
import { SHELVES } from './shelves';

const here = (z: Z) => (!free(z.w, me(z.w)) ? 'Not from where you are.' : undefined);
const running = (z: Z) => scenesNow(z.w).open.find((r) => r.next !== undefined && z.w.people[r.you]);
const noticed = (how: string, label: string, hint: string): CheatDef => ({ label, hint, can: (z) => here(z) ?? (annexOf(z.w) ? 'They\'ve been already.' : undefined), run: (z) => {
  director.callOut(z.c, { what: 'noticed', about: { how, sure: 'yes' } }); const a = annexOf(z.w); return a ? `${nm(P(z.w, a.contact)!)} has your name, and will come in a few weeks.` : 'Nobody could be found to come.';
} });
const years = (y?: readonly [number, number]) => (!y ? '' : y[0] <= 1920 && y[1] >= 2019 ? '' : y[0] <= 1920 ? ` Until ${y[1]}.` : y[1] >= 2019 ? ` From ${y[0]}.` : ` ${y[0]} to ${y[1]}.`);
type Drawer = { key: string; label: string; tip: string; cheats: Record<string, CheatDef> };
/** A drawer for each shelf of stories, and one for whatever is going on. */
export const sceneLevers: Drawer[] = [
  ...[...SHELVES, ASKS_SHELF, LONG_SHELF].map((shelf): Drawer => ({ key: `tales_${shelf.key}`, label: shelf.label, tip: shelf.tip, cheats: Object.fromEntries(shelf.stories.filter((s) => (s.def.years?.[1] ?? 1) > 0).map((s): [string, CheatDef] => [s.id, { label: s.def.name ?? s.id, hint: `${s.def.about ?? 'It begins today, if the city has everybody that it needs.'}${years(s.def.years)}`, can: (z) => here(z) ?? (canBegin(z.c, s) ? undefined : `Not in this year, or you've had it.${years(s.def.years)} ${s.def.about ?? ''}`), run: (z) => (s.def.arranges?.(z.c), begin(z.c, s) ? 'It has begun.' : 'The city hasn\'t got everybody that it needs.') }])) })),
  { key: 'scenes', label: 'THE STORY THAT IS GOING ON, AND THE ANNEX', tip: 'A set piece goes on for months, in chapters. The Annex is the government\'s other telephone.', cheats: {
    next: { label: 'The next chapter, now', hint: 'Don\'t wait the weeks out.', can: (z) => here(z) ?? (running(z) ? undefined : 'There\'s nothing going on.'), run: (z) => { const r = running(z)!; r.day = z.w.day; for (const d of r.due) d.day = Math.min(d.day, z.w.day + 1); tellNext(z.c, r); return 'It\'s on the desk.'; } },
    caught: noticed('caught', 'The Annex: you were caught', 'They come because of something you did badly.'),
    knew: noticed('knew', 'The Annex: you were too good', 'They come because of something you did well.'),
    owe: { label: 'The Annex owes you one', hint: 'Spend it on the page about the law.', can: (z) => { const a = annexOf(z.w); return !a || !isAlive(P(z.w, a.contact)) ? 'They haven\'t been to see you.' : undefined; }, run: (z) => { annexOf(z.w)!.owed++; return 'They owe you one more.'; } },
  } },
];
