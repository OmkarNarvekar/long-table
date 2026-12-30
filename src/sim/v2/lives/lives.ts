// The honest lives that aren't a shop, a set of books or a lawyer's stairs. This only knows that there are some: each of them is an object that
// says what's its own (kit.ts), and the menu, the page, the night and the start all ask whichever one he's living.
import { evOpt as opt } from '../../events';
import { nm } from '../../text';
import { Live } from '../../cards/live';
import type { Stage } from '../../cards/stage';
import { director, type StandIn } from '../../director';
import { Caller } from '../../directors/caller';
import { CROOKED } from '../crooked';
import { addPay } from '../openly';
import { P, type Ctx, type Part, type World } from '../kit';
import { BANK } from './bank/bank';
import { BANK_LETTERS } from './bank/letters';
import { FIRM } from './build/build';
import { HALL } from './hall/hall';
import { HALL_LETTERS } from './hall/letters';
import { PRESS } from './press/press';
import { PRESS_LETTERS } from './press/letters';
import { BUILD_LETTERS } from './build/letters';
import type { Life } from './kit';

export const LIVES = [BANK, FIRM, HALL, PRESS] as unknown as Life[];
export const lifeOf = (w: World): Life | undefined => LIVES.find((l) => l.holds(w));
export const inLife = (w: World): boolean => !!lifeOf(w)?.on(w);
/** He lives like that, and he's in nobody's outfit. */
export const ownLife = (w: World): Life | undefined => LIVES.find((l) => l.own(w));
const NOT_HIS: StandIn = { takes: (c, s) => !!ownLife(c.w) && CROOKED.test(s.id) };
/** Who comes to him about it, whichever of them it is. A new one only has to say who (`calls`). */
export const LIFE_CALLS = new Caller('the honest life that he lives', { offers: (c) => LIVES.flatMap((l) => l.offered(c)) });
const LETTERS = [...BANK_LETTERS, ...BUILD_LETTERS, ...HALL_LETTERS, ...PRESS_LETTERS];

/** Whoever comes after him. */
class NextOne extends Live<Life> { protected matter(s: Stage) { const l = LIVES.find((x) => x.key === s.x.life), b = l?.of(s.w); return b && b.who !== s.w.player.charId ? l : undefined; } }
const NEXT = new NextOne('v2_l_heir', {
  mood: 'plain', size: 0.45, waits: null, stamp: 'THE SAME NAME', art: 'table', title: 'There\'s an empty chair', words: ({ w, x }, l) => `${nm(P(w, Number(x.dead)))} used to sit in it. Everything's as it was left: ${l.of(w)!.log.at(-1) ? `the last thing that was written down is, "${l.of(w)!.log.at(-1)!.t}"` : 'there\'s a pencil on the desk, and it\'s been sharpened.'}\n\nThe name on the door is your name as well. There are people outside who've read it, and they're waiting to see if you'll come in.`,
  choices: () => [opt('yes', 'Sit down in it', 'Some of them will stay with you. They\'d want to see.'), opt('no', 'Take the name off the door', 'You\'ve got your own things to do. It would be over.')], auto: 'yes',
  chosen: ({ c, w }, l, k) => { const b = l.of(w)!; if (k === 'yes') { b.who = w.player.charId; b.name *= 0.62; l.heir(c, b); return 'The chair was the wrong height. You\'ve left it like that.'; } b.who = -1; return 'It took one man with a scraper, and about ten minutes.'; },
});

export const lifeBrief = (w: World) => { const l = lifeOf(w); return l ? { on: l.own(w), key: l.key, label: l.label, open: l.on(w) } : undefined; };
const each = (f: (l: Life, c: Ctx) => void) => (c: Ctx) => { for (const l of LIVES) f(l, c); };
export const lives: Part = {
  key: 'lives', wire: () => { for (const x of [...LETTERS, NEXT]) director.add(x); director.standBy(NOT_HIS); director.hire(LIFE_CALLS); addPay((w) => { const l = lifeOf(w); return l ? [{ t: l.label, n: l.income(w, l.of(w)!) }] : []; }); },
  begin: (c, o, year) => { const l = LIVES.find((x) => x.path === (o.path as string)); if (!l) return false; l.begin(c, o, year); return true; },
  day: each((l, c) => l.tick(c)), month: each((l, c) => l.monthly(c)),
  pages: { living: (z) => { const l = lifeOf(z.w), b = l?.of(z.w); return l && b ? { ...l.head(z.w), life: l.key, ...l.page(z, b) } : null; }, livingnow: (z) => { const l = lifeOf(z.w); return l?.on(z.w) ? l.now(z, l.of(z.w)!) : null; } },
  commands: { living: (c, arg) => { const l = lifeOf(c.w); return l?.on(c.w) ? l.press(c, l.of(c.w)!, arg) : undefined; } }, holding: inLife,
  keep: (w) => LIVES.flatMap((l) => { const b = l.of(w); return b ? l.people(b).filter((x): x is number => x !== undefined && x >= 0) : []; }),
};
