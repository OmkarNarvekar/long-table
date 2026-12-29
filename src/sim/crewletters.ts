// The letters of the crew (what to ask of it this season, a man of ours who was wronged) and of the player's own men: one who
// wants to come over, one who has been locked up, one who is drifting. A man who said yes to the player (talk/hire.ts) and the
// one who had him until then. And the ways of getting a man out of whoever has him, which stand under "Run together" on his
// page. Registered at startup (see wire.ts).
import { raise } from './events';
import { hatred, isAlive, isInside, loyalty, remember, type Ctx } from './world';
import { first, He, he, him, his, nm } from './text';
import { infl } from './kit';
import { favoursOwedTo } from './favours';
import type { Person } from './types';
import { members } from './outfits';
import { clamp, VERBS, type AX } from './approaches';
import { canHold, crewHooks, crewMen, isOwn, leanOf, loseMan, makeOwn, MAX_OWN, ownerOf, ownMen, whyNotOwn } from './crews';

const me = (c: Ctx) => c.w.people[c.w.player.charId];
const pay = (c: Ctx, n: number, line: string) => { me(c).wealth -= n; (c.w.ledger ??= []).push({ day: c.w.day, line, amount: -n }); };

const cash$ = (n: number) => `$${Math.round(n).toLocaleString('en-US')}`;
/** How many he had, with this one still at the table. */
export const hadMen = (c: Ctx, h: Person) => (h.rank === 'capo' ? crewMen(c.w, h.id).filter((q) => q.id !== h.id).length : members(c.w, c.w.outfits[h.outfitId!]).filter((q) => q.sponsor === h.id).length) + 1;
/** What the one above them both is likely to say, in his own terms. */
export function likely(c: Ctx, m: Person, h: Person): string {
  const l = leanOf(c.w, m, h), j = l.judge!;
  return l.n >= 12 ? `${He(j)} thinks more of you than ${he(j)} does of ${first(h)}, and will say so.` : l.n >= -4 ? `${He(j)} will most likely let you have ${him(m)} and name a price, about ${cash$(l.price)}. ${first(h)} won't thank you for it.` : `${He(j)} thinks more of ${first(h)}. You could lose the man and the argument.`;
}
/** Can it be put to somebody above them both? Not when he is the one who has the man. */
export const above = (c: Ctx, m: Person, h: Person) => { const j = leanOf(c.w, m, h).judge; return j && isAlive(j) && j.id !== h.id && j.id !== me(c).id && !isInside(c.w, j) ? j : undefined; };
/** The man the player would miss least, to give in place of the one he took. */
export function least(c: Ctx, m: Person): Person | undefined {
  const p = me(c), mine = p.rank === 'capo' ? crewMen(c.w, p.id) : ownMen(c.w);
  return mine.filter((q) => q.id !== m.id && q.id !== p.id && q.rank === 'associate' && q.houseId !== p.houseId && !isInside(c.w, q)).sort((a, b) => loyalty(c.w, a.id, p.id) - loyalty(c.w, b.id, p.id) || a.id - b.id)[0];
}


export function wireCrews() {
  crewHooks.raise = (c, kind, ctx) => raise(c, kind, ctx);
  waysToGetHim();
}

// ---------------------------------------------------------------- from his page

const cooling = (x: AX, key: string) => (x.w.player.cool?.[`own:${key}:${x.t.id}`] ?? 0) > x.w.day;
const cool = (c: Ctx, x: AX, key: string, days: number) => { (c.w.player.cool ??= {})[`own:${key}:${x.t.id}`] = c.w.day + days; };
const holder = (x: AX) => ownerOf(x.w, x.t);
/** He is somebody's, and could be yours: the only time any of these are worth showing. */
const gettable = (x: AX) => canHold(x.pl) && x.t.rank === 'associate' && x.t.outfitId === x.pl.outfitId && !isOwn(x.w, x.t) && (holder(x)?.id ?? -1) !== x.pl.id;
const price = (x: AX) => Math.round((90 + x.t.standing * 10) * infl(x.w) / 10) * 10;
/** Would he come, if it were up to him? */
const likesYou = (x: AX) => clamp(0.4 + (loyalty(x.w, x.t.id, x.pl.id) - (holder(x) ? loyalty(x.w, x.t.id, holder(x)!.id) : 0)) / 60 + Math.min(4, x.w.player.set?.[x.t.id] ?? 0) * 0.05, 0.04, 0.95);
const theirSay = (x: AX, extra: number) => { const s = holder(x); return !s ? likesYou(x) : clamp(0.3 + extra + loyalty(x.w, s.id, x.pl.id) / 110 - hatred(x.w, s.id, x.pl.id) / 60 + (x.pl.standing - s.standing) / 250 - x.t.standing / 200, 0.04, 0.95); };

function won(c: Ctx, x: AX, w = 8) { makeOwn(c.w, x.t); remember(c.w, x.t.id, x.pl.id, { kind: 'bond', act: 'took_him_on', w }); }

