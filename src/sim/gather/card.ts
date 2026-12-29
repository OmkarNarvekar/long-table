// An invitation: a wedding, a wake, the boss's table, the saint's day. Whoever is giving it, he may go with a fat envelope or a fair one or
// a thin one, let it go the way it usually goes, send one without himself, or stay at home. A letter gives its host, its place and its words.
import type { Cast, Part } from '../director';
import { dollars as cash } from '../directors/parts';
import { MANNERS, mannerOf } from '../manner';
import type { Decision, DecisionOption, Person, RoomKind, World } from '../types';
import { hoursLeft, isAlive, P, remember, spendHours, type Ctx } from '../world';
import { evOpt as opt } from '../events';
import { fmtMonth } from '../calendar';
import { Live } from '../cards/live';
import type { Stage } from '../cards/stage';
import { somebody, taken } from '../talk/card';
import { playEvening } from './auto';
import { fair, ROOMS } from './kit';
import { openRoom } from './run';
import { spent } from './beats2';

type Opt = Decision['options'][number];
const amounts = (w: World, me: Person) => { const n = fair(w, me); return { thin: Math.max(1, Math.round(n * 0.4)), fair: n, fat: Math.round(n * 2.5 / 5) * 5 || n * 2 }; };
const eve = (w: World, k: RoomKind) => { const n = Math.min(hoursLeft(w), ROOMS[k].hours); return n >= hoursLeft(w) ? 'It takes the rest of the day.' : `It takes ${n} hours.`; };
const GAVE: Record<string, number> = { fat: 3, fair: 2, thin: 1, bare: 0, usual: 2 };

export interface EveningDef {
  kind: RoomKind;
  stamp: string; art: string;
  waits: number | null;
  cast: Record<string, Part>;
  title: (s: Stage, host: Person) => string;
  /** Without the date, which goes in front. */
  words: (s: Stage, host: Person) => string;
  auto: 'send' | 'away';
  /** The answer that stays at home. */
  away: (s: Stage, host: Person) => { label: string; hint: string };
  /** What sending something is called, where it can be done. */
  send?: (s: Stage, host: Person) => string;
  /** It is a house that sits, and takes food. */
  sits?: (host: Person) => boolean;
  /** Done whatever is answered. */
  first?: (s: Stage, host: Person) => void;
  /** Why there is nothing to go to any more. */
  off?: (s: Stage, host: Person) => string | undefined;
  /** What the evening is, when he goes. */
  room: (s: Stage, host: Person) => { title: string; about: number[]; place?: number; at?: string };
  /** What comes of not going: he stayed at home, or (`send`) sent something. */
  home: (s: Stage, host: Person, key: string) => string;
}

export class Evening extends Live<Person> {
  constructor(id: string, private readonly ev: EveningDef) {
    super(id, {
      stamp: ev.stamp, art: ev.art, waits: ev.waits, cast: ev.cast, evening: true, auto: ev.auto,
      title: ev.title,
      words: (s, h) => `${fmtMonth(s.w.day)}. ${ev.words(s, h)}`,
      choices: (s, h) => this.envelopes(s, h),
      chosen: (s, h, k) => this.answered(s, h, k),
    });
  }
  protected matter(s: Stage) { return s.p('host'); }
  who(x: Cast) { return somebody(super.who(x)); }
  uses(x: Cast) { return taken(super.uses(x)); }

