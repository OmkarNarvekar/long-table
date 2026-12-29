// Who answers a letter when the player doesn't: his family while he is overseas, his own people when he has handed the work over, and habit,
// when he has said how he likes his evenings. The Director asks each of them in turn before it puts anything on the desk.
import type { StandIn } from '../director';
import { optionWords } from '../events';
import { misjudges } from '../feared';
import { members } from '../outfits';
import { tidy } from '../prose';
import { nm } from '../text';
import type { Delegation, Person } from '../types';
import { chron, isAlive, type Ctx } from '../world';
import { OldLetter } from './old';

const me = (c: Ctx) => c.w.people[c.w.player.charId];

/** Away at the war: the family answers everything, and the letters wait in a shoebox for the soldier to come home. */
export const OVERSEAS: StandIn = {
  takes(c, s, x) {
    const { w } = c, pl = me(c);
    if (!(s instanceof OldLetter) || s.spec.overseas || !isAlive(pl) || !pl.away || pl.away.until <= w.day) return false;
    const { spec } = s, opts = spec.options(c, x), key = spec.auto ? spec.auto(c, x) : opts.find((o) => !o.off)?.key;
    const title = spec.title(c, x), out = key ? spec.resolve(c, x, key) : undefined;
    chron(w, { kind: 'delegated', text: `${title.replace(/[.!?]$/, '')}. You were overseas; your people dealt with it.${out ? ' ' + out : ''}`, people: [pl.id], houses: [w.player.houseId], weight: 1, public: false });
    return true;
  },
};

const CHAIR: Record<keyof Delegation, string> = { table: 'consigliere', street: 'underboss', war: 'underboss', commission: 'consigliere', factions: 'underboss', notices: '', seats: 'consigliere', law: 'consigliere' };
/** The man in the chair if there is one, else the nearest thing to it. */
function inTheChair(c: Ctx, d: keyof Delegation): Person | undefined {
  const p = me(c);
  if (!p || p.outfitId === null) return undefined;
  const m = members(c.w, c.w.outfits[p.outfitId]).filter((x) => x.id !== p.id);
  return m.find((x) => x.rank === CHAIR[d]) ?? m.find((x) => x.rank === 'underboss') ?? m.find((x) => x.rank === 'consigliere') ?? m.filter((x) => x.rank === 'capo').sort((a, b) => b.standing - a.standing)[0];
}
/** He has handed that part of the business over. */
export const HANDED_OVER: StandIn = {
  takes(c, s, x) {
    const { w } = c, pl = me(c), dom = s instanceof OldLetter ? s.domain : undefined;
    if (!(s instanceof OldLetter) || !dom || !w.player.delegate?.[dom] || !isAlive(pl)) return false;
    const { spec } = s, title = spec.title(c, x), text = tidy(spec.text(c, x));
    let key = s.choice(c, x);
    const who = dom === 'notices' ? undefined : inTheChair(c, dom);
    // how good a man he put in the chair decides how often it is answered wrong; what could cost him the chair itself is left alone
    let badly = false;
    if (who && pl.rank === 'boss' && dom !== 'factions' && c.rng.chance(misjudges(w, who, pl))) {
      const other = spec.options(c, x).filter((o) => !o.off && o.key !== key);
      if (other.length) { key = c.rng.pick(other).key; badly = true; }
    }
    const opt = spec.options(c, x).find((o) => o.key === key);
    const out = key ? spec.resolve(c, x, key) : undefined;
    const said = opt && opt.key !== 'ok' ? optionWords(opt.label).text : '';
    const line = dom === 'notices'
      ? `${title.replace(/[.!?]$/, '')}. ${text.replace(/^[A-Z][a-z]+ \d{4}\. /, '')}`
      : `${title.replace(/[.!?]$/, '')}. ${who ? `${nm(who)} answered for you${badly ? ', and it was not the answer you would have given' : ''}` : 'Your people answered for you'}${said ? `: “${said}”` : ''}.${out ? ' ' + out : ''}`;
    chron(w, { kind: dom === 'notices' ? 'notice' : 'delegated', text: line, people: [pl.id, ...(who ? [who.id] : [])], houses: [w.player.houseId], weight: 1, public: false });
    return true;
  },
};

/** He has said how he likes his evenings, and to stop asking: he goes, it is played his way, and he is shown how it went. */
export const AS_USUAL: StandIn = {
  takes(c, s, x) {
    if (!(s instanceof OldLetter) || !s.spec.evening || !c.w.player.manner?.on || !isAlive(me(c)) || !s.spec.options(c, x).some((o) => o.key === 'usual')) return false;
    s.spec.resolve(c, x, 'usual');
    return true;
  },
};