function waysToGetHim() {
  const v = VERBS.find((y) => y.key === 'runwith');
  if (!v || v.opts.some((y) => y.key === 'own_ask')) return;
  const asked = (x: AX) => whyNotOwn(x.w, x.t, true) ?? (cooling(x, 'ask') ? 'You asked not long ago, and you got your answer.' : undefined);
  const refused = (c: Ctx, x: AX) => { cool(c, x, 'ask', 150); const s = holder(x); return s ? `${first(s)} said ${first(x.t)} was like a son to ${him(s)}. ${He(s)} had to stop and think of ${first(x.t)}'s last name.` : `${first(x.t)} said ${he(x.t)} was all right as ${he(x.t)} was.`; };
  v.opts.push(
    {
      key: 'own_ask', label: (x) => (holder(x) ? `Ask ${first(holder(x))} for ${him(x.t)}` : `Take ${him(x.t)} on as yours`), stat: 'presence', show: gettable,
      cost: (x) => (holder(x) ? price(x) : 0),
      hint: (x) => `${ownMen(x.w).filter((m) => m.rank === 'associate').length} of ${MAX_OWN} are yours so far. A man who is with you comes before anybody else calls ${him(x.t)}, gives you a small piece of what ${he(x.t)} earns, and is your trouble when ${he(x.t)} is in it.${holder(x) ? ` The money is for ${first(holder(x))}, and only if ${he(holder(x)!)} says yes.` : ''}`,
      block: asked, odds: (x) => theirSay(x, 0.18),
      run: (c, x, good) => {
        const s = holder(x);
        if (!good) { if (s) pay(c, -price(x), `${nm(s)} gave it back`); return refused(c, x); }
        if (s) s.wealth += price(x);
        won(c, x);
        return s ? `${first(s)} looked at the envelope and then at the ceiling, and said ${first(x.t)} had been getting under ${his(s)} feet anyway. ${first(x.t)} is with you.` : `${first(x.t)} is with you. ${He(x.t)} asked what time to be there tomorrow, and you hadn't thought that far.`;
      },
    },
    {
      key: 'own_favour', label: (x) => `Have ${him(x.t)} for what ${first(holder(x))} owes you`, stat: 'presence',
      show: (x) => gettable(x) && !!holder(x) && favoursOwedTo(x.w, x.pl.houseId).some((f) => f.debtorHouse === holder(x)!.houseId && f.size !== 'life'),
      hint: 'A favour called in. It is hard to say no to, and then it is spent.', block: asked, odds: (x) => theirSay(x, 0.42),
      run: (c, x, good) => {
        if (!good) return refused(c, x);
        const s = holder(x)!;
        const f = favoursOwedTo(c.w, x.pl.houseId).find((y) => y.debtorHouse === s.houseId && y.size !== 'life');
        if (f) { f.status = 'paid'; f.closed = c.w.day; }
        won(c, x);
        return `${first(s)} said that made you even. You said it did. ${first(x.t)} carried ${his(x.t)} own chair over to your table.`;
      },
    },
    {
      key: 'own_place', label: (x) => { const p = spare(x); return `Trade ${p?.name ?? 'a place'} for ${him(x.t)}`; }, stat: 'presence',
      show: (x) => gettable(x) && !!holder(x) && !!spare(x),
      hint: (x) => `${first(holder(x))} runs it and takes the manager's cut from then on. You get the man.`, block: asked, odds: (x) => theirSay(x, 0.5),
      run: (c, x, good) => {
        const s = holder(x)!, p = spare(x);
        if (!good || !p) return refused(c, x);
        p.manager = s.id;
        remember(c.w, s.id, x.pl.id, { kind: 'debt', act: 'given_place', w: 9 });
        won(c, x);
        return `${first(s)} went straight over to look at the till. ${first(x.t)} is with you, and wants it known ${he(x.t)} is worth more than ${p.name}.`;
      },
    },
    {
      key: 'own_drop', label: (x) => `Tell ${him(x.t)} ${he(x.t)}'s not with you any more`, show: (x) => isOwn(x.w, x.t) && x.t.rank === 'associate',
      hint: (x) => `${He(x.t)} goes to another soldier. You lose your piece, and ${his(x.t)} trouble.`,
      run: (c, x) => { const to = loseMan(c, x.t); remember(c.w, x.t.id, x.pl.id, { kind: 'slight', act: 'cut_loose_quietly', w: 5 }); return `${first(x.t)} asked what ${he(x.t)} did. You said nothing, it wasn't that. ${to ? `${He(x.t)}'s with ${nm(to)} now.` : ''}`; },
    },
  );
}
/** A place of yours you could do without: you have to be left with one. */
function spare(x: AX) {
  const vs = x.w.venues.filter((v) => v.manager === x.pl.id && v.owner === x.pl.outfitId);
  return vs.length >= 2 ? vs.sort((a, b) => a.tier - b.tier || a.id - b.id)[0] : undefined;
}