  protected envelopes(s: Stage, h: Person): DecisionOption[] {
    const { w } = s, me = s.you, kind = this.ev.kind, sits = !!this.ev.sits?.(h), n = amounts(w, me);
    const pay = (key: string, label: string, v: number, hint: string): Opt => { const short = me.wealth < v; return { ...opt(key, `${label} (${cash(v)})`, hint, short ? 'You haven\'t got it.' : undefined), off: short }; };
    const say: Record<RoomKind, [string, string, string]> = {
      wedding: ['Go, with a fat envelope', 'Go, with a fair one', 'Go, with a thin one'], wake: ['Go, with a fat envelope for the family', 'Go, with a fair one', 'Go, with a thin one'],
      feast: ['Pin on a note that they\'ll read out twice', 'Pin on what a man in your place pins on', 'Pin on a small one, folded'], table: ['Go, with something in a velvet box', 'Go, with good brandy, and something for the children', 'Go, with a box of pastries'],
      party: ['Go', 'Go', 'Go'],
    };
    if (me.sex === 'f') say.feast[1] = 'Pin on what a woman in your place pins on';
    if (sits) say.wake = ['Go, with enough food for the week', 'Go, with a platter from the good place', 'Go, with a sponge cake'];
    const [fat, mid, thin] = say[kind], hint: Record<RoomKind, [string, string]> = {
      wedding: ['It will be opened before you have your coat off.', 'Somebody will hold it up to the light.'], wake: ['Somebody will have to sit down.', 'There is a man whose job it is to hold them up to the lamp.'],
      feast: ['The whole street hears the number.', 'They read them all out, the small ones too.'], table: ['It will go round the table before the soup does.', 'There will be nine other boxes of pastries.'], party: ['', ''],
    };
    if (sits) hint.wake = ['It will feed the whole stair.', 'There will be nine other sponge cakes.'];
    // a man who hasn't got even the small one can still go: it is noticed, and it is a great deal better than an empty chair
    const bare: Opt = { ...opt('bare', kind === 'feast' ? 'Go, and pin on nothing' : 'Go, with nothing in your hands', `They will notice. They would notice more if you stayed at home. ${eve(w, kind)}`), off: false };
    return [
      this.usual(w),
      pay('fat', fat, n.fat, hint[kind][0]), pay('fair', mid, n.fair, `Nobody will mention it, and that's as it should be. ${eve(w, kind)}`), me.wealth < n.thin ? bare : pay('thin', thin, n.thin, hint[kind][1]),
      ...(this.ev.send ? [this.sendIt(s, this.ev.send(s, h))] : []), this.atHome(s, h),
    ];
  }
  /** He goes, and it is played the way that he likes them. */
  protected usual(w: World): Opt { const man = MANNERS[mannerOf(w)]; return { ...opt('usual', `Go, and let it go the way it usually does (${man.label.toLowerCase()})`, `${man.hint} You are told afterwards what was said.`), off: false }; }
  protected sendIt(s: Stage, label: string): Opt { const me = s.you, n = fair(s.w, me), short = me.wealth < n; return { ...opt('send', `${label} (${cash(n)})`, 'It is correct, and it isn\'t the same.', short ? 'You haven\'t got it.' : undefined), off: short }; }
  protected atHome(s: Stage, h: Person): Opt { const a = this.ev.away(s, h); return opt('away', a.label, a.hint); }

  protected answered(s: Stage, h: Person, k: string): string | undefined {
    this.ev.first?.(s, h);
    const off = this.ev.off?.(s, h);
    if (off) return off;
    return k in GAVE && isAlive(h) ? this.goTo(s, h, k) : this.ev.home(s, h, k);
  }
  /** Go in at the door, or say how it went if the door will not open. */
  protected goTo(s: Stage, h: Person, k0: string): string | undefined {
    const { c, w } = s, me = s.you, am = amounts(w, me), want = MANNERS[mannerOf(w)].gift, o = { kind: this.ev.kind, host: h.id, ...this.ev.room(s, h) };
    const k = k0 !== 'usual' ? k0 : me.wealth >= am[want] ? want : me.wealth >= am.fair ? 'fair' : me.wealth >= am.thin ? 'thin' : 'bare', n = k === 'bare' ? 0 : am[k as 'fat' | 'fair' | 'thin'];
    if (n) spent(w, me, n, o.title);
    const to = P(w, o.host);
    if (isAlive(to)) to.wealth += n;
    const r = openRoom(c, { ...o, gave: GAVE[k] });
    if (r) { spendHours(w, Math.min(hoursLeft(w), ROOMS[o.kind].hours)); if (k0 === 'usual') playEvening(c); return undefined; }
    return `By the time you got there it was over, and they were stacking the chairs. ${n ? 'You left the envelope with a cousin.' : 'You stacked some.'}`;
  }
}
/** He didn't come, and it is remembered. */
export const stayed = (c: Ctx, host: Person, weight: number) => { remember(c.w, host.id, c.w.player.charId, { kind: 'slight', act: 'did_not_come', w: weight }); };
/** An envelope, and his regrets. */
export function sent(c: Ctx, host: Person, title: string): void {
  const me = c.w.people[c.w.player.charId], n = fair(c.w, me);
  spent(c.w, me, n, title); host.wealth += n;
  remember(c.w, host.id, me.id, { kind: 'esteem', act: 'sent_an_envelope', w: 4 });
}
